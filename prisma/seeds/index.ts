import type { PrismaClient } from '../../src/generated/prisma/client';
import corpusType from './corpus-type.seed';
import equipment from './equipment.seed';
import potential from './potential.seed';
import skills from './skills.seed';

type Seed = (prisma: PrismaClient) => Promise<unknown>;

/**
 * Catalogues de règles, dans l'ordre d'application (celui des noms de
 * fichiers). Imports statiques : le seed peut être empaqueté dans l'image.
 */
const SEEDS: ReadonlyArray<{ readonly name: string; readonly seed: Seed }> = [
  { name: 'corpus-type.seed.ts', seed: corpusType },
  { name: 'equipment.seed.ts', seed: equipment },
  { name: 'potential.seed.ts', seed: potential },
  { name: 'skills.seed.ts', seed: skills },
];

const run = async (
  prisma: PrismaClient,
  seeds: typeof SEEDS,
  log: (line: string) => void,
) => {
  // Séquentiel : chaque seed attend la fin du précédent.
  for (const { name, seed } of seeds) {
    await seed(prisma);
    // Noté après coup : un passage interrompu sera repris au suivant.
    await prisma.catalogSeed.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    log(`✔ ${name}`);
  }
};

/**
 * Remplit tous les catalogues, déjà remplis ou non. Chaque seed utilise des
 * upsert : pas de doublons, et les fiches ne sont pas touchées. Mais les
 * compétences reprennent le texte et les prérequis du code, et ce que le MJ a
 * supprimé revient : en production, seedAtStartup suffit.
 */
export const seedCatalog = (
  prisma: PrismaClient,
  log: (line: string) => void = console.log,
) => run(prisma, SEEDS, log);

/**
 * Ce que l'image fait au démarrage, après les migrations : remplit les
 * catalogues qui ne l'ont jamais été. Ensuite, le MJ a le dernier mot (page
 * Catalogue) : un second passage reviendrait sur ses changements.
 */
export const seedAtStartup = async (
  prisma: PrismaClient,
  log: (line: string) => void = console.log,
) => {
  const done = await prisma.catalogSeed.findMany();
  const names = new Set(done.map((s) => s.name));
  return run(
    prisma,
    SEEDS.filter((s) => !names.has(s.name)),
    log,
  );
};
