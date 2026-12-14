import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import path from 'node:path';

import { migrateDatabase } from '../db/migrate';

const MIGRATIONS = path.resolve(import.meta.dirname, '../../prisma/migrations');

/**
 * Base de test : PGlite derrière un serveur de socket local (Prisma s'y
 * connecte comme à un vrai Postgres), migrée. Les variables de connexion
 * pointent dessus : importer `@/lib/db/prisma` APRÈS cet appel.
 */
export const startTestDatabase = async () => {
  const db = await PGlite.create();
  // Prisma ouvre plusieurs connexions ; PGlite les sert une requête à la fois.
  const server = new PGLiteSocketServer({
    db,
    host: '127.0.0.1',
    port: 0,
    maxConnections: 20,
  });
  await server.start();
  const url = `postgresql://postgres:postgres@${server.getServerConn()}/postgres?sslmode=disable`;
  await migrateDatabase(url, MIGRATIONS);
  for (const name of [
    'POSTGRES_PRISMA_URL',
    'POSTGRES_URL_NON_POOLING',
    'DATABASE_URL',
  ]) {
    process.env[name] = url;
  }
  return {
    url,
    stop: async () => {
      await server.stop();
      await db.close();
    },
  };
};
