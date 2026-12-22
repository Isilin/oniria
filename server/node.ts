import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';

import prisma from '@/lib/db/prisma';
import { directDatabaseUrl } from '@/lib/db/url';

import { seedAtStartup } from '../prisma/seeds';
import { createApp } from './app';
import { migrateDatabase } from './db/migrate';
import { makeLiveDeps } from './live';

/**
 * Serveur Node du conteneur (forge) : l'API sous /api, le front construit
 * (dist/) et ses pages. DB_MIGRATE=1 applique les migrations en attente
 * avant de servir (image Docker) ; ailleurs, rien n'est migré ici. DB_SEED=1
 * rejoue ensuite les catalogues que possède le code (prisma/seeds), ceux de la
 * version déployée, et remplit une seule fois le catalogue d'équipement, que
 * le MJ modifie ensuite. Les fiches ne sont pas touchées.
 */
const PORT = Number(process.env.PORT ?? 3000);
const STATIC_ROOT = process.env.STATIC_ROOT ?? './dist';

const IMMUTABLE = 'public, max-age=31536000, immutable';
const REVALIDATE = 'no-cache';

const main = async () => {
  if (process.env.DB_MIGRATE === '1') {
    const url = directDatabaseUrl();
    if (!url) throw new Error('Missing environment variable DATABASE_URL');
    const applied = await migrateDatabase(
      url,
      process.env.MIGRATIONS_DIR ?? 'prisma/migrations',
    );
    console.log(
      applied.length > 0
        ? `Migrations appliquées : ${applied.join(', ')}`
        : 'Base à jour',
    );
  }

  if (process.env.DB_SEED === '1') {
    await seedAtStartup(prisma, () => {});
    console.log('Catalogues à jour');
  }

  // index.html du build, lu une fois ; null tant que le front n'est pas construit.
  const indexHtml = await readFile(
    join(STATIC_ROOT, 'index.html'),
    'utf8',
  ).catch(() => null);

  const app = createApp(makeLiveDeps(indexHtml), {
    assets: serveStatic({
      root: STATIC_ROOT,
      // index.html passe par les pages, avec leurs données.
      rewriteRequestPath: (path) => (path === '/' ? '/__no_index__' : path),
      onFound: (_path, c) => {
        // Les fichiers hachés de /assets ne changent jamais ; le reste se revalide.
        c.header(
          'Cache-Control',
          c.req.path.startsWith('/assets/') ? IMMUTABLE : REVALIDATE,
        );
      },
    }),
  });

  const server = serve({ fetch: app.fetch, port: PORT }, ({ port }) => {
    console.log(`Oniria écoute sur le port ${port}`);
  });

  // Coolify arrête le conteneur par SIGTERM : finir les requêtes en cours.
  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
