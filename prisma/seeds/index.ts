import type { PrismaClient } from '../../src/generated/prisma/client';
import corpusType from './corpus-type.seed';
import generalSkills from './general-skills.seed';
import martialSkills from './martial-skills.seed';
import potential from './potential.seed';
import spyralSkills from './spyral-skills.seed';

/**
 * Catalogues de règles, dans l'ordre d'application (celui des noms de
 * fichiers). Imports statiques : le seed peut être empaqueté dans l'image.
 */
const SEEDS = [
  ['corpus-type.seed.ts', corpusType],
  ['general-skills.seed.ts', generalSkills],
  ['martial-skills.seed.ts', martialSkills],
  ['potential.seed.ts', potential],
  ['spyral-skills.seed.ts', spyralSkills],
] as const;

/**
 * Remplit les catalogues (types de Corpus, potentiels, compétences). Chaque
 * seed utilise des upsert : on peut le relancer sans créer de doublons ni
 * toucher aux fiches.
 */
export const seedCatalog = async (
  prisma: PrismaClient,
  log: (line: string) => void = console.log,
) => {
  // Séquentiel : chaque seed attend la fin du précédent.
  for (const [name, seed] of SEEDS) {
    await seed(prisma);
    log(`✔ ${name}`);
  }
};
