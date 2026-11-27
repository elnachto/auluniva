export interface SessionSnapshot<T> {
  session: T | null;
  loading: boolean;
  error: unknown;
}

export function createSessionStore<T>(load: () => Promise<T | null>, now = Date.now) {
  const initial: SessionSnapshot<T> = { session: null, loading: true, error: null };
  let snapshot = initial;
  let pending: Promise<T | null> | null = null;
  let lastAttempt = -Infinity;
  let generation = 0;
  const listeners = new Set<() => void>();
  const publish = (value: SessionSnapshot<T>) => {
    snapshot = value;
    for (const listener of listeners) listener();
  };
  const refresh = (force = false): Promise<T | null> => {
    if (pending) return pending;
    if (!force && now() - lastAttempt < 60_000) return Promise.resolve(snapshot.session);
    lastAttempt = now();
    const revision = generation;
    const operation = Promise.resolve()
      .then(load)
      .then(
        (session) => {
          if (revision === generation) {
            const stable =
              JSON.stringify(session) === JSON.stringify(snapshot.session)
                ? snapshot.session
                : session;
            publish({ session: stable, loading: false, error: null });
          }
          return revision === generation ? session : snapshot.session;
        },
        (error: unknown) => {
          if (revision === generation) publish({ ...snapshot, loading: false, error });
          throw error;
        },
      )
      .finally(() => {
        if (pending === operation) pending = null;
      });
    pending = operation;
    return operation;
  };
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read: () =>
      snapshot.loading
        ? refresh()
        : snapshot.error && !snapshot.session
          ? Promise.reject(snapshot.error)
          : Promise.resolve(snapshot.session),
    refresh,
    clear() {
      generation++;
      pending = null;
      publish({ session: null, loading: false, error: null });
    },
    reset() {
      generation++;
      pending = null;
      lastAttempt = -Infinity;
      publish(initial);
    },
  };
}
