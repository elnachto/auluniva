'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { courseEnrollments, saveEnrollment, type Enrollment } from '../lib/student-client';
import { StudentAccountPicker } from './student-account-picker';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function CourseEnrollments({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [page, setPage] = useState<{ enrollments: Enrollment[]; nextCursor: string | null } | null>(
      null,
    ),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: Enrollment | null } | null>(null),
    [active, setActive] = useState(true),
    [blocked, setBlocked] = useState(false),
    [accountId, setAccountId] = useState(''),
    [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef('course-enrollment-add'),
    restore = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void courseEnrollments(courseId, after, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) {
          setError(errorKey(e));
          setEditor(null);
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [courseId, after, attempt]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      dialog.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById('course-enrollment-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: Enrollment | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setAccountId(row?.accountId ?? '');
    setActive(row?.active ?? true);
    setBlocked(false);
    setError(null);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setAccountId('');
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editor || busy || blocked || !accountId) return;
    setBusy(true);
    setError(null);
    try {
      await saveEnrollment(courseId, accountId, editor.row, active);
      setEditor(null);
      setAccountId('');
      setSaved(true);
      setPage(null);
      setLoading(true);
      setAfter(null);
      setAttempt((v) => v + 1);
      restore.current = true;
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['student.conflict', 'student.duplicate', 'error.unconfirmed'].includes(key))
        setBlocked(true);
      if (['error.access', 'student.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="responsibility-panel teaching-course-panel"
      aria-labelledby="course-enrollment-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="course-enrollment-title">{t('enrollment.title')}</h2>
          <p>{t('enrollment.help')}</p>
        </div>
        <button
          id="course-enrollment-add"
          className="check-button"
          type="button"
          disabled={busy || loading || !page}
          onClick={(e) => open(e.currentTarget, null)}
        >
          {t('enrollment.add')}
        </button>
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.enrollments.length && (
        <p className="responsibility-empty">{t('enrollment.empty')}</p>
      )}
      {page && !!page.enrollments.length && (
        <ul className="responsibility-list">
          {page.enrollments.map((r) => (
            <li key={r.id}>
              <div className="responsibility-person">
                <h3>{r.name}</h3>
                <p>{r.email}</p>
                <span className="responsibility-state">
                  {t(
                    !r.active
                      ? 'enrollment.inactive'
                      : r.effective
                        ? 'enrollment.active'
                        : 'enrollment.pending',
                  )}
                </span>
              </div>
              <div className="responsibility-actions">
                <button
                  id={'course-enrollment-edit-' + r.id}
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  aria-label={t('enrollment.editLabel', { name: r.name })}
                  onClick={(e) => open(e.currentTarget, r)}
                >
                  {t('enrollment.edit')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('enrollment.pages')}>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !after}
            onClick={() => {
              setAfter(null);
            }}
          >
            {t('organization.firstPage')}
          </button>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !page.nextCursor}
            onClick={() => {
              setAfter(page.nextCursor);
            }}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
      {saved && (
        <p className="institution-feedback" role="status">
          {t('enrollment.saved')}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      <button
        className="organization-text-button"
        type="button"
        disabled={busy || loading}
        onClick={() => setAttempt((v) => v + 1)}
      >
        {t('account.refresh')}
      </button>
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        tabIndex={-1}
        aria-labelledby="course-enrollment-editor"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="course-enrollment-editor">
                {t(editor.row ? 'enrollment.edit' : 'enrollment.add')}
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
            <p className="responsibility-context">{t('enrollment.shared')}</p>
            <form className="institution-form" onSubmit={submit}>
              {editor.row ? (
                <p>{editor.row.name}</p>
              ) : (
                <StudentAccountPicker value={accountId} onChange={setAccountId} disabled={busy} />
              )}
              {editor.row && (
                <label className="workspace-check">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    disabled={busy}
                  />
                  <span>{t('enrollment.enabled')}</span>
                </label>
              )}
              <p className="teacher-note">{t('enrollment.readOnly')}</p>
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button
                  className="check-button"
                  type="submit"
                  disabled={busy || blocked || !accountId}
                >
                  {t(busy ? 'account.wait' : 'academic.save')}
                </button>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  onClick={close}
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
