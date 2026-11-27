export interface SavedDraft {
  version: number;
  body: string;
}

export interface DraftAutosaveState {
  saving: boolean;
  dirty: boolean;
  blocked: boolean;
  error: unknown;
}

interface Options<T extends SavedDraft> {
  initial: T | null;
  assignmentVersion: number;
  save: (version: number, assignmentVersion: number, body: string) => Promise<T>;
  onSaved: (draft: T) => void;
  onState: (state: DraftAutosaveState) => void;
  delay?: number;
}

export function createDraftAutosave<T extends SavedDraft>(options: Options<T>) {
  let body = options.initial?.body ?? '';
  let savedBody = body;
  let version = options.initial?.version ?? 0;
  let pending: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let blocked = false;
  let paused = false;
  let disposed = false;
  let error: unknown = null;
  const notify = () => {
    if (!disposed)
      options.onState({ saving: !!pending, dirty: body !== savedBody, blocked, error });
  };
  const cancelTimer = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const schedule = () => {
    cancelTimer();
    if (!disposed && !blocked && !paused && body !== savedBody && !pending) {
      timer = setTimeout(() => {
        void flush().catch(() => {});
      }, options.delay ?? 1000);
    }
  };
  const flush = (force = false): Promise<void> => {
    cancelTimer();
    if (disposed) return Promise.reject(new Error('Draft disposed'));
    if (blocked) return Promise.reject(error);
    if (pending) return pending.then(() => flush(force));
    if (body === savedBody && !force) return Promise.resolve();
    const writing = body;
    const operation = Promise.resolve()
      .then(() => options.save(version, options.assignmentVersion, writing))
      .then((draft) => {
        if (disposed) return;
        version = draft.version;
        savedBody = draft.body;
        options.onSaved(draft);
      })
      .catch((cause) => {
        if (!disposed) {
          blocked = true;
          error = cause;
        }
        throw cause;
      })
      .finally(() => {
        if (pending === operation) pending = null;
        notify();
        schedule();
      });
    pending = operation;
    notify();
    return operation.then(() => {
      if (!disposed && !paused && !blocked && body !== savedBody) return flush();
    });
  };
  return {
    edit(value: string) {
      if (disposed) return;
      body = value;
      notify();
      schedule();
    },
    flush,
    pause(value: boolean) {
      paused = value;
      if (value) cancelTimer();
      else schedule();
    },
    dispose() {
      disposed = true;
      cancelTimer();
    },
  };
}
