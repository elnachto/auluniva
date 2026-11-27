'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  teachingGrants,
  teachingAccounts,
  saveTeachingGrant,
  type TeachingGrant,
  type TeachingAccount,
} from '../lib/teaching-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function CourseTeachingAccess({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [page, setPage] = useState<{ grants: TeachingGrant[]; nextCursor: string | null } | null>(
      null,
    ),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: TeachingGrant | null } | null>(null),
    [edit, setEdit] = useState(false),
    [announcements, setAnnouncements] = useState(false),
    [assignments, setAssignments] = useState(false),
    [structure, setStructure] = useState(false),
    [review, setReview] = useState(false),
    [feedback, setFeedback] = useState(false),
    [grade, setGrade] = useState(false),
    [active, setActive] = useState(true),
    [blocked, setBlocked] = useState(false),
    [accountId, setAccountId] = useState(''),
    [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef('course-teaching-add'),
    restore = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void teachingGrants(courseId, after, abort.signal)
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
        document.getElementById(opener.current) ?? document.getElementById('course-teaching-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: TeachingGrant | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setAccountId(row?.accountId ?? '');
    setEdit(row?.capabilities.includes('course:update') ?? false);
    setAnnouncements(row?.capabilities.includes('announcement:manage') ?? false);
    setAssignments(row?.capabilities.includes('assignment:manage') ?? false);
    setStructure(row?.capabilities.includes('course:structure') ?? false);
    setReview(row?.capabilities.includes('submission:review') ?? false);
    setFeedback(row?.capabilities.includes('submission:feedback') ?? false);
    setGrade(row?.capabilities.includes('submission:grade') ?? false);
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
      await saveTeachingGrant(
        courseId,
        accountId,
        editor.row,
        edit,
        active,
        announcements,
        assignments,
        structure,
        review,
        feedback,
        grade,
      );
      setEditor(null);
      setAccountId('');
      setSaved(true);
      setAfter(null);
      setAttempt((v) => v + 1);
      restore.current = true;
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['teaching.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'teaching.unavailable'].includes(key)) {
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
      aria-labelledby="course-teaching-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="course-teaching-title">{t('teaching.team')}</h2>
          <p>{t('teaching.teamHelp')}</p>
        </div>
        <button
          id="course-teaching-add"
          className="check-button"
          type="button"
          disabled={busy || loading || !page}
          onClick={(e) => open(e.currentTarget, null)}
        >
          {t('teaching.assign')}
        </button>
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.grants.length && <p className="responsibility-empty">{t('teaching.empty')}</p>}
      {page && !!page.grants.length && (
        <ul className="responsibility-list">
          {page.grants.map((r) => (
            <li key={r.id}>
              <div className="responsibility-person">
                <h3>{r.name}</h3>
                <p>{r.email}</p>
                <p>
                  {t(
                    r.capabilities.includes('course:update')
                      ? 'teaching.readEdit'
                      : 'teaching.readOnly',
                  )}
                </p>
                {r.capabilities.includes('announcement:manage') && (
                  <p>{t('announcement.managePermission')}</p>
                )}
                {r.capabilities.includes('assignment:manage') && (
                  <p>{t('assignment.managePermission')}</p>
                )}
                {r.capabilities.includes('course:structure') && <p>{t('structure.permission')}</p>}
                {r.capabilities.includes('submission:review') && (
                  <p>{t('submission.reviewPermission')}</p>
                )}
                {r.capabilities.includes('submission:feedback') && (
                  <p>{t('feedback.permission')}</p>
                )}
                {r.capabilities.includes('submission:grade') && <p>{t('grade.permission')}</p>}
                <span className="responsibility-state">
                  {t(
                    !r.active
                      ? 'teaching.revoked'
                      : r.effective
                        ? 'teaching.effective'
                        : 'teaching.unavailableAccount',
                  )}
                </span>
              </div>
              <div className="responsibility-actions">
                <button
                  id={'course-teaching-edit-' + r.id}
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  aria-label={t('teaching.permissionsLabel', { name: r.name })}
                  onClick={(e) => open(e.currentTarget, r)}
                >
                  {t('responsibility.permissions')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('teaching.pages')}>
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
          {t('teaching.saved')}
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
        aria-labelledby="course-teaching-editor"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="course-teaching-editor">
                {t(editor.row ? 'responsibility.permissions' : 'teaching.assign')}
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
            <p className="responsibility-context">{t('teaching.sharedCourse')}</p>
            <form className="institution-form" onSubmit={submit}>
              {editor.row ? (
                <p>{editor.row.name}</p>
              ) : (
                <TeachingAccountPicker value={accountId} onChange={setAccountId} disabled={busy} />
              )}
              <fieldset className="workspace-checks" disabled={busy}>
                <legend>{t('teaching.actions')}</legend>
                <label>
                  <input type="checkbox" checked disabled />
                  <span>{t('teaching.readPermission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={edit}
                    onChange={(e) => setEdit(e.target.checked)}
                  />
                  <span>{t('teaching.editPermission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={announcements}
                    onChange={(e) => setAnnouncements(e.target.checked)}
                  />
                  <span>{t('announcement.managePermission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={assignments}
                    onChange={(e) => setAssignments(e.target.checked)}
                  />
                  <span>{t('assignment.managePermission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={structure}
                    onChange={(e) => setStructure(e.target.checked)}
                  />
                  <span>{t('structure.permission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={review}
                    onChange={(e) => {
                      setReview(e.target.checked);
                      if (!e.target.checked) {
                        setFeedback(false);
                        setGrade(false);
                      }
                    }}
                  />
                  <span>{t('submission.reviewPermission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={feedback}
                    disabled={!review}
                    onChange={(e) => setFeedback(e.target.checked)}
                  />
                  <span>{t('feedback.permission')}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={grade}
                    disabled={!review}
                    onChange={(e) => setGrade(e.target.checked)}
                  />
                  <span>{t('grade.permission')}</span>
                </label>
              </fieldset>
              {editor.row && (
                <label className="workspace-check">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    disabled={busy}
                  />
                  <span>{t('responsibility.active')}</span>
                </label>
              )}
              <p className="teacher-note">{t('teaching.grantHelp')}</p>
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
function TeachingAccountPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const [q, setQ] = useState(''),
    [after, setAfter] = useState<string | null>(null),
    [page, setPage] = useState<{ accounts: TeachingAccount[]; nextCursor: string | null } | null>(
      null,
    ),
    [selected, setSelected] = useState<TeachingAccount | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<MessageKey | null>(null);
  const field = useRef<HTMLSelectElement>(null),
    pageFocus = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setPage(null);
    setLoading(true);
    setError(null);
    const timer = setTimeout(
      () => {
        void teachingAccounts(q, after, abort.signal)
          .then((r) => {
            if (!abort.signal.aborted) setPage(r);
          })
          .catch((e) => {
            if (!abort.signal.aborted) setError(errorKey(e));
          })
          .finally(() => {
            if (!abort.signal.aborted) {
              setLoading(false);
              if (pageFocus.current) {
                field.current?.focus();
                pageFocus.current = false;
              }
            }
          });
      },
      q ? 250 : 0,
    );
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [q, after]);
  const rows = page?.accounts ?? [];
  const options = selected && !rows.some((r) => r.id === selected.id) ? [selected, ...rows] : rows;
  return (
    <div className="institution-field academic-reference">
      <label htmlFor="teaching-account-search">{t('teaching.search')}</label>
      <input
        id="teaching-account-search"
        type="search"
        value={q}
        maxLength={80}
        placeholder={t('teaching.searchHelp')}
        disabled={disabled}
        onChange={(e) => {
          setQ(e.target.value);
          setAfter(null);
        }}
      />
      <label htmlFor="teaching-account-select">{t('teaching.teacher')}</label>
      <select
        ref={field}
        id="teaching-account-select"
        required
        value={value}
        disabled={disabled || loading || !!error}
        onChange={(e) => {
          const r = options.find((a) => a.id === e.target.value) ?? null;
          setSelected(r);
          onChange(r?.id ?? '');
        }}
      >
        <option value="">{t('teaching.choose')}</option>
        {options.map((r) => (
          <option key={r.id} value={r.id} disabled={!r.active || !r.teacherActive || !r.activated}>
            {t('teaching.option', { name: r.name, unit: r.unitName, email: r.email })}
          </option>
        ))}
      </select>
      <p>{t('teaching.pickerHelp')}</p>
      {loading && <p role="status">{t('account.loading')}</p>}
      {error && <p role="alert">{t(error)}</p>}
      {page && (after || page.nextCursor) && (
        <div className="unit-pagination">
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !after}
            onClick={() => setAfter(null)}
          >
            {t('organization.firstPage')}
          </button>
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('organization.nextPage')}
          </button>
        </div>
      )}
    </div>
  );
}
