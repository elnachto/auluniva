'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import type { AcademicUnit } from '../lib/organization-client';
import {
  createTeacher,
  readTeachers,
  updateTeacher,
  TeacherAccessError,
  type Teacher,
  type TeacherPage,
  type TeacherDraft,
} from '../lib/teachers-client';
import { errorKey } from '../lib/ui-error';
import { TeacherAccountAccess } from './teacher-account-access';
const blank = (): TeacherDraft => ({ name: '', email: null, category: '' });
export function AreaTeachers({
  unit,
  mayManage,
  mayAccounts = false,
  onAccessLost,
}: {
  unit: AcademicUnit;
  mayManage: boolean;
  mayAccounts?: boolean;
  onAccessLost: () => void;
}) {
  const { t, date } = useLocale();
  const [page, setPage] = useState<TeacherPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<{ row: Teacher | null } | null>(null);
  const [draft, setDraft] = useState<TeacherDraft>(blank);
  const [active, setActive] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const opener = useRef('teacher-add');
  const returnFocus = useRef(false);
  const reload = useCallback(() => {
    setPage(null);
    setLoading(true);
    setAttempt((v) => v + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setPage(null);
    setLoading(true);
    void readTeachers(unit.id, after, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPage(data);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(errorKey(cause));
          if (cause instanceof TeacherAccessError || errorKey(cause) === 'teacher.unavailable') {
            setPage(null);
            setEditor(null);
            setDraft(blank());
            onAccessLost();
          }
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [unit.id, after, attempt, onAccessLost]);
  useEffect(() => {
    const refresh = () => {
      if (!busy && document.visibilityState === 'visible') reload();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [busy, reload]);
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
      document.getElementById(opener.current) ?? document.getElementById('teacher-add');
    if (target) {
      target.focus();
      returnFocus.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: Teacher | null) {
    opener.current = button.id;
    returnFocus.current = false;
    setEditor({ row });
    setDraft(row ? { name: row.name, email: row.email, category: row.category } : blank());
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
      if (editor.row) await updateTeacher(editor.row, draft, active);
      else await createTeacher(unit.id, draft);
      setEditor(null);
      setDraft(blank());
      setSaved(true);
      returnFocus.current = true;
      setAfter(null);
      reload();
    } catch (cause) {
      const key = errorKey(cause);
      setError(key);
      if (key === 'teacher.conflict' || key === 'error.unconfirmed') setBlocked(true);
      if (cause instanceof TeacherAccessError || key === 'teacher.unavailable') {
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
      className="responsibility-panel teacher-panel"
      aria-labelledby="teachers-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="teachers-title">{t('teacher.title')}</h2>
          <p>{t('teacher.intro')}</p>
        </div>
        {mayManage && (
          <button
            id="teacher-add"
            className="check-button"
            type="button"
            disabled={busy || loading}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('teacher.add')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('teacher.loading')}</p>}
      {page && !page.teachers.length && (
        <p className="responsibility-empty">{t('teacher.empty')}</p>
      )}
      {page && !!page.teachers.length && (
        <ul className="responsibility-list">
          {page.teachers.map((row) => (
            <li key={row.id}>
              <div className="responsibility-person">
                <h3>{row.name}</h3>
                <p>{row.category || t('teacher.noCategory')}</p>
                {row.email && <p>{row.email}</p>}
                <span className="responsibility-state">
                  {t(row.active ? 'teacher.enabled' : 'teacher.inactive')}
                </span>
              </div>
              <div className="responsibility-actions">
                {mayAccounts && <TeacherAccountAccess teacher={row} />}
                <time className="teacher-date" dateTime={row.updatedAt}>
                  {t('teacher.updatedAt', { date: date(row.updatedAt) })}
                </time>
                {mayManage && (
                  <button
                    id={'teacher-edit-' + row.id}
                    type="button"
                    className="institution-refresh"
                    aria-label={t('teacher.editLabel', { name: row.name })}
                    disabled={busy || loading}
                    onClick={(e) => open(e.currentTarget, row)}
                  >
                    {t('teacher.edit')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('teacher.pages')}>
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
      <p className="teacher-note">{t('teacher.noAccount')}</p>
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
      {saved && (
        <p className="institution-feedback" role="status">
          {t('teacher.saved')}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="teacher-editor-title"
        aria-describedby="teacher-editor-context"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="teacher-editor-title">
                {t(editor.row ? 'teacher.editTitle' : 'teacher.add', {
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
            <p id="teacher-editor-context" className="responsibility-context">
              {t('responsibility.scope', { name: unit.name })}
            </p>
            <form className="institution-form" onSubmit={submit}>
              <div className="institution-field">
                <label htmlFor="teacher-name">{t('teacher.name')}</label>
                <input
                  ref={first}
                  id="teacher-name"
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
                <label htmlFor="teacher-email">{t('teacher.email')}</label>
                <input
                  id="teacher-email"
                  type="email"
                  value={draft.email ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, email: e.target.value.trim() ? e.target.value : null })
                  }
                  maxLength={254}
                  autoComplete="off"
                  disabled={busy}
                />
              </div>
              <div className="institution-field">
                <label htmlFor="teacher-category">{t('teacher.category')}</label>
                <input
                  id="teacher-category"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  maxLength={100}
                  autoComplete="off"
                  disabled={busy}
                  aria-describedby="teacher-category-help"
                />
                <p id="teacher-category-help">{t('teacher.categoryHelp')}</p>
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
                    <span>{t('teacher.active')}</span>
                  </label>
                  <p>{t('teacher.activeHelp')}</p>
                </div>
              )}
              <p className="teacher-note">{t('teacher.noAccount')}</p>
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button type="submit" className="check-button" disabled={busy || blocked}>
                  {t(busy ? 'account.wait' : 'teacher.save')}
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
