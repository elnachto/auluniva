'use client';
import { TeachingAccountPicker } from './teaching-account-picker';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';
import { useCourseTeachingAccess } from './use-course-teaching-access';

export function CourseTeachingAccessDialog({
  model,
}: {
  model: ReturnType<typeof useCourseTeachingAccess>;
}) {
  const {
    t,
    busy,
    error,
    editor,
    edit,
    setEdit,
    announcements,
    setAnnouncements,
    assignments,
    setAssignments,
    structure,
    setStructure,
    review,
    setReview,
    feedback,
    setFeedback,
    grade,
    setGrade,
    active,
    setActive,
    blocked,
    accountId,
    setAccountId,
    dialog,
    close,
    submit,
  } = model;
  return (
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
                <WorkspaceCheckbox label={t('teaching.readPermission')} checked disabled />
                <span>{t('teaching.readPermission')}</span>
              </label>
              <label>
                <WorkspaceCheckbox
                  label={t('teaching.editPermission')}
                  checked={edit}
                  onChange={(e) => setEdit(e.target.checked)}
                />
                <span>{t('teaching.editPermission')}</span>
              </label>
              <label>
                <WorkspaceCheckbox
                  label={t('announcement.managePermission')}
                  checked={announcements}
                  onChange={(e) => setAnnouncements(e.target.checked)}
                />
                <span>{t('announcement.managePermission')}</span>
              </label>
              <label>
                <WorkspaceCheckbox
                  label={t('assignment.managePermission')}
                  checked={assignments}
                  onChange={(e) => setAssignments(e.target.checked)}
                />
                <span>{t('assignment.managePermission')}</span>
              </label>
              <label>
                <WorkspaceCheckbox
                  label={t('structure.permission')}
                  checked={structure}
                  onChange={(e) => setStructure(e.target.checked)}
                />
                <span>{t('structure.permission')}</span>
              </label>
              <label>
                <WorkspaceCheckbox
                  label={t('submission.reviewPermission')}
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
                <WorkspaceCheckbox
                  label={t('feedback.permission')}
                  checked={feedback}
                  disabled={!review}
                  onChange={(e) => setFeedback(e.target.checked)}
                />
                <span>{t('feedback.permission')}</span>
              </label>
              <label>
                <WorkspaceCheckbox
                  label={t('grade.permission')}
                  checked={grade}
                  disabled={!review}
                  onChange={(e) => setGrade(e.target.checked)}
                />
                <span>{t('grade.permission')}</span>
              </label>
            </fieldset>
            {editor.row && (
              <label className="workspace-check">
                <WorkspaceCheckbox
                  label={t('responsibility.active')}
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
              <button className="institution-refresh" type="button" disabled={busy} onClick={close}>
                {t('organization.cancel')}
              </button>
            </div>
          </form>
        </>
      )}
    </dialog>
  );
}
