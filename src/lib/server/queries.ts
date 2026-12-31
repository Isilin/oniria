import prisma from '@/lib/db/prisma';
import {
  Catalog,
  EQUIPMENT_MODEL_INCLUDE,
  POTENTIAL_INCLUDE,
  POTENTIAL_TYPE_INCLUDE,
  SHEET_INCLUDE,
  SHEET_SUMMARY_INCLUDE,
  SheetGetResult,
  SheetListItem,
  SheetXpStatus,
  SKILL_CATALOG_INCLUDE,
  TEAM_INCLUDE,
  TEAM_SUMMARY_INCLUDE,
  WHITELIST_USER_SELECT,
  WhitelistEntry,
} from '@/lib/db/sheet';
import { xpSummary } from '@/lib/rules/xp';

import { type Viewer, visibleTo } from './visibility';

/*
 * Lectures partagées par l'API et par les pages : une page rendue côté
 * serveur arrive avec ses données, sans attendre un appel à l'API après
 * le chargement du JavaScript.
 */

/** La fiche, ou null si elle n'existe pas ou si `viewer` ne la voit pas. */
export const findSheet = (id: string, viewer: Viewer) =>
  prisma.sheet.findFirst({
    where: { id, ...visibleTo(viewer) },
    include: SHEET_INCLUDE,
  });

/**
 * Les fiches que `viewer` peut voir, réparties entre les siennes et les autres, avec l'état
 * de leur XP (« en création », « à valider »). Seules les fiches dont une
 * partie est débloquée (création, reset), peu nombreuses, sont lues en
 * entier pour le calculer, en même temps que la liste.
 */
export const listSheets = async (viewer: Viewer): Promise<SheetGetResult> => {
  const visible = visibleTo(viewer);
  const [sheets, unlocked] = await Promise.all([
    prisma.sheet.findMany({
      where: visible,
      include: {
        ...SHEET_SUMMARY_INCLUDE,
        _count: { select: { sharedUsers: true, sharedTeams: true } },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    prisma.sheet.findMany({
      where: { ...visible, NOT: { unlocked: { isEmpty: true } } },
      include: SHEET_INCLUDE,
    }),
  ]);
  const status = new Map<string, SheetXpStatus>(
    unlocked.map((s) => [
      s.id,
      xpSummary(s).allocation.feasible ? 'ready' : 'creation',
    ]),
  );
  const items: SheetListItem[] = sheets.map(({ _count, ...s }) => {
    const told = viewer.role === 'ADMIN' || s.userId === viewer.id;
    const shared = _count.sharedUsers + _count.sharedTeams > 0;
    return {
      ...s,
      xpStatus: status.get(s.id) ?? null,
      visibility: s.hidden && told ? (shared ? 'shared' : 'hidden') : null,
    };
  });
  return {
    own: items.filter((s) => s.userId === viewer.id),
    others: items.filter((s) => s.userId !== viewer.id),
  };
};

export const listTeams = () =>
  prisma.team.findMany({
    include: TEAM_SUMMARY_INCLUDE,
    orderBy: { name: 'asc' },
  });

export const findTeam = (id: string) =>
  prisma.team.findUnique({ where: { id }, include: TEAM_INCLUDE });

/**
 * La whitelist, avec le compte de chaque adresse : son pseudo et ses fiches,
 * pour savoir qui est qui. `user` est nul tant que la personne ne s'est pas
 * connectée. Réservé aux MJ, qui voient aussi les fiches cachées.
 */
export const listWhitelist = async (): Promise<WhitelistEntry[]> => {
  const entries = await prisma.whitelist.findMany({
    orderBy: { email: 'asc' },
  });
  const users = await prisma.user.findMany({
    // Google garde la casse de l'adresse ; la whitelist est en minuscules.
    where: {
      email: { in: entries.map((e) => e.email), mode: 'insensitive' },
    },
    select: WHITELIST_USER_SELECT,
  });
  const byEmail = new Map(
    users.map(({ email, ...user }) => [email?.toLowerCase(), user]),
  );
  return entries.map((entry) => ({
    ...entry,
    user: byEmail.get(entry.email.toLowerCase()) ?? null,
  }));
};

/** Tous les catalogues de règles, en une lecture. */
export const loadCatalog = async (): Promise<Catalog> => {
  const [
    corpusTypes,
    potentialTypes,
    potentials,
    skills,
    properties,
    equipmentModels,
    golemParts,
    aspects,
  ] = await Promise.all([
    prisma.corpusType.findMany({ orderBy: { name: 'asc' } }),
    prisma.potentialType.findMany({
      include: POTENTIAL_TYPE_INCLUDE,
      orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
    }),
    prisma.potential.findMany({
      include: POTENTIAL_INCLUDE,
      orderBy: [{ type: { category: { name: 'asc' } } }, { name: 'asc' }],
    }),
    prisma.skill.findMany({
      include: SKILL_CATALOG_INCLUDE,
      // Dans une catégorie : base, principes, maîtrises, puis techniques.
      orderBy: [
        { type: 'asc' },
        { category: 'asc' },
        { degree: 'asc' },
        { name: 'asc' },
      ],
    }),
    prisma.property.findMany({ orderBy: { name: 'asc' } }),
    prisma.equipmentModel.findMany({
      include: EQUIPMENT_MODEL_INCLUDE,
      orderBy: [{ kind: 'asc' }, { category: 'asc' }, { name: 'asc' }],
    }),
    prisma.golemPart.findMany({ orderBy: { name: 'asc' } }),
    prisma.aspect.findMany({ orderBy: { name: 'asc' } }),
  ]);
  return {
    corpusTypes,
    potentialTypes,
    potentials,
    skills,
    properties,
    equipmentModels,
    golemParts,
    aspects,
  };
};

/**
 * Même forme que la réponse JSON de l'API (dates en chaînes) : les données
 * envoyées par la page et celles rechargées ensuite par SWR sont identiques.
 */
export const asJson = <T>(data: T): T => JSON.parse(JSON.stringify(data));
