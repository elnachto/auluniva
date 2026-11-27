'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';

const preferenceKey = 'auluniva.workspace.motion';
const preferenceEvent = 'auluniva:workspace-motion';

/** Preferencia visual del navegador; no contiene datos de cuenta ni autoridad. */
export function useWorkspaceMotion() {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateSystem = () => setReduced(media.matches);
    const updateVisibility = () => setVisible(document.visibilityState === 'visible');
    const updateSaved = () => {
      try {
        setEnabled(window.localStorage.getItem(preferenceKey) !== 'off');
      } catch {
        setEnabled(true);
      }
    };
    const syncStorage = (event: StorageEvent) => {
      if (event.key === preferenceKey || event.key === null) updateSaved();
    };
    updateSystem();
    updateVisibility();
    updateSaved();
    setReady(true);
    media.addEventListener('change', updateSystem);
    document.addEventListener('visibilitychange', updateVisibility);
    window.addEventListener('storage', syncStorage);
    const syncPreference = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === 'boolean')
        setEnabled(event.detail);
    };
    window.addEventListener(preferenceEvent, syncPreference);
    return () => {
      media.removeEventListener('change', updateSystem);
      document.removeEventListener('visibilitychange', updateVisibility);
      window.removeEventListener('storage', syncStorage);
      window.removeEventListener(preferenceEvent, syncPreference);
    };
  }, []);

  function toggle() {
    if (!ready || reduced) return;
    const next = !enabled;
    setEnabled(next);
    try {
      window.localStorage.setItem(preferenceKey, next ? 'on' : 'off');
    } catch {
      /* Sin almacenamiento, la elección funciona durante esta visita. */
    }
    window.dispatchEvent(new CustomEvent(preferenceEvent, { detail: next }));
  }

  return { moving: ready && enabled && !reduced, reduced, ready, visible, toggle };
}

export function WorkspaceMotionControl({
  motion,
}: {
  motion: ReturnType<typeof useWorkspaceMotion>;
}) {
  const { t } = useLocale();
  return (
    <button
      className="workspace-motion-control"
      type="button"
      aria-label={t('shell.motionControl')}
      aria-pressed={motion.moving}
      title={t('shell.motionHelp')}
      disabled={!motion.ready || motion.reduced}
      onClick={motion.toggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {motion.moving ? (
          <>
            <path d="M9 6v12M15 6v12" />
          </>
        ) : (
          <path d="m9 6 9 6-9 6Z" />
        )}
      </svg>
      <span>
        {t(
          motion.reduced
            ? 'shell.motionReduced'
            : motion.moving
              ? 'shell.motionOn'
              : 'shell.motionOff',
        )}
      </span>
    </button>
  );
}
