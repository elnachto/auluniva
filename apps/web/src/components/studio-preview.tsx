'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { themeTokens, type AppearanceSettings } from '@auluniva/appearance';
import {
  validStudioSettings,
  studioSettingsOf,
  type StudioSettings,
} from '@auluniva/appearance/studio-document';
import type { Locale } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { AccessWelcome } from './access-welcome';
import { LoginCard } from './login-card';
import { BrandLink } from './brand-link';
import { AccessLayout } from './access-layout';

export type StudioFamily =
  | 'color'
  | 'type'
  | 'surfaces'
  | 'welcome'
  | 'login'
  | 'composition'
  | 'access-style';
export const isStudioFamily = (value: unknown): value is StudioFamily =>
  ['color', 'type', 'surfaces', 'welcome', 'login', 'composition', 'access-style'].includes(
    value as string,
  );

/** Trusted application view; accepts only validated visual settings, never credentials or code. */
export function StudioCanvas({ initial }: { initial: AppearanceSettings }) {
  const { t } = useLocale();
  const [settings, setSettings] = useState(() => studioSettingsOf(initial));
  const [moving, setMoving] = useState(false);
  const [selected, setSelected] = useState<StudioFamily>('color');
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.origin !== window.location.origin ||
        event.source !== window.parent ||
        !event.data ||
        event.data.type !== 'auluniva:studio-theme' ||
        !validStudioSettings(event.data.settings) ||
        !isStudioFamily(event.data.selected) ||
        typeof event.data.moving !== 'boolean'
      )
        return;
      setSettings(studioSettingsOf(event.data.settings));
      setMoving(event.data.moving);
      setSelected(event.data.selected);
    }
    window.addEventListener('message', receive);
    window.parent.postMessage({ type: 'auluniva:studio-ready' }, window.location.origin);
    return () => window.removeEventListener('message', receive);
  }, []);
  const select = (family: StudioFamily) =>
    window.parent.postMessage({ type: 'auluniva:studio-select', family }, window.location.origin);
  return (
    <div className="institutional-theme" style={themeTokens(settings) as CSSProperties}>
      <div
        className="institutional-shell institutional-shell--access studio-canvas"
        data-motion={moving ? 'on' : 'off'}
        data-visible="true"
      >
        <div className="workspace-body">
          <header className="workspace-header">
            <div inert>
              <BrandLink href="/acceso" label={t('nav.brand')} />
            </div>
            <div className="studio-canvas-actions">
              <button
                type="button"
                className="institution-refresh"
                aria-pressed={selected === 'composition'}
                onClick={() => select('composition')}
              >
                {t('studio.composition')}
              </button>
              <button
                type="button"
                className="institution-refresh"
                aria-pressed={selected === 'color'}
                onClick={() => select('color')}
              >
                {t('studio.editColor')}
              </button>
            </div>
          </header>
          <main id="main-content" className="workspace-main" tabIndex={-1}>
            <AccessLayout
              page={settings.accessPage}
              welcome={
                <div
                  className="studio-selection-region"
                  data-selected={selected === 'welcome'}
                  onClick={() => select('welcome')}
                >
                  <button
                    className="studio-select"
                    type="button"
                    aria-pressed={selected === 'welcome'}
                    onClick={() => select('welcome')}
                  >
                    {t('studio.editWelcome')}
                  </button>
                  <AccessWelcome page={settings.accessPage} />
                </div>
              }
              login={
                <div
                  className="studio-selection-region"
                  data-selected={selected === 'login'}
                  onClick={() => select('login')}
                >
                  <button
                    className="studio-select"
                    type="button"
                    aria-pressed={selected === 'login'}
                    onClick={() => select('login')}
                  >
                    {t('studio.editLogin')}
                  </button>
                  <div inert>
                    <LoginCard page={settings.accessPage} />
                  </div>
                </div>
              }
            />
          </main>
          <footer className="workspace-footer">
            <span>{t('shell.free')}</span>
            <span>{t('studio.readOnly')}</span>
          </footer>
        </div>
      </div>
    </div>
  );
}

export function StudioPreview({
  settings,
  selected,
  onSelect,
  moving,
  language,
}: {
  settings: StudioSettings;
  selected: StudioFamily;
  onSelect: (value: StudioFamily) => void;
  moving: boolean;
  language: Locale;
}) {
  const { t } = useLocale();
  const frame = useRef<HTMLIFrameElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const frameWidth = device === 'mobile' ? 390 : 1100;
  const scale = Math.min(1, width / frameWidth);
  const send = () =>
    frame.current?.contentWindow?.postMessage(
      { type: 'auluniva:studio-theme', settings, selected, moving },
      window.location.origin,
    );
  useEffect(() => {
    setReady(false);
    setFailed(false);
    const timer = window.setTimeout(() => setFailed(true), 10000);
    return () => window.clearTimeout(timer);
  }, [language, retry]);
  useEffect(() => {
    if (ready) setFailed(false);
  }, [ready]);
  useEffect(() => {
    const observer = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== frame.current?.contentWindow ||
        !event.data
      )
        return;
      if (event.data.type === 'auluniva:studio-ready') {
        setReady(true);
        send();
      }
      if (event.data.type === 'auluniva:studio-select' && isStudioFamily(event.data.family))
        onSelect(event.data.family);
    };
    window.addEventListener('message', receive);
    if (ready) send();
    return () => window.removeEventListener('message', receive);
  }, [settings, selected, moving, ready, onSelect]);
  return (
    <section className="studio-preview" aria-labelledby="studio-preview-title">
      <div className="studio-preview-heading">
        <div>
          <h2 id="studio-preview-title">{t('studio.preview')}</h2>
          <p>{t('studio.previewHelp')}</p>
        </div>
        <div className="studio-device-controls" role="group" aria-label={t('studio.device')}>
          <button
            className="institution-refresh"
            type="button"
            aria-pressed={device === 'desktop'}
            onClick={() => setDevice('desktop')}
          >
            {t('studio.desktop')}
          </button>
          <button
            className="institution-refresh"
            type="button"
            aria-pressed={device === 'mobile'}
            onClick={() => setDevice('mobile')}
          >
            {t('studio.mobile')}
          </button>
        </div>
      </div>
      <div className="studio-viewport" ref={viewport} style={{ height: 860 * scale }}>
        <iframe
          ref={frame}
          key={language + retry}
          src={'/vista-previa/apariencia?language=' + language}
          title={t('studio.frameTitle')}
          onLoad={send}
          style={{
            width: frameWidth,
            height: 860,
            left: Math.max(0, (width - frameWidth * scale) / 2),
            transform: `scale(${scale})`,
          }}
        />
      </div>
      {failed && !ready && (
        <div>
          <p role="alert">{t('studio.previewError')}</p>
          <button
            className="institution-refresh"
            type="button"
            onClick={() => setRetry((value) => value + 1)}
          >
            {t('studio.previewRetry')}
          </button>
        </div>
      )}
      <p className="field-help">{t('studio.previewScope')}</p>
    </section>
  );
}
