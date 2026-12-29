import { isAuthRetryableFetchError, type User } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { fetchCatalog, fetchProfile, type Catalog, type Profile } from './profile';
import { queryClient } from './query';
import { supabase } from './supabase';

type SignedIn = { userId: string; email: string; catalog: Catalog };

type Session =
  | { status: 'loading' | 'signedOut' | 'failed' }
  | (SignedIn & { status: 'needsProfile' })
  | (SignedIn & { status: 'ready'; profile: Profile });

type SessionValue = {
  session: Session;
  retry: () => void;
  /** Muestra el perfil recién guardado sin volver a pedirlo. */
  setProfile: (profile: Profile) => void;
};

const TIMEOUT_MS = 15_000;

const SessionContext = createContext<SessionValue>({
  session: { status: 'signedOut' },
  retry: () => {},
  setProfile: () => {},
});

export const useSession = () => use(SessionContext);

/** Para lo que se muestra dentro de una pantalla que ya comprobó que la cuenta está completa. */
export function useAccount() {
  const { session } = useSession();
  if (session.status !== 'ready') throw new Error('La cuenta todavía no está lista');
  return session;
}

function withTimeout<T>(work: Promise<T>) {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('El servidor no respondió a tiempo')), TIMEOUT_MS);
  });
  return Promise.race([work, timeout]);
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session>({ status: supabase ? 'loading' : 'signedOut' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;
    let userId: string | null | undefined; // undefined: todavía no se sabe.

    const load = async (user: User | null) => {
      const nextUserId = user?.id ?? null;
      // Supabase repite el aviso con la misma persona, por ejemplo al volver a la pestaña.
      if (!active || nextUserId === userId) return;
      userId = nextUserId;
      queryClient.clear();
      if (!user) return setSession({ status: 'signedOut' });
      setSession({ status: 'loading' });
      let next: Session;
      try {
        const [catalog, profile] = await withTimeout(Promise.all([fetchCatalog(client), fetchProfile(client, user.id)]));
        const signedIn = { userId: user.id, email: user.email ?? '', catalog };
        next = profile ? { ...signedIn, status: 'ready', profile } : { ...signedIn, status: 'needsProfile' };
      } catch (error) {
        console.warn('No se pudo cargar la cuenta:', error);
        next = { status: 'failed' };
      }
      if (active && userId === user.id) setSession(next);
    };

    client.auth.getSession().then(({ data, error }) => {
      // Hay una sesión guardada, pero sin conexión no se pudo renovar.
      if (active && error && isAuthRetryableFetchError(error)) setSession({ status: 'failed' });
      else load(data.session?.user ?? null);
    });
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (event !== 'INITIAL_SESSION') load(next?.user ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [attempt]);

  return (
    <SessionContext
      value={{
        session,
        retry: () => {
          setSession({ status: 'loading' });
          setAttempt((previous) => previous + 1);
        },
        setProfile: (profile) => {
          if ('catalog' in session) setSession({ ...session, status: 'ready', profile });
          queryClient.invalidateQueries(); // Con otro perfil, los trabajos compatibles son otros.
        },
      }}
    >
      {children}
    </SessionContext>
  );
}
