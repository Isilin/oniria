import {
  data as routeResponse,
  redirect,
  type LoaderFunctionArgs,
} from 'react-router';

import type { Session } from '@/lib/auth-client';

/**
 * Données d'une page, préparées par le serveur (server/feature/pages) :
 * injectées dans index.html au premier affichage, puis demandées à
 * `/api/page-data` à chaque navigation. La page attend ses données avant de
 * s'afficher, comme avec Next.
 */
export interface PageData {
  session: Session | null;
  /** Valeurs initiales de SWR, par clé d'API. */
  fallback: Record<string, unknown>;
  /** Boutons de connexion de test (aperçus seulement). */
  testLogin: boolean;
  notFound?: true;
  error?: 'page' | 'global';
}

type PageResult = PageData | { redirect: string };

/** Id de la balise <script> qui porte les données dans index.html. */
const PAGE_DATA_ID = 'oniria-data';

/** Erreur de chargement d'une page (base injoignable, réseau…). */
export class PageLoadError extends Error {}

const fetchPageData = async (
  path: string,
  signal?: AbortSignal,
): Promise<PageResult> => {
  let response: Response;
  try {
    response = await fetch(`/api/page-data?path=${encodeURIComponent(path)}`, {
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new PageLoadError('Réseau injoignable.');
  }
  if (!response.ok) throw new PageLoadError(`HTTP ${response.status}`);
  return (await response.json()) as PageResult;
};

/** Données du premier affichage, gardées pour le premier passage du loader. */
let first: PageResult | null = null;

/**
 * Données du premier affichage : injectées par le serveur, sinon demandées
 * à l'API (aperçus Vercel et `vp dev`, où index.html est servi tel quel).
 * Une redirection est suivie tout de suite ; null : la page part ailleurs.
 */
export const bootPageData = async (): Promise<PageData | null> => {
  const text = document.getElementById(PAGE_DATA_ID)?.textContent;
  try {
    first = text
      ? (JSON.parse(text) as PageData)
      : await fetchPageData(window.location.pathname);
  } catch {
    return { session: null, fallback: {}, testLogin: false, error: 'global' };
  }
  if ('redirect' in first) {
    window.location.replace(first.redirect);
    return null;
  }
  return first;
};

/**
 * Loader de toutes les pages : les données du premier affichage, puis
 * celles de `/api/page-data`. Redirige comme le serveur (vers l'accueil sans
 * droits) ; page introuvable : 404.
 */
export const pageLoader = async ({
  request,
}: LoaderFunctionArgs): Promise<PageData> => {
  let result: PageResult;
  if (first) {
    result = first;
    first = null;
  } else {
    result = await fetchPageData(new URL(request.url).pathname, request.signal);
  }
  if ('redirect' in result) throw redirect(result.redirect);
  if (result.error) {
    throw new PageLoadError(`Page en erreur (${result.error}).`);
  }
  // Fiche ou table introuvable : la page « introuvable » (404).
  if (result.notFound) throw routeResponse(null, { status: 404 });
  return result;
};
