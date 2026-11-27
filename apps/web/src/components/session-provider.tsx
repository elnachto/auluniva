'use client';

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { accountSessionStore } from '../lib/identity-client';
import { sessionExpiredEvent } from '../lib/session-navigation';

const SessionContext = createContext<ReturnType<typeof accountSessionStore.getSnapshot> | null>(
  null,
);

export function SessionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const snapshot = useSyncExternalStore(
    accountSessionStore.subscribe,
    accountSessionStore.getSnapshot,
    accountSessionStore.getServerSnapshot,
  );
  const privatePage =
    pathname === '/cuenta' ||
    pathname.startsWith('/aula') ||
    pathname.startsWith('/administracion');

  useEffect(() => {
    if (!privatePage) return;
    void accountSessionStore.read().catch(() => {});
    const refresh = () => {
      if (document.visibilityState === 'visible')
        void accountSessionStore.refresh().catch(() => {});
    };
    const expire = () => accountSessionStore.clear();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener(sessionExpiredEvent, expire);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener(sessionExpiredEvent, expire);
    };
  }, [privatePage]);

  useEffect(() => {
    if (privatePage && !snapshot.loading && !snapshot.session && !snapshot.error) {
      window.dispatchEvent(new Event(sessionExpiredEvent));
    }
  }, [privatePage, snapshot.loading, snapshot.session, snapshot.error]);

  useEffect(() => {
    if (!snapshot.session) return;
    const timer = window.setTimeout(
      () => {
        accountSessionStore.clear();
        window.dispatchEvent(new Event(sessionExpiredEvent));
      },
      Math.max(0, Date.parse(snapshot.session.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [snapshot.session]);

  return <SessionContext.Provider value={snapshot}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const snapshot = useContext(SessionContext);
  if (!snapshot) throw new Error('SessionProvider required');
  return { ...snapshot, refreshSession: () => accountSessionStore.refresh(true) };
}
