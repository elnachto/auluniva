'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  readAnnouncements,
  saveAnnouncement,
  type CourseAnnouncement,
  type AnnouncementPage,
} from '../lib/announcement-client';
import { useLocale } from '../i18n/locale-provider';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';

export function CourseAnnouncements({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  title,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  title?: string;
}) {
  const { t, locale } = useLocale();
  const date = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, options).format(new Date(value));
  const [page, setPage] = useState<AnnouncementPage | null>(null),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [blocked, setBlocked] = useState(false),
    [saved, setSaved] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: CourseAnnouncement | null } | null>(null),
    [draft, setDraft] = useState({ title: '', body: '', active: true });
  const dialog = useRef<HTMLDialogElement>(null),
    first = useRef<HTMLInputElement>(null),
    opener = useRef('announcement-add'),
    restore = useRef(false);
  const managing = mayManage && !publishedOnly;
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readAnnouncements(courseId, after, publishedOnly, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [courseId, after, publishedOnly, attempt]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      first.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById('announcement-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: CourseAnnouncement | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setDraft({ title: row?.title ?? '', body: row?.body ?? '', active: row?.active ?? true });
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setDraft({ title: '', body: '', active: true });
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  function refresh() {
    setPage(null);
    setLoading(true);
    setEditor(null);
    setDraft({ title: '', body: '', active: true });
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
      await saveAnnouncement(courseId, editor.row, draft);
      setSaved(true);
      refresh();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['announcement.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'announcement.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      id="course-announcements"
      className="responsibility-panel course-announcements"
      aria-labelledby="announcement-title"
      aria-busy={loading || busy}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="announcement-title">{title ?? t('announcement.title')}</h2>
          <p>{t('announcement.help')}</p>
        </div>
        {managing && (
          <button
            id="announcement-add"
            className="check-button"
            type="button"
            disabled={loading || busy || !page}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('announcement.new')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.announcements.length && (
        <p className="responsibility-empty">
          {t(managing ? 'announcement.emptyManage' : 'announcement.empty')}
        </p>
      )}
      {page && !!page.announcements.length && (
        <ul className="responsibility-list course-message-list">
          {page.announcements.map((a) => (
            <li key={a.id}>
              <article className="course-message" aria-labelledby={'announcement-' + a.id}>
                <div className="course-message-meta">
                  <time dateTime={a.createdAt}>{date(a.createdAt, { dateStyle: 'medium' })}</time>
                  {managing && (
                    <span className="responsibility-state">
                      {t(a.active ? 'announcement.published' : 'announcement.archived')}
                    </span>
                  )}
                </div>
                <h3 id={'announcement-' + a.id}>{a.title}</h3>
                <p className="course-message-body">{a.body}</p>
                {a.version > 1 && (
                  <p className="course-helper">
                    {t('announcement.updated', {
                      date: date(a.updatedAt, { dateStyle: 'medium', timeStyle: 'short' }),
                    })}
                  </p>
                )}
              </article>
              {managing && (
                <div className="responsibility-actions">
                  <button
                    id={'announcement-edit-' + a.id}
                    className="institution-refresh"
                    type="button"
                    disabled={busy}
                    aria-label={t('announcement.editLabel', { title: a.title })}
                    onClick={(e) => open(e.currentTarget, a)}
                  >
                    {t('announcement.editAction')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('announcement.pages')}>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !after}
            onClick={() => {
              setAfter(null);
              setSaved(false);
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
              setSaved(false);
            }}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
      {saved && (
        <p className="institution-feedback" role="status">
          {t('announcement.saved')}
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
        onClick={() => {
          setAttempt((v) => v + 1);
          setSaved(false);
        }}
      >
        {t('account.refresh')}
      </button>
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="announcement-editor"
        aria-describedby="announcement-editor-help"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="announcement-editor">
                {t(editor.row ? 'announcement.edit' : 'announcement.new')}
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
            <p id="announcement-editor-help" className="responsibility-context">
              {t('announcement.shared')}
            </p>
            <form className="institution-form" onSubmit={submit}>
              <div className="institution-field">
                <label htmlFor="announcement-name">{t('announcement.subject')}</label>
                <input
                  ref={first}
                  id="announcement-name"
                  required
                  minLength={2}
                  maxLength={160}
                  value={draft.title}
                  disabled={busy}
                  onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))}
                />
              </div>
              <div className="institution-field">
                <label htmlFor="announcement-body">{t('announcement.message')}</label>
                <textarea
                  id="announcement-body"
                  rows={7}
                  required
                  maxLength={8000}
                  value={draft.body}
                  disabled={busy}
                  onChange={(e) => setDraft((v) => ({ ...v, body: e.target.value }))}
                />
              </div>
              {editor.row ? (
                <label className="workspace-check">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    disabled={busy}
                    onChange={(e) => setDraft((v) => ({ ...v, active: e.target.checked }))}
                  />
                  <span>{t('announcement.visible')}</span>
                </label>
              ) : (
                <p className="teacher-note">{t('announcement.publishHelp')}</p>
              )}
              {editor.row && <p className="teacher-note">{t('announcement.archiveHelp')}</p>}
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button className="check-button" type="submit" disabled={busy || blocked}>
                  {t(busy ? 'account.wait' : editor.row ? 'academic.save' : 'announcement.publish')}
                </button>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  onClick={close}
                >
                  {t('organization.cancel')}
                </button>
                {blocked && (
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy}
                    onClick={refresh}
                  >
                    {t('account.refresh')}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </dialog>
    </section>
  );
}
