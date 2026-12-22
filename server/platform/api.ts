import type { Context } from 'hono';

import prisma from '@/lib/db/prisma';
import { contentDisposition } from '@/lib/helpers/download';
import { HttpError } from '@/lib/server/errors';
import { visibleTo } from '@/lib/server/visibility';
import { ValidationError } from '@/lib/sheet/fields';
import { Prisma } from '@/generated/prisma/client';

import { getSession } from '../feature/auth/session';

export { HttpError };

/**
 * Portage Hono de src/lib/server/api.ts : mêmes helpers, mêmes réponses
 * (codes et corps). Seule différence : ils reçoivent le contexte Hono.
 */

/** Réponse JSON d'une erreur levée par un handler d'API. */
const errorResponse = (c: Context, error: unknown) => {
  if (error instanceof HttpError) {
    return c.json({ error: error.message }, error.status as 400);
  }
  if (error instanceof ValidationError || error instanceof SyntaxError) {
    return c.json({ error: error.message }, 400);
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  ) {
    return c.json({ error: 'Introuvable.' }, 404);
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    return c.json({ error: 'Existe déjà.' }, 409);
  }
  console.error(error);
  return c.json({ error: 'Erreur serveur.' }, 500);
};

/**
 * Corps JSON d'une valeur, comme `NextResponse.json` : `JSON.stringify`
 * (dates en ISO, `undefined` omis), `null` pour une absence de résultat.
 */
const json = (c: Context, value: unknown) =>
  c.body(JSON.stringify(value ?? null), 200, {
    'Content-Type': 'application/json',
  });

/** Exécute un handler d'API et convertit les erreurs en réponses JSON. */
export const handle = async (c: Context, fn: () => Promise<unknown>) => {
  try {
    return json(c, await fn());
  } catch (error) {
    return errorResponse(c, error);
  }
};

/**
 * Comme `handle`, pour un fichier à télécharger (export PDF) : le fichier
 * en cas de succès, la même erreur JSON sinon.
 */
export const handleFile = async (
  c: Context,
  fn: () => Promise<{ body: Uint8Array; filename: string; type: string }>,
) => {
  try {
    const { body, filename, type } = await fn();
    return c.body(new Uint8Array(body), 200, {
      'Content-Type': type,
      'Content-Disposition': contentDisposition(filename),
      'Content-Length': String(body.byteLength),
      // La fiche d'un·e joueur·euse : jamais en cache partagé.
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
  } catch (error) {
    return errorResponse(c, error);
  }
};

export const requireUser = async (c: Context) => {
  const session = await getSession(c);
  if (!session?.user?.id) throw new HttpError(401, 'Non connecté.');
  return session.user;
};

export const requireAdmin = async (c: Context) => {
  const user = await requireUser(c);
  if (user.role !== 'ADMIN') throw new HttpError(403, 'Réservé aux MJ.');
  return user;
};

/** Seul·e le·a propriétaire de la fiche ou un·e admin peut la modifier. */
export const requireSheetEditor = async (c: Context, sheetId: string) => {
  // Session et propriétaire lus en parallèle : un aller-retour en base de
  // moins à chaque modification. La session reste vérifiée en premier.
  const [user, sheet] = await Promise.all([
    requireUser(c),
    prisma.sheet.findUnique({
      where: { id: sheetId },
      select: { id: true, userId: true },
    }),
  ]);
  if (!sheet) throw new HttpError(404, 'Fiche introuvable.');
  if (sheet.userId !== user.id && user.role !== 'ADMIN') {
    // Une fiche cachée ne révèle pas qu'elle existe.
    const visible = await prisma.sheet.findFirst({
      where: { id: sheetId, ...visibleTo(user) },
      select: { id: true },
    });
    if (!visible) throw new HttpError(404, 'Fiche introuvable.');
    throw new HttpError(403, "Cette fiche ne t'appartient pas.");
  }
  return { user, sheet };
};

/** Corps de la requête : toujours un objet JSON (sinon, 400). */
export const readJson = async (c: Context) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new HttpError(400, 'JSON invalide.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Données invalides.');
  }
  // oxlint-disable-next-line typescript/no-explicit-any -- comme l'original
  return body as Record<string, any>;
};
