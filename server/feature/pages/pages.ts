import { Hono, type Context } from 'hono';

import {
  findSheet,
  findTeam,
  listSheets,
  listTeams,
  listWhitelist,
  loadCatalog,
} from '@/lib/server/queries';
import { listRandomTables } from '@/lib/server/random-tables';
import { isTestLoginEnabled } from '@/lib/server/test-login';

import { getSession, type Session } from '../auth/session';

/**
 * Données d'une page : injectées dans index.html au premier affichage, puis
 * lues par `/api/page-data` à chaque navigation (comme les props des pages
 * de Next, qui attendaient leurs données avant d'afficher la page).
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
  /**
   * La page n'a pas pu se charger : `page` (ses données ; la mise en page
   * reste), `global` (la session elle-même : base injoignable).
   */
  readonly error?: 'page' | 'global';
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
  readonly pattern: RegExp;
  readonly load: (
    session: Session | null,
    param: string | undefined,
  ) => Promise<Outcome>;
}> = [
  {
    pattern: /^\/$/,
    // La liste des fiches arrive avec la page.
    load: async (session) => ({
      fallback: session
        ? { '/api/sheets': await listSheets(session.user) }
        : {},
    }),
  },
  {
    pattern: /^\/sheet\/([^/]+)$/,
    load: async (session, id = '') => {
      if (!session) return { redirect: '/' };
      // Le MJ passe d'une fiche à l'autre d'une table et ouvre ses tables
      // aléatoires. Ni les unes ni les autres ne vont aux joueurs.
      const [sheet, teams, randomTables] = await Promise.all([
        findSheet(id, session.user),
        isAdmin(session) ? listTeams() : null,
        isAdmin(session) ? listRandomTables() : null,
      ]);
      // Fiche supprimée, cachée, ou adresse fausse : la page « introuvable » (404).
      if (!sheet) return { notFound: true };
      return {
        fallback: {
          [`/api/sheets/${id}`]: sheet,
          ...(teams && { '/api/teams': teams }),
          ...(randomTables && { '/api/random-tables': randomTables }),
        },
      };
    },
  },
  {
    pattern: /^\/team$/,
    load: async (session) => {
      if (!isAdmin(session)) return { redirect: '/' };
      return { fallback: { '/api/teams': await listTeams() } };
    },
  },
  {
    pattern: /^\/team\/([^/]+)$/,
    load: async (session, id = '') => {
      if (!session || !isAdmin(session)) return { redirect: '/' };
      const [team, sheets, randomTables] = await Promise.all([
        findTeam(id),
        listSheets(session.user),
        listRandomTables(),
      ]);
      if (!team) return { notFound: true };
      return {
        fallback: {
          '/api/sheets': sheets,
          [`/api/teams/${id}`]: team,
          '/api/random-tables': randomTables,
        },
      };
    },
  },
  {
    pattern: /^\/catalogue$/,
    load: async (session) => {
      if (!isAdmin(session)) return { redirect: '/' };
      const [catalog, randomTables] = await Promise.all([
        loadCatalog(),
        listRandomTables(),
      ]);
      return {
        fallback: {
          '/api/catalog': catalog,
          '/api/random-tables': randomTables,
        },
      };
    },
  },
  {
    pattern: /^\/whitelist$/,
    load: async (session) => {
      if (!isAdmin(session)) return { redirect: '/' };
      return { fallback: { '/api/whitelist': await listWhitelist() } };
    },
  },
];

type Resolved =
  | { readonly redirect: string }
  | { readonly status: 200 | 404 | 500; readonly data: PageData };

const decodePath = (path: string) => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

/** La page de `path` : redirection, ou ses données et son code HTTP. */
export const resolvePage = async (
  c: Context,
  path: string,
): Promise<Resolved> => {
  const testLogin = isTestLoginEnabled();
  let session: Session | null;
  try {
    session = await getSession(c);
  } catch (error) {
    console.error(error);
    return {
      status: 500,
      data: { session: null, fallback: {}, testLogin, error: 'global' },
    };
  }

  const decoded = decodePath(path);
  for (const page of PAGES) {
    const match = page.pattern.exec(decoded);
    if (!match) continue;
    let outcome: Outcome;
    try {
      outcome = await page.load(session, match[1]);
    } catch (error) {
      console.error(error);
      return {
        status: 500,
        data: { session, fallback: {}, testLogin, error: 'page' },
      };
    }
    if ('redirect' in outcome) return outcome;
    if ('notFound' in outcome) {
      return {
        status: 404,
        data: { session, fallback: {}, testLogin, notFound: true },
      };
    }
    return {
      status: 200,
      data: { session, fallback: outcome.fallback, testLogin },
    };
  }
  // Adresse inconnue : la page 404, avec la session (l'en-tête reste celui
  // de la personne connectée).
  return {
    status: 404,
    data: { session, fallback: {}, testLogin, notFound: true },
  };
};

/** Pages dynamiques : jamais en cache (comme Next). */
const NO_STORE = 'private, no-cache, no-store, max-age=0, must-revalidate';

/**
 * Données d'une page pour la navigation côté client :
 * `{ redirect }` ou les données de la page (`notFound`, `error` compris).
 */
export const pageDataRoutes = () =>
  new Hono().get('/page-data', async (c) => {
    c.header('Cache-Control', NO_STORE);
    const resolved = await resolvePage(c, c.req.query('path') ?? '/');
    return c.json('redirect' in resolved ? resolved : resolved.data);
  });

/**
 * Pages du front : index.html (du build Vite) avec la session et les
 * données de la page. Tout chemin hors /api et /assets passe par ici.
 * `indexHtml` null : front pas construit, 404 simple.
 */
export const pageRoutes = (indexHtml: () => string | null) =>
  new Hono().get('*', async (c) => {
    const html = indexHtml();
    if (html === null || /^\/(api|assets)\//.test(c.req.path)) {
      return c.notFound();
    }
    const resolved = await resolvePage(c, c.req.path);
    // 307, comme redirect() de Next.
    if ('redirect' in resolved) return c.redirect(resolved.redirect, 307);
    c.header('Cache-Control', NO_STORE);
    return c.html(injectPageData(html, resolved.data), resolved.status);
  });
