'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { PasswordError, resetPassword } from '../lib/password-client';
import { PillButton, VolumeObject } from './apertura';
import { NewPasswordFields } from './password-fields';

export function ResetPassword() {
  const { t } = useLocale();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(() => {
    const read = () => {
      const value = window.location.hash.slice(1);
      if (/^[A-Za-z0-9_-]{43}$/.test(value)) {
        setToken(value);
        setDone(false);
        setError(null);
      }
      if (window.location.hash)
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get('newPassword') ?? '');
    const confirmation = String(data.get('confirmation') ?? '');
    if (password !== confirmation) {
      setError('error.confirmPassword');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await resetPassword({ token, password, confirmation });
      form.reset();
      setToken('');
      setDone(true);
    } catch (cause) {
      const key = cause instanceof PasswordError ? cause.key : 'error.operation';
      setError(key);
      if (key === 'admin.reset.unavailable') setToken('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="auth-panel ap3-activation-panel"
      aria-labelledby="reset-title"
      aria-busy={busy}
    >
      <div className="ap3-activation-head">
        <h1 id="reset-title" className="ap3-activation-title">
          {t('admin.reset.headingPrimary')}{' '}
          <em className="ap3-page-heading-secondary">{t('admin.reset.headingSecondary')}</em>
        </h1>
        <VolumeObject kind={done ? 'grade' : 'assignment'} size="md" float />
      </div>
      {done ? (
        <div className="ap3-activation-done">
          <p className="institution-feedback" role="status">
            {t('admin.reset.done')}
          </p>
          <div className="ap3-activation-done-action">
            <PillButton href="/acceso" arrow="up-right">
              {t('account.enter')}
            </PillButton>
          </div>
        </div>
      ) : token ? (
        <>
          <p>{t('admin.reset.intro')}</p>
          <form className="institution-form" onSubmit={submit}>
            <NewPasswordFields disabled={busy} />
            <button className="check-button" type="submit" disabled={busy}>
              {t(busy ? 'account.wait' : 'admin.reset.submit')}
            </button>
          </form>
        </>
      ) : (
        !error && <p>{t('admin.reset.missing')}</p>
      )}
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
    </section>
  );
}
