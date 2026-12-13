import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import 'dotenv/config';
import { directDatabaseUrl } from '../src/lib/db/url';
import { ensureTestData } from '../src/lib/server/test-data';

/**
 * Personnages fictifs pour tester l'appli (jamais en production).
 * Les catalogues doivent être remplis avant : `pnpm prisma:seed`.
 */
if (process.env.VERCEL_ENV === 'production') {
  console.error('Refusé : pas de données de test en production.');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: directDatabaseUrl() }),
});

ensureTestData(prisma)
  .then(async (created) => {
    console.log(
      created.length
        ? `✔ Personnages de test créés : ${created.join(', ')}`
        : '✔ Données de test déjà présentes.',
    );
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
