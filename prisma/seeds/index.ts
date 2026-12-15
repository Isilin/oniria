import type { PrismaClient } from '../../src/generated/prisma/client';
import corpusType from './corpus-type.seed';
import equipment from './equipment.seed';
import potential from './potential.seed';
import skills from './skills.seed';

/**
 * Catalogues de règles, dans l'ordre d'application (celui des noms de
 * fichiers). Imports statiques : le seed peut être empaqueté dans l'image.
 */
const SEEDS = [
  ['corpus-type.seed.ts', corpusType],
  ['equipment.seed.ts', equipment],
  ['potential.seed.ts', potential],
  ['skills.seed.ts', skills],
] as const;

/**
 * Remplit les catalogues (types de Corpus, potentiels, compétences, équipement). Chaque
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
