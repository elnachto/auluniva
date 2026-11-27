'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  studentAccounts,
  inviteStudent,
  reissueStudent,
  saveStudentState,
  type StudentAccount,
  type StudentPage,
  type StudentInvitation,
} from '../lib/student-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function StudentDirectory() {
  const { t, date } = useLocale();
  const [page, setPage] = useState<StudentPage | null>(null),
    [q, setQ] = useState(''),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<MessageKey | null>(null),
    [saved, setSaved] = useState(false);
  const [editor, setEditor] = useState<{ row: StudentAccount | null } | null>(null),
    [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [active, setActive] = useState(true),
    [blocked, setBlocked] = useState(false),
    [invitation, setInvitation] = useState<StudentInvitation | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    first = useRef<HTMLInputElement>(null),
    opener = useRef('student-add'),
    restore = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    const timer = setTimeout(
      () => {
        void studentAccounts(q, after, abort.signal)
          .then((r) => {
            if (!abort.signal.aborted) setPage(r);
          })
          .catch((e) => {
            if (!abort.signal.aborted) {
              setError(errorKey(e));
              setEditor(null);
              setInvitation(null);
            }
          })
          .finally(() => {
            if (!abort.signal.aborted) setLoading(false);
          });
      },
      q ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q, after, attempt]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      (first.current ?? dialog.current)?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (document.getElementById(opener.current) ?? document.getElementById('student-add'))?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: StudentAccount | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setName('');
    setEmail('');
    setActive(row?.active ?? true);
    setInvitation(null);
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setName('');
    setEmail('');
    setInvitation(null);
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  function refresh() {
    setEditor(null);
    setInvitation(null);
    setPage(null);
    setLoading(true);
    setAfter(null);
    setAttempt((v) => v + 1);
    restore.current = true;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editor || busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      if (editor.row) {
        await saveStudentState(editor.row, active);
        setSaved(true);
        refresh();
      } else {
        const result = await inviteStudent(name, email);
        setEditor({ row: result.account });
        setInvitation(result);
        setName('');
        setEmail('');
        setPage(null);
        setAttempt((v) => v + 1);
        setAfter(null);
      }
    } catch (e) {
      const k = errorKey(e);
      setError(k);
      if (['student.conflict', 'student.duplicate', 'error.unconfirmed'].includes(k))
        setBlocked(true);
      if (['error.access', 'student.unavailable'].includes(k)) {
        setEditor(null);
        setInvitation(null);
        setPage(null);
      }
    } finally {
      setBusy(false);
    }
  }
  async function reissue() {
    if (!editor?.row || busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      const result = await reissueStudent(editor.row);
      setEditor({ row: result.account });
      setInvitation(result);
      setPage(null);
      setAttempt((v) => v + 1);
    } catch (e) {
      const k = errorKey(e);
      setError(k);
      if (['student.conflict', 'error.unconfirmed'].includes(k)) setBlocked(true);
      if (['error.access', 'student.unavailable'].includes(k)) {
        setEditor(null);
        setInvitation(null);
        setPage(null);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="responsibility-panel"
      aria-labelledby="student-directory-title"
      aria-busy={loading || busy}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="student-directory-title">{t('student.accounts')}</h2>
          <p>{t('student.help')}</p>
        </div>
        <button
          id="student-add"
          className="check-button"
          disabled={busy || loading || !page}
          onClick={(e) => open(e.currentTarget, null)}
        >
          {t('student.invite')}
        </button>
      </div>
      <div className="institution-field">
        <label htmlFor="student-search">{t('student.search')}</label>
        <input
          id="student-search"
          type="search"
          value={q}
          maxLength={80}
          disabled={busy}
          onChange={(e) => {
            setQ(e.target.value);
            setAfter(null);
          }}
        />
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.accounts.length && (
        <p className="responsibility-empty">{t('student.empty')}</p>
      )}
      {page && !!page.accounts.length && (
        <ul className="responsibility-list">
          {page.accounts.map((a) => (
            <li key={a.id}>
              <div className="responsibility-person">
                <h3>{a.name}</h3>
                <p>{a.email}</p>
                <span className="responsibility-state">
                  {t(
                    !a.active
                      ? 'student.suspended'
                      : a.activated
                        ? 'student.activated'
                        : 'student.pending',
                  )}
                </span>
              </div>
              <div className="responsibility-actions">
                <button
                  id={'student-edit-' + a.id}
                  className="institution-refresh"
                  disabled={busy}
                  aria-label={t('student.editLabel', { name: a.name })}
                  onClick={(e) => open(e.currentTarget, a)}
                >
                  {t('student.access')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('student.pages')}>
          <button
            className="institution-refresh"
            disabled={busy || !after}
            onClick={() => setAfter(null)}
          >
            {t('organization.firstPage')}
          </button>
          <button
            className="institution-refresh"
            disabled={busy || !page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
      {saved && (
        <p role="status" className="institution-feedback">
          {t('student.saved')}
        </p>
      )}
      {error && !editor && (
        <p role="alert" className="status-message" data-state="unavailable">
          {t(error)}
        </p>
      )}
      <button
        className="organization-text-button"
        disabled={busy || loading}
        onClick={() => setAttempt((v) => v + 1)}
      >
        {t('account.refresh')}
      </button>
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        tabIndex={-1}
        aria-labelledby="student-editor-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="student-editor-title">
                {t(editor.row ? 'student.access' : 'student.invite')}
              </h2>
              <button
                className="workspace-dialog-close"
                disabled={busy}
                aria-label={t('organization.close')}
                onClick={close}
              >
                ×
              </button>
            </div>
            {invitation ? (
              <>
                <p>{t('student.invited', { name: invitation.account.name })}</p>
                <div className="institution-field">
                  <label htmlFor="student-invitation">{t('responsibility.link')}</label>
                  <input
                    id="student-invitation"
                    readOnly
                    value={
                      typeof window === 'undefined'
                        ? ''
                        : window.location.origin +
                          '/activar-estudiante#' +
                          invitation.invitation.token
                    }
                    onFocus={(e) => e.target.select()}
                  />
                </div>
                <p>
                  {t('responsibility.expires', { date: date(invitation.invitation.expiresAt) })}
                </p>
                <p className="teacher-note">{t('student.invitationHelp')}</p>
                <button className="check-button" onClick={close}>
                  {t('organization.close')}
                </button>
              </>
            ) : (
              <form className="institution-form" onSubmit={submit}>
                {editor.row ? (
                  <>
                    <p>{editor.row.name}</p>
                    <p>{editor.row.email}</p>
                    <label className="workspace-check">
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={busy}
                        onChange={(e) => setActive(e.target.checked)}
                      />
                      <span>{t('student.enabled')}</span>
                    </label>
                    <p className="teacher-note">{t('student.suspendHelp')}</p>
                    {!editor.row.activated && editor.row.active && (
                      <button
                        type="button"
                        className="institution-refresh"
                        disabled={busy || blocked}
                        onClick={() => void reissue()}
                      >
                        {t('responsibility.reissue')}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <p className="responsibility-context">{t('student.inviteHelp')}</p>
                    <div className="institution-field">
                      <label htmlFor="student-name">{t('student.name')}</label>
                      <input
                        ref={first}
                        id="student-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        minLength={2}
                        maxLength={160}
                        disabled={busy}
                      />
                    </div>
                    <div className="institution-field">
                      <label htmlFor="student-email">{t('account.email')}</label>
                      <input
                        id="student-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        maxLength={254}
                        disabled={busy}
                      />
                    </div>
                  </>
                )}
                {error && (
                  <p className="status-message" data-state="unavailable" role="alert">
                    {t(error)}
                  </p>
                )}
                <div className="unit-form-actions">
                  <button className="check-button" disabled={busy || blocked}>
                    {t(busy ? 'account.wait' : editor.row ? 'academic.save' : 'student.invite')}
                  </button>
                  <button
                    type="button"
                    className="institution-refresh"
                    disabled={busy}
                    onClick={close}
                  >
                    {t('organization.cancel')}
                  </button>
                  {blocked && (
                    <button type="button" className="institution-refresh" onClick={refresh}>
                      {t('account.refresh')}
                    </button>
                  )}
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
