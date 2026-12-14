import { createApp } from './app';
import { makeLiveDeps } from './live';
import { toApiRequest } from './platform/vercel-request';

// Aperçus Vercel : index.html est servi tel quel (statique), le front
// demande les données de la page à /api/page-data.
const app = createApp(makeLiveDeps(null));

/** Fonction Vercel unique de l'API (aperçus). */
export default {
  fetch: (request: Request) => app.fetch(toApiRequest(request)),
};
