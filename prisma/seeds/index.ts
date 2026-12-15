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
 * `startup` : catalogue que seul le code écrit, rejoué à chaque démarrage de
 * l'image (DB_SEED=1) pour suivre la version déployée. L'équipement n'en est
 * pas : le MJ le modifie dans l'appli (page Catalogue), et un passage
 * recréerait les modèles qu'il a retirés ou renommés.
 */
const SEEDS: ReadonlyArray<{
  readonly name: string;
  readonly seed: Seed;
  readonly startup: boolean;
}> = [
  { name: 'corpus-type.seed.ts', seed: corpusType, startup: true },
  { name: 'equipment.seed.ts', seed: equipment, startup: false },
  { name: 'potential.seed.ts', seed: potential, startup: true },
  { name: 'skills.seed.ts', seed: skills, startup: true },
];

const run = async (
  prisma: PrismaClient,
  seeds: typeof SEEDS,
  log: (line: string) => void,
) => {
  // Séquentiel : chaque seed attend la fin du précédent.
  for (const { name, seed } of seeds) {
    await seed(prisma);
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
 * Les seuls catalogues que possède le code (types de Corpus, potentiels,
 * compétences) : ce que l'image rejoue au démarrage, après les migrations.
 * Ne touche ni aux fiches ni au catalogue d'équipement du MJ.
 */
export const seedCodeCatalog = (
  prisma: PrismaClient,
  log: (line: string) => void = console.log,
) =>
  run(
    prisma,
    SEEDS.filter((s) => s.startup),
    log,
  );
