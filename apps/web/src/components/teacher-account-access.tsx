'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Teacher } from '../lib/teachers-client';
import {
  readTeachingAccount,
  inviteTeacher,
  reissueTeacher,
  updateTeachingAccount,
  type TeachingAccount,
  type TeachingInvitation,
} from '../lib/teaching-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function TeacherAccountAccess({ teacher }: { teacher: Teacher }) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState(0),
    [blocked, setBlocked] = useState(false);
  const [account, setAccount] = useState<TeachingAccount | null>(null),
    [invitation, setInvitation] = useState<TeachingInvitation | null>(null),
    [error, setError] = useState<MessageKey | null>(null),
    [email, setEmail] = useState('');
  const dialog = useRef<HTMLDialogElement>(null),
    button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      dialog.current?.focus();
    } else dialog.current?.close();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const abort = new AbortController();
    setLoading(true);
    setAccount(null);
    setError(null);
    void readTeachingAccount(teacher.id, abort.signal)
      .then((a) => {
        if (!abort.signal.aborted) setAccount(a);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [open, teacher.id, attempt]);
  function close() {
    if (busy) return;
    setOpen(false);
    setAccount(null);
    setInvitation(null);
    setEmail('');
    setError(null);
    setBlocked(false);
    button.current?.focus();
  }
  async function act(fn: () => Promise<TeachingAccount | TeachingInvitation>) {
    if (busy || blocked) return;
    setBusy(true);
    setError(null);
    setInvitation(null);
    try {
      const r = await fn();
      if ('invitation' in r) {
        setAccount(r.account);
        setInvitation(r);
      } else setAccount(r);
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['teaching.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'teaching.unavailable'].includes(key)) setAccount(null);
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void act(() => inviteTeacher(teacher.id, email));
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        className="institution-refresh"
        aria-label={t('teaching.accessLabel', { name: teacher.name })}
        onClick={() => {
          setOpen(true);
          setBlocked(false);
        }}
      >
        {t('teaching.account')}
      </button>
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        tabIndex={-1}
        aria-labelledby={'teaching-access-' + teacher.id}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="workspace-dialog-heading">
          <h2 id={'teaching-access-' + teacher.id}>
            {t('teaching.accessLabel', { name: teacher.name })}
          </h2>
          <button
            className="workspace-dialog-close"
            type="button"
            disabled={busy}
            aria-label={t('organization.close')}
            onClick={close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {loading ? (
          <p role="status">{t('account.loading')}</p>
        ) : account ? (
          <div className="teaching-account-details">
            <p>{account.email}</p>
            <p>
              {t(
                !account.teacherActive
                  ? 'teaching.profileInactive'
                  : !account.active
                    ? 'teaching.revoked'
                    : account.activated
                      ? 'teaching.activated'
                      : 'teaching.pending',
              )}
            </p>
            <p>{t('teaching.accountHelp')}</p>
            <div className="unit-form-actions">
              <button
                type="button"
                className="check-button"
                disabled={busy || blocked || (!account.active && !account.teacherActive)}
                onClick={() => void act(() => updateTeachingAccount(account, !account.active))}
              >
                {t(account.active ? 'teaching.revoke' : 'teaching.restore')}
              </button>
              {account.active && account.teacherActive && !account.activated && (
                <button
                  type="button"
                  className="institution-refresh"
                  disabled={busy || blocked}
                  onClick={() => void act(() => reissueTeacher(account))}
                >
                  {t('teaching.reissue')}
                </button>
              )}
            </div>
          </div>
        ) : (
          !error && (
            <form className="institution-form" onSubmit={submit}>
              <p>{t('teaching.inviteHelp')}</p>
              <div className="institution-field">
                <label htmlFor={'teaching-email-' + teacher.id}>{t('teaching.loginEmail')}</label>
                <input
                  id={'teaching-email-' + teacher.id}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={254}
                  autoComplete="off"
                  disabled={busy || !teacher.active}
                />
              </div>
              <button
                className="check-button"
                type="submit"
                disabled={busy || blocked || !teacher.active}
              >
                {t(busy ? 'account.wait' : 'teaching.invite')}
              </button>
            </form>
          )
        )}
        {invitation && (
          <div className="institution-field teaching-invitation">
            <label htmlFor={'teaching-link-' + teacher.id}>{t('responsibility.link')}</label>
            <input
              id={'teaching-link-' + teacher.id}
              readOnly
              value={
                (typeof window === 'undefined' ? '' : window.location.origin) +
                '/activar-docente#' +
                invitation.invitation.token
              }
              onFocus={(e) => e.target.select()}
            />
            <p>{t('responsibility.linkHelp')}</p>
            <p>
              {t('responsibility.expires', {
                date: new Intl.DateTimeFormat(locale, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(invitation.invitation.expiresAt)),
              })}
            </p>
          </div>
        )}
        {error && (
          <p className="status-message" data-state="unavailable" role="alert">
            {t(error)}
          </p>
        )}
        {(blocked || error) && (
          <button
            className="institution-refresh"
            type="button"
            disabled={busy}
            onClick={() => {
              setBlocked(false);
              setInvitation(null);
              setAttempt((v) => v + 1);
            }}
          >
            {t('account.refresh')}
          </button>
        )}
      </dialog>
    </>
  );
}
