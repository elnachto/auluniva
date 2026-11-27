'use client';
import { StudentAccountPicker } from './student-account-picker';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';
import { useCourseEnrollments } from './use-course-enrollments';

export function CourseEnrollmentsDialog({
  model,
}: {
  model: ReturnType<typeof useCourseEnrollments>;
}) {
  const {
    t,
    busy,
    error,
    editor,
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
                <WorkspaceCheckbox
                  label={t('enrollment.enabled')}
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
