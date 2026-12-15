import {
  createContext,
  useContext,
  useMemo,
  type PropsWithChildren,
} from 'react';

import type { Role } from '@/generated/prisma/browser';

/**
 * Client de connexion, avec l'API de `next-auth/react` utilisée par les
 * composants (`useSession`, `signIn`, `signOut`, `SessionProvider`). Le
 * serveur (server/feature/auth) fournit la session avec la page.
 */
export interface Session {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    role: Role;
  };
  /** Date ISO. */
  expires: string;
}

type SessionValue =
  | { data: Session; status: 'authenticated' }
  | { data: null; status: 'unauthenticated' };

const SessionContext = createContext<SessionValue>({
  data: null,
  status: 'unauthenticated',
});

export const SessionProvider = ({
  session,
  children,
}: PropsWithChildren<{ session: Session | null }>) => {
  const value = useMemo<SessionValue>(
    () =>
      session
        ? { data: session, status: 'authenticated' }
        : { data: null, status: 'unauthenticated' },
    [session],
  );
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
};

export const useSession = () => useContext(SessionContext);

/**
 * Connexion Google : le serveur part chez Google puis revient sur
 * `callbackUrl` (la page courante par défaut, comme next-auth).
 */
export const signIn = (
  _provider: 'google',
  { callbackUrl }: { callbackUrl?: string } = {},
) => {
  const target = callbackUrl ?? window.location.href;
  window.location.href = `/api/auth/signin/google?callbackUrl=${encodeURIComponent(target)}`;
};

/** Déconnexion, puis la page courante rechargée (comme next-auth). */
export const signOut = async () => {
  await fetch('/api/auth/signout', { method: 'POST' });
  window.location.reload();
};
