import prisma from '@/lib/db/prisma';

import type { GoogleProfile, GoogleTokens } from './google';

/**
 * Codes d'erreur d'Auth.js, renvoyés à l'accueil (`/?error=…`), qui les
 * explique : AccessDenied (adresse hors whitelist), sinon un message
 * générique.
 */
export type SignInError = 'AccessDenied' | 'OAuthAccountNotLinked';

export type SignInResult =
  | { readonly ok: true; readonly userId: string }
  | { readonly ok: false; readonly error: SignInError };

/**
 * Connexion Google, avec les mêmes règles qu'Auth.js (callback `signIn` de
 * src/app/auth.ts, puis l'adaptateur Prisma) :
 * 1. l'adresse doit être dans la whitelist (casse ignorée) ;
 * 2. un compte Google déjà lié : son utilisateur ;
 * 3. sinon, une adresse déjà prise par un autre utilisateur est refusée
 *    (pas de liaison automatique, comme Auth.js par défaut) ;
 * 4. sinon, l'utilisateur est créé (rôle USER) et le compte lié.
 */
export const signInWithGoogle = async (
  profile: GoogleProfile,
  tokens: GoogleTokens,
): Promise<SignInResult> => {
  if (!profile.email) return { ok: false, error: 'AccessDenied' };
  const allowed = await prisma.whitelist.findFirst({
    where: { email: { equals: profile.email, mode: 'insensitive' } },
  });
  if (!allowed) return { ok: false, error: 'AccessDenied' };

  const account = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: 'google',
        providerAccountId: profile.sub,
      },
    },
    select: { userId: true },
  });
  if (account) return { ok: true, userId: account.userId };

  const taken = await prisma.user.findUnique({
    where: { email: profile.email },
  });
  if (taken) return { ok: false, error: 'OAuthAccountNotLinked' };

  const user = await prisma.user.create({
    data: {
      name: profile.name ?? null,
      email: profile.email,
      image: profile.picture ?? null,
      emailVerified: null,
    },
  });
  await prisma.account.create({
    data: {
      userId: user.id,
      type: 'oidc',
      provider: 'google',
      providerAccountId: profile.sub,
      ...tokens,
    },
  });
  return { ok: true, userId: user.id };
};
