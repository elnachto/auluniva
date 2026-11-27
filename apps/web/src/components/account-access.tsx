'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  createAdministrator,
  readSetupStatus,
  signIn,
  signOut,
  type AccountSession,
  type SetupStatus,
} from '../lib/identity-client';
import { useSession } from './session-provider';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
import { AdministratorHome } from './administrator-home';
import { destinationForRole } from '../lib/session-navigation';
import { LoginCard } from './login-card';
import { useAccessCopy } from './access-copy';

type Mode = 'setup' | 'login' | 'panel';

export function AccountAccess({ mode, returnTo }: { mode: Mode; returnTo?: string }) {
  const router = useRouter();
  const {
    session: currentSession,
    loading: sessionLoading,
    error: sessionError,
    refreshSession,
  } = useSession();
  const { t } = useLocale();
  const loginCopy = useAccessCopy('login');
  const Heading = mode === 'login' ? loginCopy.Heading : 'h2';
  const [setup, setSetup] = useState<SetupStatus | null>(null);
  const [session, setSession] = useState<AccountSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<MessageKey | null>(null);
  const [message, setMessage] = useState<MessageKey | null>(null);

  function retry() {
    if (mode === 'panel') void refreshSession().catch(() => {});
    else setAttempt((value) => value + 1);
  }

  useEffect(() => {
    if (mode === 'panel') {
      setSession(currentSession);
      setLoading(sessionLoading);
      setError(!currentSession && sessionError ? errorKey(sessionError) : null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const current = await readSetupStatus(controller.signal);
        if (!controller.signal.aborted) setSetup(current);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setSession(null);
          setError(errorKey(cause));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [attempt, mode, currentSession, sessionLoading, sessionError]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') ?? '');
    if (mode === 'setup' && password !== fields.get('confirmation')) {
      setError('error.confirmPassword');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const email = String(fields.get('email') ?? '')
        .trim()
        .toLowerCase();
      if (mode === 'setup') {
        await createAdministrator(
          String(fields.get('name') ?? '').trim(),
          email,
          password,
          String(fields.get('setupToken') ?? '').trim(),
        );
        form.reset();
        setSetup((current) => (current ? { ...current, administratorConfigured: true } : current));
        setMessage('account.created');
      } else {
        await signIn(email, password);
        form.reset();
        const current = await refreshSession();
        if (!current) throw new Error('No session');
        router.replace(destinationForRole(returnTo, current.role));
      }
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    setBusy(true);
    setError(null);
    try {
      await signOut();
      setSession(null);
      router.replace('/acceso');
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }

  const canCreate =
    setup?.institutionConfigured && !setup.administratorConfigured && setup.setupEnabled;
  if (mode === 'login' && !loading && setup?.administratorConfigured)
    return (
      <LoginCard busy={busy} onSubmit={submit}>
        {error && (
          <>
            <p className="status-message" data-state="unavailable" role="alert">
              {t(error)}
            </p>
            <button className="institution-refresh" type="button" disabled={busy} onClick={retry}>
              {t('account.refresh')}
            </button>
          </>
        )}
      </LoginCard>
    );
  if (mode === 'panel' && !loading && !error && session)
    return (
      <AdministratorHome
        session={session}
        busy={busy}
        onRefresh={retry}
        onLogout={() => {
          void leave();
        }}
      />
    );
  return (
    <section
      className={`auth-panel${mode === 'setup' ? ' institution-panel' : ''}`}
      aria-labelledby={`account-${mode}`}
      aria-busy={loading || busy}
    >
      <div className="panel-heading">
        <div>
          <Heading
            id={`account-${mode}`}
            className={mode === 'login' ? 'access-custom-heading' : undefined}
            data-title-size={mode === 'login' ? loginCopy.size : undefined}
            style={mode === 'login' ? loginCopy.style : undefined}
          >
            {mode === 'login'
              ? loginCopy.title
              : t(mode === 'setup' ? 'account.setupTitle' : 'account.panelTitle')}
          </Heading>
          {mode !== 'panel' &&
            (mode !== 'login' || loginCopy.page.composition!.loginDescription) && (
              <p className="access-custom-copy">
                {mode === 'login' ? loginCopy.description : t('account.setupIntro')}
              </p>
            )}
        </div>
        {mode !== 'login' && (
          <button
            className="institution-refresh"
            type="button"
            disabled={loading || busy}
            onClick={retry}
          >
            {t('account.refresh')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {!loading && !error && mode === 'setup' && setup && !setup.institutionConfigured && (
        <p>{t('account.setupFirst')}</p>
      )}
      {!loading && !error && mode === 'setup' && setup?.administratorConfigured && (
        <p>
          {t('account.alreadyCreated')} <Link href="/acceso">{t('account.loginLink')}</Link>.
        </p>
      )}
      {!loading &&
        !error &&
        mode === 'setup' &&
        setup?.institutionConfigured &&
        !setup.administratorConfigured &&
        !setup.setupEnabled && <p>{t('account.setupDisabled')}</p>}
      {!loading && !error && mode === 'login' && setup && !setup.administratorConfigured && (
        <p>
          {t('account.pending')} <Link href="/instalacion">{t('account.completeSetup')}</Link>.
        </p>
      )}
      {!loading && mode === 'setup' && canCreate && (
        <form className="institution-form" onSubmit={submit}>
          {mode === 'setup' && (
            <div className="institution-field">
              <label htmlFor="account-name">{t('account.name')}</label>
              <input
                id="account-name"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={160}
                disabled={busy}
              />
            </div>
          )}
          <div className="institution-field">
            <label htmlFor={`email-${mode}`}>{t('account.email')}</label>
            <input
              id={`email-${mode}`}
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              disabled={busy}
            />
          </div>
          <div className="institution-field">
            <label htmlFor={`password-${mode}`}>{t('account.password')}</label>
            <input
              id={`password-${mode}`}
              name="password"
              type="password"
              autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
              required
              minLength={mode === 'setup' ? 15 : 1}
              maxLength={128}
              disabled={busy}
              aria-describedby={mode === 'setup' ? 'password-help' : undefined}
            />
            {mode === 'setup' && <p id="password-help">{t('account.passwordHelp')}</p>}
          </div>
          {mode === 'setup' && (
            <>
              <div className="institution-field">
                <label htmlFor="password-confirmation">{t('account.confirmPassword')}</label>
                <input
                  id="password-confirmation"
                  name="confirmation"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={15}
                  maxLength={128}
                  disabled={busy}
                />
              </div>
              <div className="institution-field">
                <label htmlFor="account-key">{t('account.setupKey')}</label>
                <input
                  id="account-key"
                  name="setupToken"
                  type="password"
                  autoComplete="off"
                  required
                  minLength={32}
                  maxLength={128}
                  disabled={busy}
                  aria-describedby="account-key-help"
                />
                <p id="account-key-help">{t('account.setupKeyHelp')}</p>
              </div>
            </>
          )}
          <button className="check-button" type="submit" disabled={busy}>
            {t(busy ? 'account.wait' : mode === 'setup' ? 'account.create' : 'account.enter')}
          </button>
        </form>
      )}
      {!loading && !error && mode === 'panel' && !session && (
        <p>
          {t('account.sessionEnded')} <Link href="/acceso">{t('account.loginLink')}</Link>.
        </p>
      )}
      {message && (
        <p className="institution-feedback" role="status">
          {t(message)}
        </p>
      )}
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      {mode === 'login' && error && (
        <button
          className="institution-refresh"
          type="button"
          disabled={loading || busy}
          onClick={retry}
        >
          {t('account.refresh')}
        </button>
      )}
    </section>
  );
}
