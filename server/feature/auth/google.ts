import { decodeIdToken, Google } from 'arctic';

/** Ce qu'Auth.js retenait du profil Google (claims de l'id_token). */
export interface GoogleProfile {
  readonly sub: string;
  readonly email?: string;
  readonly name?: string;
  readonly picture?: string;
}

/** Jetons rangés dans la table `accounts`, comme le faisait Auth.js. */
export interface GoogleTokens {
  readonly access_token?: string;
  readonly id_token?: string;
  readonly refresh_token?: string;
  /** Secondes depuis l'époque Unix. */
  readonly expires_at?: number;
  readonly scope?: string;
  readonly token_type?: string;
}

/** OAuth Google (Arctic en vrai, une imitation dans les tests). */
export interface GoogleOAuth {
  readonly authorizationUrl: (
    redirectUri: string,
    state: string,
    codeVerifier: string,
  ) => URL;
  readonly exchange: (
    redirectUri: string,
    code: string,
    codeVerifier: string,
  ) => Promise<{ profile: GoogleProfile; tokens: GoogleTokens }>;
}

/** Portées demandées par le fournisseur Google d'Auth.js. */
const SCOPES = ['openid', 'profile', 'email'];

interface TokenResponse {
  access_token?: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number | string;
  scope?: string;
  token_type?: string;
}

/**
 * Client Google : l'URL de redirection dépend de l'origine (prod, aperçus,
 * local), d'où un client Arctic par appel.
 */
export const makeGoogle = (
  clientId: string,
  clientSecret: string,
): GoogleOAuth => ({
  authorizationUrl: (redirectUri, state, codeVerifier) =>
    new Google(clientId, clientSecret, redirectUri).createAuthorizationURL(
      state,
      codeVerifier,
      SCOPES,
    ),
  exchange: async (redirectUri, code, codeVerifier) => {
    const tokens = await new Google(
      clientId,
      clientSecret,
      redirectUri,
    ).validateAuthorizationCode(code, codeVerifier);
    const data = tokens.data as TokenResponse;
    // L'id_token vient directement de Google (échange du code en HTTPS,
    // avec le secret) : pas de signature à vérifier (OIDC Core, 3.1.3.7).
    const profile = decodeIdToken(tokens.idToken()) as GoogleProfile;
    return {
      profile,
      tokens: {
        access_token: data.access_token,
        id_token: data.id_token,
        refresh_token: data.refresh_token,
        expires_at:
          data.expires_in === undefined
            ? undefined
            : Math.floor(Date.now() / 1000) + Number(data.expires_in),
        scope: data.scope,
        // Auth.js (oauth4webapi) le rangeait en minuscules.
        token_type: data.token_type?.toLowerCase(),
      },
    };
  },
});
