'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const MotionContext = createContext(true);
export const useSiteMotion = () => useContext(MotionContext);

export function MotionFrame({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      setReduced(preference.matches);
      if (preference.matches) setEnabled(false);
    };
    const updateVisibility = () => setVisible(document.visibilityState === 'visible');
    updatePreference();
    updateVisibility();
    setEnabled(!preference.matches);
    preference.addEventListener('change', updatePreference);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      preference.removeEventListener('change', updatePreference);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const moving = enabled && !reduced;
  return (
    <MotionContext value={moving}>
      <div className="motion-frame" data-motion={moving ? 'on' : 'off'} data-visible={visible}>
        <div className="motion-toolbar">
          <button type="button" disabled={reduced} onClick={() => setEnabled((value) => !value)}>
            <span aria-hidden="true">{moving ? 'Ⅱ' : '▷'}</span>
            {reduced
              ? 'Movimiento reducido'
              : moving
                ? 'Desactivar movimiento'
                : 'Activar movimiento'}
          </button>
        </div>
        {children}
      </div>
    </MotionContext>
  );
}
