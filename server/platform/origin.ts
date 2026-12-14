import type { Context } from 'hono';

/**
 * Origine publique de la requête : `origin` s'il est fixé (ONIRIA_ORIGIN),
 * sinon celle vue par le client derrière le proxy (en-têtes X-Forwarded-*).
 */
export const requestOrigin = (c: Context, origin: string | undefined) => {
  if (origin) return origin;
  const url = new URL(c.req.url);
  const proto =
    c.req.header('x-forwarded-proto')?.split(',')[0]?.trim() ??
    url.protocol.replace(':', '');
  const host =
    c.req.header('x-forwarded-host')?.split(',')[0]?.trim() ?? url.host;
  return `${proto}://${host}`;
};

/**
 * Chemin de retour après connexion : seulement sur ce site (un chemin, ou
 * une URL de la même origine), sinon l'accueil.
 */
export const safeCallbackPath = (value: string | undefined, origin: string) => {
  if (!value) return '/';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    if (url.origin === origin) return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    // Ni chemin ni URL : l'accueil.
  }
  return '/';
};
