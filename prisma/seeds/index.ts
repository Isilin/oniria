import type { PrismaClient } from '../../src/generated/prisma/client';
import corpusType from './corpus-type.seed';
import equipment from './equipment.seed';
import potential from './potential.seed';
import skills from './skills.seed';

type Seed = (prisma: PrismaClient) => Promise<unknown>;

/**
 * Catalogues de règles, dans l'ordre d'application (celui des noms de
 * fichiers). Imports statiques : le seed peut être empaqueté dans l'image.
 *
 * `once` : catalogue que le MJ modifie ensuite dans l'appli (page Catalogue).
 * Le démarrage de l'image (DB_SEED=1) ne le remplit qu'une fois : un second
 * passage recréerait les modèles que le MJ a retirés ou renommés. Les autres,
 * que seul le code écrit, sont rejoués à chaque démarrage pour suivre la
 * version déployée.
 */
const SEEDS: ReadonlyArray<{
  readonly name: string;
  readonly seed: Seed;
  readonly once: boolean;
}> = [
  { name: 'corpus-type.seed.ts', seed: corpusType, once: false },
  { name: 'equipment.seed.ts', seed: equipment, once: true },
  { name: 'potential.seed.ts', seed: potential, once: false },
  { name: 'skills.seed.ts', seed: skills, once: false },
];

const run = async (
  prisma: PrismaClient,
  seeds: typeof SEEDS,
  log: (line: string) => void,
) => {
  // Séquentiel : chaque seed attend la fin du précédent.
  for (const { name, seed, once } of seeds) {
    await seed(prisma);
    // Noté après coup : un passage interrompu sera repris au suivant.
    if (once) {
      await prisma.catalogSeed.upsert({
        where: { name },
        create: { name },
        update: {},
      });
    }
    log(`✔ ${name}`);
  }
};

/**
 * Remplit les catalogues (types de Corpus, potentiels, compétences, équipement). Chaque
 * seed utilise des upsert : on peut le relancer sans créer de doublons ni
 * toucher aux fiches.
 */
export const seedCatalog = (
  prisma: PrismaClient,
  log: (line: string) => void = console.log,
) => run(prisma, SEEDS, log);

/**
 * Ce que l'image fait au démarrage, après les migrations : rejoue les
 * catalogues que possède le code (types de Corpus, potentiels, compétences)
 * et remplit celui d'équipement s'il ne l'a jamais été. Ne touche pas aux
 * fiches, ni ensuite au catalogue d'équipement du MJ.
 */
export const seedAtStartup = async (
  prisma: PrismaClient,
  log: (line: string) => void = console.log,
) => {
  const done = await prisma.catalogSeed.findMany();
  const names = new Set(done.map((s) => s.name));
  return run(
    prisma,
    SEEDS.filter((s) => !s.once || !names.has(s.name)),
    log,
  );
};
