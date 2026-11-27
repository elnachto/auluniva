'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { formatDateTime } from '../lib/format-date';

const linkPaths = {
  teacher: 'activar-docente',
  student: 'activar-estudiante',
  reset: 'restablecer-acceso',
};

export function invitationUrl(kind: keyof typeof linkPaths, token: string) {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/${linkPaths[kind]}#${token}`;
}

export function InvitationLink({
  kind,
  token,
  expiresAt,
  label,
}: {
  kind: keyof typeof linkPaths;
  token: string;
  expiresAt?: string;
  label?: string;
}) {
  const { t, locale } = useLocale();
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const url = invitationUrl(kind, token);
  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), 2500);
    return () => clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      field.current?.select();
      setState('manual');
    }
  }
  return (
    <div className="invitation-link">
      <label htmlFor={id}>{label ?? t('responsibility.link')}</label>
      <div className="invitation-link-row">
        <input ref={field} id={id} readOnly value={url} onFocus={(e) => e.target.select()} />
        <button
          type="button"
          className="invitation-copy"
          onClick={copy}
          aria-label={t('admin.copyLinkLabel', { label: label ?? t('responsibility.link') })}
        >
          {t(state === 'copied' ? 'admin.copied' : 'admin.copyLink')}
        </button>
      </div>
      <p className="invitation-link-note" role="status">
        {state === 'manual'
          ? t('admin.copyManual')
          : expiresAt
            ? t('admin.linkExpires', { date: formatDateTime(expiresAt, locale) })
            : ''}
      </p>
    </div>
  );
}
