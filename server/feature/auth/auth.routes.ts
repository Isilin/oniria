import { generateCodeVerifier, generateState } from 'arctic';
import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import prisma from '@/lib/db/prisma';
import { ensureTestData } from '@/lib/server/test-data';
import { isTestLoginEnabled, TEST_ACCOUNTS } from '@/lib/server/test-login';

import { requestOrigin, safeCallbackPath } from '../../platform/origin';
import type { GoogleOAuth } from './google';
import { endSession, getSession, isSecure, startSession } from './session';
import { signInWithGoogle } from './sign-in';

export interface AuthRoutesDeps {
  /** null quand AUTH_GOOGLE_ID n'est pas défini. */
  readonly google: GoogleOAuth | null;
  /** ONIRIA_ORIGIN, sinon l'origine de la requête. */
  readonly origin: string | undefined;
}

/** Cookies de l'aller-retour chez Google : 10 minutes. */
const FLOW_COOKIES = {
  state: 'oniria.oauth-state',
  verifier: 'oniria.oauth-verifier',
  callback: 'oniria.oauth-callback',
} as const;
const FLOW_MAX_AGE_S = 10 * 60;

const setFlowCookie = (c: Context, name: string, value: string) =>
  setCookie(c, name, value, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecure(c),
    path: '/api/auth',
    maxAge: FLOW_MAX_AGE_S,
  });

const clearFlowCookies = (c: Context) => {
  for (const name of Object.values(FLOW_COOKIES)) {
    deleteCookie(c, name, { path: '/api/auth', secure: isSecure(c) });
  }
};

/** Retour à l'accueil, qui explique l'échec (`?error=…`), comme Auth.js. */
const toError = (c: Context, error: string) =>
  c.redirect(`/?error=${encodeURIComponent(error)}`, 302);

/**
 * Connexion Google (OAuth avec PKCE, via Arctic), sur les chemins d'Auth.js :
 * l'URL de retour déclarée chez Google (`/api/auth/callback/google`) ne
 * change pas.
 */
export const authRoutes = ({ google, origin }: AuthRoutesDeps) =>
  new Hono()
    .get('/auth/signin/google', (c) => {
      if (!google) return toError(c, 'Configuration');
      const base = requestOrigin(c, origin);
      const state = generateState();
      const verifier = generateCodeVerifier();
      setFlowCookie(c, FLOW_COOKIES.state, state);
      setFlowCookie(c, FLOW_COOKIES.verifier, verifier);
      setFlowCookie(
        c,
        FLOW_COOKIES.callback,
        safeCallbackPath(c.req.query('callbackUrl'), base),
      );
      const url = google.authorizationUrl(
        `${base}/api/auth/callback/google`,
        state,
        verifier,
      );
      return c.redirect(url.toString(), 302);
    })

    .get('/auth/callback/google', async (c) => {
      if (!google) return toError(c, 'Configuration');
      const state = getCookie(c, FLOW_COOKIES.state);
      const verifier = getCookie(c, FLOW_COOKIES.verifier);
      const callback = getCookie(c, FLOW_COOKIES.callback) ?? '/';
      clearFlowCookies(c);

      const code = c.req.query('code');
      if (!code || !state || !verifier || c.req.query('state') !== state) {
        // Refus chez Google, lien rejoué ou cookies perdus.
        return toError(c, 'OAuthCallbackError');
      }

      let exchanged: Awaited<ReturnType<GoogleOAuth['exchange']>>;
      try {
        exchanged = await google.exchange(
          `${requestOrigin(c, origin)}/api/auth/callback/google`,
          code,
          verifier,
        );
      } catch (error) {
        console.error('Google sign-in failed:', error);
        return toError(c, 'OAuthCallbackError');
      }

      const result = await signInWithGoogle(
        exchanged.profile,
        exchanged.tokens,
      );
      if ('error' in result) return toError(c, result.error);
      await startSession(c, result.userId);
      return c.redirect(callback, 302);
    })

    .post('/auth/signout', async (c) => {
      await endSession(c);
      return c.json({ url: '/' });
    })

    .get('/auth/session', async (c) => {
      c.header('Cache-Control', 'private, no-cache, no-store');
      c.header('Expires', '0');
      c.header('Pragma', 'no-cache');
      return c.json(await getSession(c));
    })

    /**
     * Connexion de test (aperçu uniquement) : crée une session pour un compte
     * de test, puis pose le cookie de session comme une connexion Google.
     */
    .get('/test-login', async (c) => {
      if (!isTestLoginEnabled()) {
        return c.json({ error: 'Introuvable.' }, 404);
      }
      const account = TEST_ACCOUNTS.find((a) => a.key === c.req.query('as'));
      if (!account) {
        return c.json({ error: 'Compte inconnu.' }, 400);
      }
      // Comptes et personnages de test créés à la première connexion.
      await ensureTestData(prisma);
      await startSession(c, account.id);
      // 307, comme NextResponse.redirect.
      return c.redirect('/', 307);
    });
