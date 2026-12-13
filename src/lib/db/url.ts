/**
 * URL de connexion à Postgres.
 *
 * - Vercel (prod actuelle et aperçus) : variables de l'intégration Neon,
 *   `POSTGRES_PRISMA_URL` (pooler) et `POSTGRES_URL_NON_POOLING` (directe).
 *   Elles restent prioritaires : sur Vercel, rien ne change.
 * - forge : une seule variable, `DATABASE_URL` (connexion directe, sans
 *   pooler), utilisée seulement quand les variables Vercel sont absentes.
 */
type Env = Record<string, string | undefined>;

/** Connexion de l'application (requêtes) : le pooler s'il existe. */
export const appDatabaseUrl = (env: Env = process.env) =>
  env.POSTGRES_PRISMA_URL ?? env.DATABASE_URL ?? env.POSTGRES_URL_NON_POOLING;

/** Connexion directe, nécessaire aux migrations et au seed. */
export const directDatabaseUrl = (env: Env = process.env) =>
  env.POSTGRES_URL_NON_POOLING ?? env.DATABASE_URL ?? env.POSTGRES_PRISMA_URL;
