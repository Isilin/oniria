type Env = Readonly<Record<string, string | undefined>>;

export interface AuthConfig {
  /** Client OAuth Google (mêmes variables qu'Auth.js). */
  readonly googleId: string;
  readonly googleSecret: string;
}

/**
 * Connexion Google : AUTH_GOOGLE_ID et AUTH_GOOGLE_SECRET, comme avec
 * Auth.js. null sans AUTH_GOOGLE_ID : la connexion Google est alors
 * indisponible, le reste fonctionne (tests, CI, aperçu tout neuf).
 */
export const readAuthConfig = (env: Env = process.env): AuthConfig | null => {
  const googleId = env.AUTH_GOOGLE_ID;
  if (!googleId) return null;
  const googleSecret = env.AUTH_GOOGLE_SECRET;
  if (!googleSecret)
    throw new Error('Missing environment variable AUTH_GOOGLE_SECRET');
  return { googleId, googleSecret };
};

/**
 * Origine publique (ONIRIA_ORIGIN, sur forge) : celle des URL de retour de
 * Google. Sans elle (aperçus, local), l'origine de la requête.
 */
export const readOrigin = (env: Env = process.env): string | undefined =>
  env.ONIRIA_ORIGIN?.replace(/\/+$/, '') || undefined;
