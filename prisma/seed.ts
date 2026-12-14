import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { directDatabaseUrl } from '../src/lib/db/url';
import { seedCatalog } from './seeds';

/**
 * Remplit les catalogues de règles. Lancé par `prisma db seed` (Vercel, dev)
 * et, dans l'image, comme commande ponctuelle.
 */
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: directDatabaseUrl() }),
});

seedCatalog(prisma)
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
