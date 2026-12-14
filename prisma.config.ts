import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { directDatabaseUrl } from './src/lib/db/url';

/**
 * Configuration de la CLI Prisma (migrations, seed, studio).
 * L'application, elle, se connecte via l'adaptateur pg (src/lib/db/prisma.ts).
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Connexion directe (sans pooler), nécessaire aux migrations.
    url: directDatabaseUrl(),
  },
});
