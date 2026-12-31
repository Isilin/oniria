import type { Prisma } from '@/generated/prisma/client';

/** Champs publics d'un·e utilisateur·ice (pas d'email ni de rôle). */
export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  image: true,
} satisfies Prisma.UserSelect;

// L'id départage les éléments créés au même instant : ordre stable d'un
// chargement à l'autre.
const byCreation = {
  orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
};

export const POTENTIAL_INCLUDE = {
  type: { include: { category: true } },
} satisfies Prisma.PotentialInclude;

/** Journal d'XP d'une fiche, dans l'ordre, avec l'auteur de chaque écriture. */
export const XP_ENTRIES_ARGS = {
  orderBy: { seq: 'asc' as const },
  include: { author: { select: PUBLIC_USER_SELECT } },
} satisfies Prisma.Sheet$xpEntriesArgs;

export const SHEET_INCLUDE = {
  user: { select: PUBLIC_USER_SELECT },
  teams: { select: { id: true, name: true } },
  corpus: { ...byCreation, include: { type: true } },
  spyree: {
    ...byCreation,
    include: { potential: { include: POTENTIAL_INCLUDE } },
  },
  amee: byCreation,
  traits: byCreation,
  skills: { ...byCreation, include: { skill: true } },
  spells: byCreation,
  golems: byCreation,
  armors: { ...byCreation, include: { properties: true } },
  meleeWeapons: { ...byCreation, include: { properties: true } },
  rangeWeapons: { ...byCreation, include: { properties: true } },
  items: byCreation,
  xpEntries: XP_ENTRIES_ARGS,
} satisfies Prisma.SheetInclude;

export const SHEET_SUMMARY_INCLUDE = {
  user: { select: PUBLIC_USER_SELECT },
} satisfies Prisma.SheetInclude;

export type FullSheet = Prisma.SheetGetPayload<{
  include: typeof SHEET_INCLUDE;
}>;

export type SheetWithUser = Prisma.SheetGetPayload<{
  include: typeof SHEET_SUMMARY_INCLUDE;
}>;

/**
 * Où en est l'XP d'une fiche de la liste, comme dans la vue d'ensemble des
 * tables : `creation` (en création, ou reset en cours, et l'XP ne couvre
 * pas encore ce qui est à payer), `ready` (à valider), `null` (validée).
 */
export type SheetXpStatus = 'creation' | 'ready' | null;

/**
 * Une fiche que tout le monde ne voit pas : `hidden` (les MJ et son
 * propriétaire seulement), `shared` (aussi des joueurs ou des tables
 * choisis). `null` : visible de tous, ou simplement partagée avec toi.
 */
export type SheetVisibility = 'hidden' | 'shared' | null;

export type SheetListItem = SheetWithUser & {
  xpStatus: SheetXpStatus;
  visibility: SheetVisibility;
};

/** Fiches de l'accueil : les siennes, puis celles des autres. */
export interface SheetGetResult {
  own: SheetListItem[];
  others: SheetListItem[];
}

/** Partage d'une fiche (MJ) : l'état actuel, et les choix possibles. */
export interface SheetSharing {
  hidden: boolean;
  /** Joueurs et tables qui voient la fiche bien qu'elle soit cachée. */
  userIds: string[];
  teamIds: string[];
  users: { id: string; name: string | null }[];
  teams: { id: string; name: string | null }[];
}

/* -------------------------------------------------------------------------- */
/*                               Tables de jeu                                */
/* -------------------------------------------------------------------------- */

export const TEAM_SUMMARY_INCLUDE = {
  members: { select: { id: true, name: true }, orderBy: { name: 'asc' } },
} satisfies Prisma.TeamInclude;

export const TEAM_INCLUDE = {
  members: { include: SHEET_INCLUDE, orderBy: { name: 'asc' } },
} satisfies Prisma.TeamInclude;

export type TeamSummary = Prisma.TeamGetPayload<{
  include: typeof TEAM_SUMMARY_INCLUDE;
}>;

export type TeamWithMembers = Prisma.TeamGetPayload<{
  include: typeof TEAM_INCLUDE;
}>;

/* -------------------------------------------------------------------------- */
/*                                 Whitelist                                  */
/* -------------------------------------------------------------------------- */

export const WHITELIST_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  sheets: { ...byCreation, select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

/** Une adresse autorisée, et le compte qui s'en sert (nul : pas encore). */
export type WhitelistEntry = Prisma.WhitelistGetPayload<object> & {
  user: Omit<
    Prisma.UserGetPayload<{ select: typeof WHITELIST_USER_SELECT }>,
    'email'
  > | null;
};

/* -------------------------------------------------------------------------- */
/*                                 Catalogues                                 */
/* -------------------------------------------------------------------------- */

export const SKILL_CATALOG_INCLUDE = {
  requires: { select: { prerequisiteId: true, group: true } },
} satisfies Prisma.SkillInclude;

export type CatalogSkill = Prisma.SkillGetPayload<{
  include: typeof SKILL_CATALOG_INCLUDE;
}>;

export type CatalogPotential = Prisma.PotentialGetPayload<{
  include: typeof POTENTIAL_INCLUDE;
}>;

export const POTENTIAL_TYPE_INCLUDE = {
  category: true,
} satisfies Prisma.PotentialTypeInclude;

export type CatalogPotentialType = Prisma.PotentialTypeGetPayload<{
  include: typeof POTENTIAL_TYPE_INCLUDE;
}>;

export const EQUIPMENT_MODEL_INCLUDE = {
  properties: { select: { id: true, name: true, description: true } },
} as const;

export type CatalogEquipmentModel = Prisma.EquipmentModelGetPayload<{
  include: typeof EQUIPMENT_MODEL_INCLUDE;
}>;

export interface Catalog {
  corpusTypes: Prisma.CorpusTypeGetPayload<object>[];
  /** Tous les types, même sans potentiel : le MJ y range les siens. */
  potentialTypes: CatalogPotentialType[];
  potentials: CatalogPotential[];
  skills: CatalogSkill[];
  properties: Prisma.PropertyGetPayload<object>[];
  equipmentModels: CatalogEquipmentModel[];
  /** Artefacts, symbioses, cœurs et consciences des golems. */
  golemParts: Prisma.GolemPartGetPayload<object>[];
  /** Propositions pour le champ « Aspect » de la fiche. */
  aspects: Prisma.AspectGetPayload<object>[];
}
