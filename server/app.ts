import { Hono, type MiddlewareHandler } from 'hono';

import type { Deps } from './deps';
import { authRoutes } from './feature/auth/auth.routes';
import { catalogRoutes } from './feature/catalog/catalog.routes';
import { rulesRoutes } from './feature/catalog/rules.routes';
import { pageDataRoutes, pageRoutes } from './feature/pages/pages';
import { sheetsRoutes } from './feature/sheets/sheets.routes';
import { teamsRoutes } from './feature/teams/teams.routes';
import { whitelistRoutes } from './feature/whitelist/whitelist.routes';
import { healthRoutes } from './platform/health';

/**
 * L'application : l'API sous /api, puis les fichiers du front (`assets`,
 * en production), puis les pages (index.html avec leurs données).
 */
export const createApp = (
  deps: Deps,
  { assets }: { readonly assets?: MiddlewareHandler } = {},
) => {
  const api = new Hono()
    // Réponses propres à la personne connectée : jamais en cache partagé.
    .use('*', async (c, next) => {
      await next();
      if (!c.res.headers.has('Cache-Control')) {
        c.res.headers.set('Cache-Control', 'private, no-store');
      }
    })
    .route('/', healthRoutes(deps.checkDatabase))
    .route('/', authRoutes(deps))
    .route('/', sheetsRoutes())
    .route('/', teamsRoutes())
    .route('/', whitelistRoutes())
    .route('/', catalogRoutes())
    .route('/', rulesRoutes())
    .route('/', pageDataRoutes())
    .all('*', (c) => c.json({ error: 'Introuvable.' }, 404));

  const app = new Hono().route('/api', api);
  if (assets) app.use('*', assets);
  app.route('/', pageRoutes(deps.indexHtml));

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: 'Erreur serveur.' }, 500);
  });

  return app;
};
