import type {
  GoogleOAuth,
  GoogleProfile,
  GoogleTokens,
} from '../feature/auth/google';

/**
 * Google imité : l'URL d'autorisation reprend l'état et l'URL de retour ;
 * l'échange de code renvoie le profil de `next` (ou échoue s'il est null).
 */
export const fakeGoogle = () => {
  const calls: Array<{ redirectUri: string; code: string; verifier: string }> =
    [];
  const fake = {
    next: null as GoogleProfile | null,
    calls,
    oauth: {
      authorizationUrl: (redirectUri, state, verifier) => {
        const url = new URL('https://accounts.google.test/o/oauth2/v2/auth');
        url.searchParams.set('redirect_uri', redirectUri);
        url.searchParams.set('state', state);
        url.searchParams.set('verifier_length', String(verifier.length));
        return url;
      },
      exchange: async (redirectUri, code, verifier) => {
        calls.push({ redirectUri, code, verifier });
        if (!fake.next) throw new Error('invalid_grant');
        const tokens: GoogleTokens = {
          access_token: 'access',
          id_token: 'id',
          expires_at: 1_900_000_000,
          scope: 'openid profile email',
          token_type: 'bearer',
        };
        return { profile: fake.next, tokens };
      },
    } satisfies GoogleOAuth,
  };
  return fake;
};
