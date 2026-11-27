'use client';
import { type AssignmentState } from '../lib/assignment-client';
import { AssignmentScheduleFields } from './assignment-schedule';
import { AssignmentUnitPicker } from './assignment-unit-picker';
import { ChoiceField } from './ui/choice-field';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';

import { useCourseAssignments } from './use-course-assignments';

export function CourseAssignmentsDialog({
  model,
}: {
  model: ReturnType<typeof useCourseAssignments>;
}) {
  const {
    t,
    id,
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
    courseId,
    title,
    unit,
  } = model;
  return (
    <dialog
      ref={dialog}
      className="workspace-dialog responsibility-dialog"
      aria-labelledby={id('assignment-editor')}
      aria-describedby={id('assignment-editor-help')}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {editor && (
        <>
          <div className="workspace-dialog-heading">
            <h2 id={id('assignment-editor')}>
              {t(editor.row ? 'assignment.edit' : 'assignment.new')}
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
          <p id={id('assignment-editor-help')} className="responsibility-context">
            {t('assignment.shared')}
          </p>
          <form className="institution-form" onSubmit={submit}>
            <div className="institution-field">
              <label htmlFor={id('assignment-name')}>{t('assignment.subject')}</label>
              <input
                ref={first}
                id={id('assignment-name')}
                required
                minLength={2}
                maxLength={160}
                value={draft.title}
                disabled={busy}
                onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))}
              />
            </div>
            <div className="institution-field">
              <label htmlFor={id('assignment-instructions')}>{t('assignment.instructions')}</label>
              <textarea
                id={id('assignment-instructions')}
                rows={6}
                required
                maxLength={8000}
                value={draft.instructions}
                disabled={busy}
                onChange={(e) => setDraft((v) => ({ ...v, instructions: e.target.value }))}
              />
            </div>
            {!draft.timing.enabled && (
              <>
                <div className="institution-field">
                  <label htmlFor={id('assignment-due')}>{t('assignment.due')}</label>
                  <input
                    id={id('assignment-due')}
                    type="date"
                    min="0001-01-01"
                    max="9999-12-31"
                    value={draft.dueDate}
                    disabled={busy}
                    aria-describedby={id('assignment-due-help')}
                    onChange={(e) => setDraft((v) => ({ ...v, dueDate: e.target.value }))}
                  />
                  <p className="field-help" id={id('assignment-due-help')}>
                    {t('assignment.dateHelp')}
                  </p>
                </div>
              </>
            )}
            <AssignmentScheduleFields
              value={draft.timing}
              disabled={busy || blocked}
              id={id('schedule')}
              onChange={(timing) => setDraft((v) => ({ ...v, timing }))}
            />
            <fieldset className="workspace-checks" disabled={busy || blocked}>
              <legend>{t('assignment.reception')}</legend>
              <label>
                <WorkspaceCheckbox
                  label={t('assignment.acceptResponses')}
                  checked={draft.acceptingResponses}
                  onChange={(e) =>
                    setDraft((v) => ({ ...v, acceptingResponses: e.target.checked }))
                  }
                />
                <span>{t('assignment.acceptResponses')}</span>
              </label>
              <p className="teacher-note">{t('assignment.receptionHelp')}</p>
            </fieldset>
            <AssignmentUnitPicker
              courseId={courseId}
              value={draft.unit}
              disabled={busy || blocked}
              onChange={(unit) => setDraft((v) => ({ ...v, unit }))}
            />
            <ChoiceField<AssignmentState>
              label={t('assignment.state')}
              value={draft.state}
              options={[
                { value: 'draft', label: t('assignment.draft') },
                { value: 'published', label: t('assignment.published') },
                ...(editor.row
                  ? [{ value: 'archived' as const, label: t('assignment.archived') }]
                  : []),
              ]}
              disabled={busy}
              onChange={(state) => setDraft((v) => ({ ...v, state }))}
            />
            <p className="teacher-note">{t('assignment.stateHelp')}</p>
            {error && (
              <p className="status-message" data-state="unavailable" role="alert">
                {t(error)}
              </p>
            )}
            <div className="unit-form-actions">
              <button className="check-button" type="submit" disabled={busy || blocked}>
                {t(
                  busy
                    ? 'account.wait'
                    : draft.state === 'published'
                      ? 'assignment.publish'
                      : draft.state === 'archived'
                        ? 'assignment.archive'
                        : 'assignment.saveDraft',
                )}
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
