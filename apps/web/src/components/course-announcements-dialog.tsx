'use client';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';

import { useCourseAnnouncements } from './use-course-announcements';

export function CourseAnnouncementsDialog({
  model,
}: {
  model: ReturnType<typeof useCourseAnnouncements>;
}) {
  const {
    t,
    busy,
    blocked,
    error,
    editor,
    draft,
    setDraft,
    dialog,
    first,
    close,
    refresh,
    submit,
    title,
  } = model;
  return (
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
                <WorkspaceCheckbox
                  label={t('announcement.visible')}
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
              <button className="institution-refresh" type="button" disabled={busy} onClick={close}>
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
  );
}
