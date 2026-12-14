import { Hono, type Context } from 'hono';

import {
  findSheet,
  findTeam,
  listSheets,
  listTeams,
  listWhitelist,
} from '@/lib/server/queries';
import { isTestLoginEnabled } from '@/lib/server/test-login';

import { getSession, type Session } from '../auth/session';

/**
 * Données d'une page, injectées dans index.html : le front s'affiche tout
 * de suite, sans appel à l'API (comme les props des pages de Next).
 */
export interface PageData {
  /** La session, pour `useSession()` (null : pas connecté). */
  readonly session: Session | null;
  /** Valeurs initiales de SWR, par clé d'API (comme `SWRFallback`). */
  readonly fallback: Record<string, unknown>;
  /** Boutons de connexion de test (aperçus seulement). */
  readonly testLogin: boolean;
  /** Page introuvable (404). */
  readonly notFound?: true;
}

/** Id de la balise qui porte les données dans index.html. */
export const PAGE_DATA_ID = 'oniria-data';

/**
 * JSON sûr dans une balise <script> : `<` (donc `</script>`) et les
 * séparateurs de ligne Unicode sont échappés.
 */
const scriptJson = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/** index.html avec les données de la page, juste avant </head>. */
export const injectPageData = (html: string, data: PageData) =>
  html.replace(
    '</head>',
    `<script id="${PAGE_DATA_ID}" type="application/json">${scriptJson(data)}</script></head>`,
  );

type Outcome =
  | { readonly redirect: string }
  | { readonly notFound: true }
  | { readonly fallback: Record<string, unknown> };

const isAdmin = (session: Session | null) => session?.user.role === 'ADMIN';

/**
 * Les pages de src/app : mêmes gardes (redirection vers l'accueil sans
 * session, ou sans rôle MJ), mêmes requêtes, mêmes 404.
 */
const PAGES: ReadonlyArray<{
  readonly path: string;
  readonly load: (c: Context, session: Session | null) => Promise<Outcome>;
}> = [
  {
    path: '/',
    // La liste des fiches arrive avec la page.
    load: async (_c, session) => ({
      fallback: session
        ? { '/api/sheets': await listSheets(session.user.id) }
        : {},
    }),
  },
  {
    path: '/sheet/:id',
    load: async (c, session) => {
      if (!session) return { redirect: '/' };
      const id = c.req.param('id') ?? '';
      const sheet = await findSheet(id);
      // Fiche supprimée ou adresse fausse : la page « introuvable » (404).
      if (!sheet) return { notFound: true };
      return { fallback: { [`/api/sheets/${id}`]: sheet } };
    },
  },
  {
    path: '/team',
    load: async (_c, session) => {
      if (!isAdmin(session)) return { redirect: '/' };
      return { fallback: { '/api/teams': await listTeams() } };
    },
  },
  {
    path: '/team/:id',
    load: async (c, session) => {
      if (!session || !isAdmin(session)) return { redirect: '/' };
      const id = c.req.param('id') ?? '';
      const [team, sheets] = await Promise.all([
        findTeam(id),
        listSheets(session.user.id),
      ]);
      if (!team) return { notFound: true };
      return {
        fallback: { '/api/sheets': sheets, [`/api/teams/${id}`]: team },
      };
    },
  },
  {
    path: '/whitelist',
    load: async (_c, session) => {
      if (!isAdmin(session)) return { redirect: '/' };
      return { fallback: { '/api/whitelist': await listWhitelist() } };
    },
  },
];

/** Pages dynamiques : jamais en cache (comme Next). */
const NO_STORE = 'private, no-cache, no-store, max-age=0, must-revalidate';

const render = (
  c: Context,
  html: string,
  session: Session | null,
  outcome: Exclude<Outcome, { redirect: string }>,
) => {
  const notFound = 'notFound' in outcome;
  const data: PageData = {
    session,
    fallback: notFound ? {} : outcome.fallback,
    testLogin: isTestLoginEnabled(),
    ...(notFound ? { notFound: true as const } : {}),
  };
  c.header('Cache-Control', NO_STORE);
  return c.html(injectPageData(html, data), notFound ? 404 : 200);
};

/**
 * Pages du front : index.html (du build Vite) avec la session et les
 * données de la page. Tout autre chemin hors /api et /assets : la page 404,
 * avec la session (l'en-tête reste celui de la personne connectée).
 * `indexHtml` null : front pas construit, 404 simple.
 */
export const pageRoutes = (indexHtml: () => string | null) => {
  const app = new Hono();
  for (const page of PAGES) {
    app.get(page.path, async (c) => {
      const html = indexHtml();
      if (html === null) return c.notFound();
      const session = await getSession(c);
      const outcome = await page.load(c, session);
      // 307, comme redirect() de Next.
      if ('redirect' in outcome) return c.redirect(outcome.redirect, 307);
      return render(c, html, session, outcome);
    });
  }
  app.get('*', async (c) => {
    const html = indexHtml();
    if (html === null || /^\/(api|assets)\//.test(c.req.path)) {
      return c.notFound();
    }
    return render(c, html, await getSession(c), { notFound: true });
  });
  return app;
};
