import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';
import { appDatabaseUrl } from './url';

// Les valeurs calculées (facultés, existences…) sont dans src/lib/rules,
// partagées entre le client et le serveur.

const createClient = () =>
  new PrismaClient({
    // Connexion via le pooler (POSTGRES_PRISMA_URL) sur Vercel,
    // DATABASE_URL sur forge.
    adapter: new PrismaPg({ connectionString: appDatabaseUrl() }),
  });

declare const globalThis: {
  prismaGlobal: ReturnType<typeof createClient>;
} & typeof global;

const prisma = globalThis.prismaGlobal ?? createClient();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma;
