export const PATH_PARAM = '__path';

/**
 * La requête envoyée par le navigateur, reconstruite depuis la réécriture
 * de vercel.json (`/api/<chemin>?q` → `/api/server?__path=<chemin>&q`).
 */
export const toApiRequest = (request: Request): Request => {
  const url = new URL(request.url);
  const path = url.searchParams.get(PATH_PARAM);
  if (path === null) return request;
  url.searchParams.delete(PATH_PARAM);
  url.pathname = `/api/${path.replace(/^\/+/, '')}`;
  return new Request(url, request);
};
