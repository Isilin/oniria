import 'dotenv/config';
import { appDatabaseUrl, directDatabaseUrl } from '../src/lib/db/url';
import { demoRefusal } from './demo/guard';

/**
 * Données de test pour essayer l'appli : comptes et personnages fictifs, et
 * un exemple de chaque cas de figure (prisma/demo). Jamais en production.
 * Les catalogues doivent être remplis avant : `pnpm prisma:seed`.
 */
const main = async () => {
  // Les deux adresses : l'app lit par le pooler, les migrations en direct.
  const refusal =
    demoRefusal(process.env, appDatabaseUrl()) ??
    demoRefusal(process.env, directDatabaseUrl());
  if (refusal) throw new Error(`Données de test refusées : ${refusal}.`);

  // Importés après le contrôle : le client Prisma lit l'adresse au chargement.
  const { default: prisma } = await import('../src/lib/db/prisma');
  const { ensureTestData } = await import('../src/lib/server/test-data');
  const { seedDemo } = await import('./demo');
  try {
    await ensureTestData(prisma);
    const created = await seedDemo();
    console.log(
      created
        ? `✔ ${created} fiche(s) de test créée(s).`
        : '✔ Données de test déjà présentes.',
    );
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
