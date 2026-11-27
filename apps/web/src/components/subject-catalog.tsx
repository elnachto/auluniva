'use client';
import { useSession } from './session-provider';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import Link from 'next/link';
import { can, type AccountSession } from '../lib/identity-client';
import {
  createSubject,
  readSubjects,
  updateSubject,
  SubjectAccessError,
  type Subject,
  type SubjectPage,
  type SubjectDraft,
} from '../lib/subjects-client';
import { errorKey } from '../lib/ui-error';
const blank = (): SubjectDraft => ({ name: '', code: '', description: '' });
export function SubjectCatalog() {
  const { session: currentSession, loading: sessionLoading } = useSession();
  const { t, date } = useLocale();
  const [session, setSession] = useState<AccountSession | null>(null);
  const mayManage = !!session && can(session, 'subject:update') && can(session, 'subject:create');
  const onAccessLost = useCallback(() => {
    setSession(null);
  }, []);
  const [page, setPage] = useState<SubjectPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<{ row: Subject | null } | null>(null);
  const [draft, setDraft] = useState<SubjectDraft>(blank);
  const [active, setActive] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const opener = useRef('subject-add');
  const returnFocus = useRef(false);
  const reload = useCallback(() => {
    setPage(null);
    setLoading(true);
    setAttempt((v) => v + 1);
  }, []);
  useEffect(() => {
    if (sessionLoading) return;
    setSession(currentSession);
    const controller = new AbortController();
    setPage(null);
    setLoading(true);
    void (async () => {
      const current = currentSession;
      if (controller.signal.aborted) return;
      if (!current || !can(current, 'subject:read')) throw new SubjectAccessError();
      const data = await readSubjects(after, controller.signal);
      if (!controller.signal.aborted) {
        setSession(current);
        setPage(data);
      }
    })()
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(errorKey(cause));
          setPage(null);
          setEditor(null);
          setDraft(blank());
          onAccessLost();
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [after, attempt, onAccessLost, currentSession, sessionLoading]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(
      () => {
        setSession(null);
        setPage(null);
        setEditor(null);
        setDraft(blank());
        setError('error.access');
      },
      Math.max(0, Date.parse(session.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (editor && mayManage) {
      if (!modal.open) modal.showModal();
      first.current?.focus();
    } else if (modal.open) modal.close();
  }, [editor, mayManage]);
  useEffect(() => {
    if (editor || loading || !page || !returnFocus.current) return;
    const target =
      document.getElementById(opener.current) ?? document.getElementById('subject-add');
    if (target) {
      target.focus();
      returnFocus.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: Subject | null) {
    opener.current = button.id;
    returnFocus.current = false;
    setEditor({ row });
    setDraft(row ? { name: row.name, code: row.code, description: row.description } : blank());
    setActive(row?.active ?? true);
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (!busy) {
      setEditor(null);
      setDraft(blank());
      setError(null);
      setBlocked(false);
      returnFocus.current = true;
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !mayManage || busy || blocked) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      if (editor.row) await updateSubject(editor.row, draft, active);
      else await createSubject(draft);
      setEditor(null);
      setDraft(blank());
      setSaved(true);
      returnFocus.current = true;
      setAfter(null);
      reload();
    } catch (cause) {
      const key = errorKey(cause);
      setError(key);
      if (key === 'subject.conflict' || key === 'error.unconfirmed') setBlocked(true);
      if (cause instanceof SubjectAccessError || key === 'subject.unavailable') {
        setPage(null);
        setEditor(null);
        setDraft(blank());
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="responsibility-panel subject-catalog workspace-records subject-records"
      aria-labelledby="subjects-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="subjects-title">{t('subject.catalogTitle')}</h2>
        </div>
        {mayManage && (
          <button
            id="subject-add"
            className="check-button"
            type="button"
            disabled={busy || loading}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('subject.add')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('subject.loading')}</p>}
      {page && !page.subjects.length && (
        <p className="responsibility-empty">{t('subject.empty')}</p>
      )}
      {page && !!page.subjects.length && (
        <ul className="responsibility-list workspace-record-list subject-record-list">
          {page.subjects.map((row) => (
            <li
              className="workspace-record-row subject-record-row"
              key={row.id}
              data-editable={mayManage}
            >
              <div className="workspace-record-name">
                <h3>
                  <bdi>{row.name}</bdi>
                </h3>
                <p>{t('subject.codeValue', { code: row.code })}</p>
                {row.description &&
                  (row.description.length > 280 ? (
                    <details className="subject-record-description">
                      <summary>{t('subject.readDescription')}</summary>
                      <p className="subject-description">{row.description}</p>
                    </details>
                  ) : (
                    <p className="subject-description">{row.description}</p>
                  ))}
              </div>
              <dl className="workspace-record-meta">
                <div>
                  <dt>{t('subject.stateLabel')}</dt>
                  <dd>{t(row.active ? 'subject.enabled' : 'subject.inactive')}</dd>
                </div>
                <div>
                  <dt>{t('subject.updatedLabel')}</dt>
                  <dd>
                    <time dateTime={row.updatedAt}>{date(row.updatedAt)}</time>
                  </dd>
                </div>
              </dl>
              {mayManage && (
                <div className="workspace-record-actions subject-record-actions">
                  <button
                    id={'subject-edit-' + row.id}
                    type="button"
                    className="institution-refresh"
                    aria-label={t('subject.editLabel', { name: row.name })}
                    disabled={busy || loading}
                    onClick={(e) => open(e.currentTarget, row)}
                  >
                    {t('subject.edit')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="workspace-record-footer">
        {page && (after || page.nextCursor) && (
          <nav className="unit-pagination" aria-label={t('subject.pages')}>
            <button
              type="button"
              className="institution-refresh"
              disabled={busy || loading || !after}
              onClick={() => setAfter(null)}
            >
              {t('organization.firstPage')}
            </button>
            <button
              type="button"
              className="institution-refresh"
              disabled={busy || loading || !page.nextCursor}
              onClick={() => setAfter(page.nextCursor)}
            >
              {t('organization.nextPage')}
            </button>
          </nav>
        )}
        {error && (
          <button
            type="button"
            className="organization-text-button"
            disabled={busy || loading}
            onClick={() => {
              setError(null);
              reload();
            }}
          >
            {t('account.refresh')}
          </button>
        )}
      </div>
      {saved && (
        <p className="institution-feedback" role="status">
          {t('subject.saved')}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      {!session && !loading && (
        <Link className="institution-refresh" href="/acceso">
          {t('account.loginTitle')}
        </Link>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="subject-editor-title"
        aria-describedby="subject-editor-context"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="subject-editor-title">
                {t(editor.row ? 'subject.editTitle' : 'subject.add', {
                  name: editor.row?.name ?? '',
                })}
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
            <p id="subject-editor-context" className="responsibility-context">
              {t('subject.editorHelp')}
            </p>
            <form className="institution-form" onSubmit={submit}>
              <div className="institution-field">
                <label htmlFor="subject-name">{t('subject.name')}</label>
                <input
                  ref={first}
                  id="subject-name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  required
                  minLength={2}
                  maxLength={160}
                  autoComplete="off"
                  disabled={busy}
                />
              </div>
              <div className="institution-field">
                <label htmlFor="subject-code">{t('subject.code')}</label>
                <input
                  id="subject-code"
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                  required
                  minLength={2}
                  maxLength={40}
                  pattern={'[a-zA-Z0-9][a-zA-Z0-9_\\-]{1,39}'}
                  autoComplete="off"
                  disabled={busy}
                  aria-describedby="subject-code-help"
                />
                <p id="subject-code-help">{t('subject.codeHelp')}</p>
              </div>
              <div className="institution-field">
                <label htmlFor="subject-description">{t('subject.description')}</label>
                <textarea
                  id="subject-description"
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  maxLength={4000}
                  rows={4}
                  disabled={busy}
                />
              </div>
              {editor.row && (
                <div className="institution-field">
                  <label className="workspace-check">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => setActive(e.target.checked)}
                      disabled={busy}
                    />
                    <span>{t('subject.active')}</span>
                  </label>
                  <p>{t('subject.activeHelp')}</p>
                </div>
              )}
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button type="submit" className="check-button" disabled={busy || blocked}>
                  {t(busy ? 'account.wait' : 'subject.save')}
                </button>
                <button
                  type="button"
                  className="institution-refresh"
                  onClick={close}
                  disabled={busy}
                >
                  {t('organization.cancel')}
                </button>
              </div>
            </form>
          </>
        )}
      </dialog>
    </section>
  );
}
