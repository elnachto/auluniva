'use client';

import { useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { changePassword, PasswordError } from '../lib/password-client';
import { PageHeading, VolumeObject } from './apertura';
import { NewPasswordFields } from './password-fields';
import { useSession } from './session-provider';

export function AccountPassword() {
  const { t } = useLocale();
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  if (!session) return <p role="status">{t('account.loading')}</p>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get('newPassword') ?? '');
    const confirmation = String(data.get('confirmation') ?? '');
    setDone(false);
    if (newPassword !== confirmation) {
      setError('error.confirmPassword');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await changePassword({
        currentPassword: String(data.get('currentPassword') ?? ''),
        newPassword,
        confirmation,
      });
      form.reset();
      setDone(true);
    } catch (cause) {
      setError(cause instanceof PasswordError ? cause.key : 'error.operation');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-page account-page">
      <PageHeading
        size="compact"
        primary={t('admin.password.headingPrimary')}
        secondary={t('admin.password.headingSecondary')}
        lead={t('admin.password.lead')}
        aside={<VolumeObject kind="assignment" size="md" />}
      />
      <section
        className="responsibility-panel account-password"
        aria-labelledby="account-password-title"
        aria-busy={busy}
      >
        <h2 id="account-password-title">{t('admin.password.formTitle')}</h2>
        <p>{session.user.email}</p>
        <form className="institution-form" onSubmit={submit}>
          <input type="text" autoComplete="username" value={session.user.email} readOnly hidden />
          <div className="institution-field">
            <label htmlFor="account-current-password">{t('admin.password.current')}</label>
            <input
              id="account-current-password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              disabled={busy}
            />
          </div>
          <NewPasswordFields disabled={busy} />
          <button className="check-button" type="submit" disabled={busy}>
            {t(busy ? 'account.wait' : 'admin.password.submit')}
          </button>
        </form>
        {done && (
          <p className="institution-feedback" role="status">
            {t('admin.password.done')}
          </p>
        )}
        {error && (
          <p className="status-message" data-state="unavailable" role="alert">
            {t(error)}
          </p>
        )}
      </section>
    </div>
  );
}
