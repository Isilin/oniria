import type { PrismaClient } from '../../src/generated/prisma/client';
import { upsertCatalog } from './skills/catalog';
import { GENERAL_SKILLS } from './skills/general';
import { MARTIAL_SKILLS } from './skills/martial';
import { SPYRAL_SKILLS } from './skills/spyral';
import { MARTIAL_ARTS, MARTIAL_TECHNIQUES } from './skills/techniques';

/** Tout le catalogue de compétences, dans l'ordre d'affichage. */
export const SKILL_CATALOG = [
  ...GENERAL_SKILLS,
  ...SPYRAL_SKILLS,
  ...MARTIAL_SKILLS,
  ...MARTIAL_TECHNIQUES,
  ...MARTIAL_ARTS,
];

const seed = (prisma: PrismaClient) => upsertCatalog(prisma, SKILL_CATALOG);

export default seed;
