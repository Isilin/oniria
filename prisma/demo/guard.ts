type Env = Record<string, string | undefined>;

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const isDemoHost = (host: string) =>
  LOCAL_HOSTS.includes(host) || host.endsWith('.neon.tech');

/**
 * Pourquoi refuser d'écrire des données de test dans cette base, ou `null`
 * si on peut. Il faut un aperçu Vercel ou un poste de développement, ET une
 * base Neon ou locale : la base de production (forge) n'est ni l'une ni
 * l'autre, donc une variable mal posée ne suffit pas à l'atteindre.
 */
export const demoRefusal = (env: Env, url: string | undefined) => {
  const preview = env.VERCEL_ENV === 'preview';
  if (env.VERCEL_ENV === 'production') return 'environnement de production';
  if (env.NODE_ENV === 'production' && !preview) {
    return 'NODE_ENV=production hors d’un aperçu Vercel';
  }
  if (!url) return 'aucune base de données configurée';
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return 'adresse de base illisible';
  }
  return isDemoHost(host) ? null : 'cette base n’est ni locale, ni chez Neon';
};
