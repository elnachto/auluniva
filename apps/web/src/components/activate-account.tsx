'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { activateAccount } from '../lib/responsibilities-client';
import { activateStudent } from '../lib/student-client';
import { activateTeacher } from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';
import { PillButton, VolumeObject } from './apertura';

export function ActivateAccount({
  teaching = false,
  student = false,
}: {
  teaching?: boolean;
  student?: boolean;
}) {
  const { t } = useLocale();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(() => {
    const value = window.location.hash.slice(1);
    if (/^[A-Za-z0-9_-]{43}$/.test(value)) setToken(value);
    if (window.location.hash)
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get('password') ?? '');
    if (password !== data.get('confirmation')) {
      setError('error.confirmPassword');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await (student
        ? activateStudent(token, password)
        : teaching
          ? activateTeacher(token, password)
          : activateAccount(token, password));
      form.reset();
      setToken('');
      setDone(true);
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="auth-panel ap3-activation-panel"
      aria-labelledby="activation-title"
      aria-busy={busy}
    >
      <div className="ap3-activation-head">
        <h1 id="activation-title" className="ap3-activation-title">
          {t('activation.title').split(' ')[0]}
          <em className="ap3-page-heading-secondary">
            {t('activation.title').split(' ').slice(1).join(' ')}
          </em>
        </h1>
        <VolumeObject kind={done ? 'grade' : 'assignment'} size="md" float />
      </div>
      {done ? (
        <div className="ap3-activation-done">
          <p className="institution-feedback" role="status">
            {t('activation.done')}
          </p>
          <div className="ap3-activation-done-action">
            <PillButton href="/acceso" arrow="up-right">
              {t('account.enter')}
            </PillButton>
          </div>
        </div>
      ) : token ? (
        <>
          <p>{t('activation.intro')}</p>
          <form className="institution-form" onSubmit={submit}>
            <div className="institution-field">
              <label htmlFor="activation-password">{t('account.password')}</label>
              <input
                id="activation-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={15}
                maxLength={128}
                disabled={busy}
                aria-describedby="activation-help"
              />
              <p id="activation-help">{t('account.passwordHelp')}</p>
            </div>
            <div className="institution-field">
              <label htmlFor="activation-confirm">{t('account.confirmPassword')}</label>
              <input
                id="activation-confirm"
                name="confirmation"
                type="password"
                autoComplete="new-password"
                required
                minLength={15}
                maxLength={128}
                disabled={busy}
              />
            </div>
            <button className="check-button" type="submit" disabled={busy}>
              {t(busy ? 'account.wait' : 'activation.submit')}
            </button>
          </form>
        </>
      ) : (
        <p>{t('activation.missing')}</p>
      )}
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
    </section>
  );
}
