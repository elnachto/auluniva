'use client';

import { useEffect, useId, useState } from 'react';
import { useSiteMotion } from './motion-frame';

export function CustomizationAccent() {
  const siteMotion = useSiteMotion();
  const filterId = `soft-ink-${useId().replace(/:/g, '')}`;
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) setPlaying(false);
    };
    const updateVisibility = () => setVisible(document.visibilityState === 'visible');
    updatePreference();
    updateVisibility();
    setPlaying(!preference.matches);
    preference.addEventListener('change', updatePreference);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      preference.removeEventListener('change', updatePreference);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  return (
    <div
      className="customization-accent"
      data-paused={!playing || !visible || reducedMotion || !siteMotion}
    >
      <p className="sr-only">Tu forma de aprender. Auluniva se adaptará a tu identidad.</p>
      <div className="accent-stage" aria-hidden="true">
        <svg className="accent-filter" width="0" height="0" focusable="false">
          <defs>
            <filter
              id={filterId}
              x="-30%"
              y="-40%"
              width="160%"
              height="180%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur in="SourceGraphic" stdDeviation="9" />
              <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
            </filter>
          </defs>
        </svg>
        <div className="accent-glow accent-glow-one" />
        <div className="accent-glow accent-glow-two" />
        <div className="accent-ink" style={{ filter: `url(#${filterId})` }}>
          <div className="accent-surface" />
          <div className="accent-drop accent-drop-one" />
          <div className="accent-drop accent-drop-two" />
        </div>
        <div className="accent-glass" />
        <div className="accent-paper" />
        <div className="accent-relief" />
        <div className="accent-expressive" />
        <div className="accent-words">
          <span className="accent-type accent-type-square">
            Tu forma
            <br />
            de aprender.
          </span>
          <span className="accent-type accent-type-soft">
            Tu forma
            <br />
            de aprender.
          </span>
          <span className="accent-type accent-type-glass">
            Tu forma
            <br />
            de aprender.
          </span>
          <span className="accent-type accent-type-paper">
            Tu forma
            <br />
            de aprender.
          </span>
          <span className="accent-type accent-type-relief">
            Tu forma
            <br />
            de aprender.
          </span>
          <span className="accent-type accent-type-expressive">
            Tu forma
            <br />
            de aprender.
          </span>
        </div>
      </div>
      <button
        type="button"
        className="accent-motion-button"
        disabled={reducedMotion || !siteMotion}
        aria-label={
          reducedMotion || !siteMotion
            ? 'Animación desactivada por tu preferencia de movimiento'
            : playing
              ? 'Pausar animación'
              : 'Reanudar animación'
        }
        onClick={() => setPlaying((current) => !current)}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          {playing ? (
            <path
              d="M4 3v10M12 3v10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path d="m5 3 8 5-8 5Z" fill="currentColor" />
          )}
        </svg>
        {reducedMotion || !siteMotion ? 'Sin animación' : playing ? 'Pausar' : 'Reanudar'}
      </button>
    </div>
  );
}
