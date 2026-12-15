import { randomUUID } from 'node:crypto';

import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import prisma from '@/lib/db/prisma';
import type { Role } from '@/generated/prisma/client';

/**
 * Sessions en base (table `sessions`), comme Auth.js en stratégie
 * « database » : même cookie, mêmes durées. Une session ouverte par l'app
 * Next (ou la connexion de test) reste valable ici, et inversement.
 */

/** 30 jours sans visite avant expiration (maxAge d'Auth.js). */
export const SESSION_MAX_AGE_S = 30 * 24 * 60 * 60;
/** Prolongée au plus une fois par jour (updateAge d'Auth.js). */
const SESSION_UPDATE_AGE_S = 24 * 60 * 60;

export interface SessionUser {
  readonly id: string;
  readonly name: string | null;
  readonly email: string | null;
  readonly image: string | null;
  readonly role: Role;
}

/** Ce que voit le front : `{ user, expires }`, comme `useSession()`. */
export interface Session {
  readonly user: SessionUser;
  /** Date ISO. */
  readonly expires: string;
}

/** HTTPS derrière le proxy (Coolify, Vercel) ou en direct. */
export const isSecure = (c: Context) =>
  (c.req.header('x-forwarded-proto') ?? new URL(c.req.url).protocol).startsWith(
    'https',
  );

/** Nom du cookie d'Auth.js : préfixé `__Secure-` en HTTPS. */
export const sessionCookieName = (c: Context) =>
  `${isSecure(c) ? '__Secure-' : ''}authjs.session-token`;

const writeSessionCookie = (c: Context, token: string, expires: Date) => {
  setCookie(c, sessionCookieName(c), token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecure(c),
    path: '/',
    expires,
  });
};

export const clearSessionCookie = (c: Context) => {
  deleteCookie(c, sessionCookieName(c), {
    path: '/',
    secure: isSecure(c),
  });
};

const toSessionUser = (user: {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: Role;
}): SessionUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  image: user.image,
  role: user.role,
});

/**
 * Lit la session du cookie, comme l'action `session` d'Auth.js :
 * - expirée : supprimée, cookie effacé ;
 * - à moins de 29 jours de l'expiration : prolongée de 30 jours ;
 * - valide : le cookie est reposé avec la nouvelle échéance.
 */
const resolveSession = async (c: Context): Promise<Session | null> => {
  const token = getCookie(c, sessionCookieName(c));
  if (!token) return null;

  const row = await prisma.session.findUnique({
    where: { sessionToken: token },
    include: { user: true },
  });
  if (!row || row.expires.valueOf() < Date.now()) {
    if (row) await prisma.session.delete({ where: { sessionToken: token } });
    clearSessionCookie(c);
    return null;
  }

  const newExpires = new Date(Date.now() + SESSION_MAX_AGE_S * 1000);
  const dueForUpdate =
    row.expires.valueOf() -
      SESSION_MAX_AGE_S * 1000 +
      SESSION_UPDATE_AGE_S * 1000 <=
    Date.now();
  if (dueForUpdate) {
    await prisma.session.update({
      where: { sessionToken: token },
      data: { expires: newExpires },
    });
  }
  writeSessionCookie(c, token, newExpires);
  return {
    user: toSessionUser(row.user),
    // Comme Auth.js : l'échéance lue en base, avant prolongation.
    expires: row.expires.toISOString(),
  };
};

/** Une seule lecture en base par requête, même appelée plusieurs fois. */
const perRequest = new WeakMap<Request, Promise<Session | null>>();

export const getSession = (c: Context): Promise<Session | null> => {
  let session = perRequest.get(c.req.raw);
  if (!session) {
    session = resolveSession(c);
    perRequest.set(c.req.raw, session);
  }
  return session;
};

/** Ouvre une session de 30 jours et pose son cookie. */
export const startSession = async (c: Context, userId: string) => {
  const sessionToken = randomUUID();
  const expires = new Date(Date.now() + SESSION_MAX_AGE_S * 1000);
  await prisma.session.create({ data: { sessionToken, userId, expires } });
  writeSessionCookie(c, sessionToken, expires);
};

/** Ferme la session du cookie (s'il y en a une) et efface le cookie. */
export const endSession = async (c: Context) => {
  const token = getCookie(c, sessionCookieName(c));
  if (token) {
    await prisma.session.deleteMany({ where: { sessionToken: token } });
  }
  clearSessionCookie(c);
};
