'use client';
import { type CourseUnit } from '../lib/course-structure-client';
import { RichEditor } from './rich-editor';
import { ChoiceField } from './ui/choice-field';
import { useCourseUnits } from './use-course-units';
type UnitState = CourseUnit['state'];
export function CourseUnitsDialog({ model }: { model: ReturnType<typeof useCourseUnits> }) {
  const {
    t,
    dialog,
    editor,
    busy,
    blocked,
    close,
    submit,
    first,
    draft,
    setDraft,
    error,
    refresh,
  } = model;
  return (
    <dialog
      ref={dialog}
      className="workspace-dialog responsibility-dialog"
      aria-labelledby="learning-unit-editor"
      aria-describedby="learning-unit-editor-help"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {editor && (
        <>
          <div className="workspace-dialog-heading">
            <h2 id="learning-unit-editor">
              {t(editor.row ? 'learningUnit.edit' : 'learningUnit.new')}
            </h2>
            <button
              className="workspace-dialog-close"
              type="button"
              disabled={busy || blocked}
              aria-label={t('organization.close')}
              onClick={close}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <p id="learning-unit-editor-help" className="responsibility-context">
            {t('learningUnit.shared')}
          </p>
          <form className="institution-form" onSubmit={submit}>
            <div className="institution-field">
              <label htmlFor="learning-unit-name">{t('learningUnit.name')}</label>
              <input
                ref={first}
                id="learning-unit-name"
                required
                minLength={2}
                maxLength={160}
                value={draft.title}
                disabled={busy}
                onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))}
              />
            </div>
            <RichEditor
              id="learning-unit-content"
              label={t('learningUnit.content')}
              value={draft.content}
              format={draft.format}
              disabled={busy || blocked}
              onChange={(content, format) => setDraft((v) => ({ ...v, content, format }))}
            />
            <ChoiceField<UnitState>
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
            <p className="teacher-note">{t('learningUnit.stateHelp')}</p>
            {error && (
              <p className="status-message" data-state="unavailable" role="alert">
                {t(error)}
              </p>
            )}
            <div className="unit-form-actions">
              <button
                className="check-button"
                type="submit"
                disabled={busy || blocked || draft.content.length > 8000}
              >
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
