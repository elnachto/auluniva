'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { updateCourse, type Course } from '../lib/course-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function CoursePresentationEditor({
  course,
  onSaved,
  onRefresh,
}: {
  course: Course;
  onSaved: (course: Course) => void;
  onRefresh: () => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [blocked, setBlocked] = useState(false),
    [error, setError] = useState<MessageKey | null>(null),
    [draft, setDraft] = useState({ name: '', description: '' });
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef<HTMLButtonElement>(null),
    first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      first.current?.focus();
    } else dialog.current?.close();
  }, [open]);
  function close() {
    if (busy) return;
    setOpen(false);
    setError(null);
    setDraft({ name: '', description: '' });
    setBlocked(false);
    opener.current?.focus();
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await updateCourse(course, draft);
      setOpen(false);
      setDraft({ name: '', description: '' });
      onSaved(saved);
      opener.current?.focus();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['course.conflict', 'error.unconfirmed', 'error.access', 'course.notFound'].includes(key))
        setBlocked(true);
      if (['error.access', 'course.notFound'].includes(key)) onRefresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        ref={opener}
        className="institution-refresh"
        type="button"
        onClick={() => {
          setOpen(true);
          setDraft({ name: course.name, description: course.description });
          setError(null);
          setBlocked(false);
        }}
      >
        {t('teaching.editPresentation')}
      </button>
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="course-editor-title"
        aria-describedby="course-editor-help"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="workspace-dialog-heading">
          <h2 id="course-editor-title">{t('teaching.editPresentation')}</h2>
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
        <p id="course-editor-help" className="responsibility-context">
          {t('teaching.sharedCourse')}
        </p>
        <form className="institution-form" onSubmit={submit}>
          <div className="institution-field">
            <label htmlFor="course-edit-name">{t('course.name')}</label>
            <input
              ref={first}
              id="course-edit-name"
              value={draft.name}
              onChange={(e) => setDraft((v) => ({ ...v, name: e.target.value }))}
              required
              minLength={2}
              maxLength={160}
              disabled={busy}
            />
          </div>
          <div className="institution-field">
            <label htmlFor="course-edit-description">{t('course.description')}</label>
            <textarea
              id="course-edit-description"
              value={draft.description}
              rows={6}
              maxLength={4000}
              onChange={(e) => setDraft((v) => ({ ...v, description: e.target.value }))}
              disabled={busy}
            />
          </div>
          {error && (
            <p className="status-message" data-state="unavailable" role="alert">
              {t(error)}
            </p>
          )}
          <div className="unit-form-actions">
            <button type="submit" className="check-button" disabled={busy || blocked}>
              {t(busy ? 'account.wait' : 'academic.save')}
            </button>
            <button type="button" className="institution-refresh" disabled={busy} onClick={close}>
              {t('organization.cancel')}
            </button>
            {blocked && (
              <button type="button" className="institution-refresh" onClick={onRefresh}>
                {t('account.refresh')}
              </button>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
