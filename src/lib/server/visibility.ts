import prisma from '@/lib/db/prisma';
import type { SheetSharing } from '@/lib/db/sheet';
import type { Prisma, Role } from '@/generated/prisma/client';

import { HttpError } from './errors';

/** La personne qui lit : son id et son rôle suffisent à savoir ce qu'elle voit. */
export interface Viewer {
  readonly id: string;
  readonly role: Role;
}

/**
 * Les fiches que `viewer` peut lire. Un·e MJ les lit toutes ; les autres,
 * celles qui ne sont pas cachées, les leurs, et les fiches cachées partagées
 * avec elles ou avec une table où elles ont un personnage.
 *
 * Toute lecture d'une fiche passe par ce filtre : une fiche cachée est
 * introuvable (404), jamais « interdite », pour ne pas révéler qu'elle existe.
 */
export const visibleTo = ({ id, role }: Viewer): Prisma.SheetWhereInput =>
  role === 'ADMIN'
    ? {}
    : {
        OR: [
          { hidden: false },
          { userId: id },
          { sharedUsers: { some: { id } } },
          { sharedTeams: { some: { members: { some: { userId: id } } } } },
        ],
      };

/** Avec qui la fiche est partagée, et avec qui elle peut l'être. */
export const readSharing = async (sheetId: string): Promise<SheetSharing> => {
  const [sheet, users, teams] = await Promise.all([
    prisma.sheet.findUnique({
      where: { id: sheetId },
      select: {
        userId: true,
        hidden: true,
        sharedUsers: { select: { id: true } },
        sharedTeams: { select: { id: true } },
      },
    }),
    // Les MJ voient déjà tout : seuls les joueurs sont proposés.
    prisma.user.findMany({
      where: { role: 'USER' },
      select: { id: true, name: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    }),
    prisma.team.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);
  if (!sheet) throw new HttpError(404, 'Fiche introuvable.');
  return {
    hidden: sheet.hidden,
    userIds: sheet.sharedUsers.map((u) => u.id),
    teamIds: sheet.sharedTeams.map((t) => t.id),
    users: users.filter((u) => u.id !== sheet.userId),
    teams,
  };
};

const readIds = (value: unknown) => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((id) => typeof id !== 'string')) {
    throw new HttpError(400, 'Partage invalide.');
  }
  return value as string[];
};

/**
 * Remplace le partage d'une fiche : visible de tous (`hidden: false`), ou
 * cachée sauf pour `userIds` et les joueurs de `teamIds`. Une personne ou une
 * table supprimée entre-temps est ignorée.
 */
export const writeSharing = async (
  sheetId: string,
  body: Record<string, unknown>,
): Promise<SheetSharing> => {
  const { hidden } = body;
  if (typeof hidden !== 'boolean') {
    throw new HttpError(400, 'Partage invalide.');
  }
  const userIds = readIds(body.userIds);
  const teamIds = readIds(body.teamIds);
  // Visible de tous : plus de partage à garder, sinon la cacher de nouveau
  // la laisserait visible de personnes oubliées.
  const [users, teams] = hidden
    ? await Promise.all([
        prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true },
        }),
        prisma.team.findMany({
          where: { id: { in: teamIds } },
          select: { id: true },
        }),
      ])
    : [[], []];
  await prisma.sheet.update({
    where: { id: sheetId },
    data: {
      hidden,
      sharedUsers: { set: users },
      sharedTeams: { set: teams },
    },
  });
  return readSharing(sheetId);
};
