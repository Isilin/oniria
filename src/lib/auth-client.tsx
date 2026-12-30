import {
  createContext,
  useContext,
  useMemo,
  useState,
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

type SessionValue = (
  | { data: Session; status: 'authenticated' }
  | { data: null; status: 'unauthenticated' }
) & {
  /** Pseudo changé : la session de la page le montre sans rechargement. */
  setName: (name: string | null) => void;
};

const SessionContext = createContext<SessionValue>({
  data: null,
  status: 'unauthenticated',
  setName: () => {},
});

export const SessionProvider = ({
  session: initial,
  children,
}: PropsWithChildren<{ session: Session | null }>) => {
  const [session, setSession] = useState(initial);
  const value = useMemo<SessionValue>(
    () => ({
      ...(session
        ? { data: session, status: 'authenticated' }
        : { data: null, status: 'unauthenticated' }),
      setName: (name) =>
        setSession((s) => s && { ...s, user: { ...s.user, name } }),
    }),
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
