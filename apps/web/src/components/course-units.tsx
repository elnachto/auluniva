'use client';
import type { MessageKey } from '../i18n/catalog';
import { type CourseUnit } from '../lib/course-structure-client';
import { CourseAssignments } from './course-assignments';
import { CourseUnitsDialog } from './course-units-dialog';
import { RichContent } from './rich-content';
import { useCourseUnits } from './use-course-units';
type UnitState = CourseUnit['state'];
const stateKeys: Record<UnitState, MessageKey> = {
  draft: 'assignment.draft',
  published: 'assignment.published',
  archived: 'assignment.archived',
};
export function CourseUnits({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  view,
  title,
  mayManageAssignments,
  canWrite = false,
  mayReview = false,
  mayFeedback = false,
  mayGrade = false,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  view: 'list' | 'cards';
  title: string;
  mayManageAssignments: boolean;
  canWrite?: boolean;
  mayReview?: boolean;
  mayFeedback?: boolean;
  mayGrade?: boolean;
}) {
  const model = useCourseUnits({
    courseId,
    mayManage,
    publishedOnly,
    onAccessLost,
    view,
    title,
    mayManageAssignments,
    canWrite,
    mayReview,
    mayFeedback,
    mayGrade,
  });
  const {
    t,
    selectedUnit,
    setSelectedUnit,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    blocked,
    setBlocked,
    saved,
    setSaved,
    error,
    editor,
    managing,
    open,
    move,
  } = model;
  return (
    <section
      id="course-learning-units"
      className="responsibility-panel course-learning-units"
      aria-labelledby="learning-unit-title"
      aria-busy={loading || busy}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="learning-unit-title">{title}</h2>
          <p>{t(publishedOnly ? 'classroom.unitIntro' : 'learningUnit.help')}</p>
        </div>
        {managing && (
          <button
            id="learning-unit-add"
            className="check-button"
            type="button"
            disabled={loading || busy || blocked || !page}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('learningUnit.new')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.units.length && (
        <p className="responsibility-empty">
          {t(managing ? 'learningUnit.emptyManage' : 'learningUnit.empty')}
        </p>
      )}
      {page && !!page.units.length && (
        <ul
          className="responsibility-list course-message-list course-unit-list"
          data-view={view}
          data-open={!!selectedUnit}
        >
          {page.units.map((a) => (
            <li key={a.id} data-expanded={selectedUnit === a.id}>
              <article className="course-message" aria-labelledby={'learning-unit-' + a.id}>
                {managing && (
                  <div className="course-message-meta">
                    <span className="responsibility-state">{t(stateKeys[a.state])}</span>
                  </div>
                )}
                <h3 id={'learning-unit-' + a.id}>{a.title}</h3>
                <RichContent value={a.content} format={a.format} />
              </article>
              <button
                className="institution-refresh"
                type="button"
                disabled={busy || blocked}
                aria-expanded={selectedUnit === a.id}
                aria-controls={'learning-unit-tasks-' + a.id}
                aria-label={t('learningUnit.tasksLabel', { title: a.title })}
                onClick={() => setSelectedUnit((v) => (v === a.id ? null : a.id))}
              >
                {t(selectedUnit === a.id ? 'learningUnit.closeTasks' : 'learningUnit.tasks')}
              </button>
              {managing && (
                <div className="responsibility-actions">
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked || !a.canMoveUp}
                    aria-label={t('structure.upLabel', { name: a.title })}
                    onClick={() => void move(a, 'up')}
                  >
                    {t('structure.up')}
                  </button>
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked || !a.canMoveDown}
                    aria-label={t('structure.downLabel', { name: a.title })}
                    onClick={() => void move(a, 'down')}
                  >
                    {t('structure.down')}
                  </button>
                  <button
                    id={'learning-unit-edit-' + a.id}
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked}
                    aria-label={t('learningUnit.editLabel', { title: a.title })}
                    onClick={(e) => open(e.currentTarget, a)}
                  >
                    {t('assignment.editAction')}
                  </button>
                </div>
              )}
              <div id={'learning-unit-tasks-' + a.id} className="course-unit-tasks">
                {selectedUnit === a.id && (
                  <CourseAssignments
                    mayGrade={mayGrade}
                    mayFeedback={mayFeedback}
                    canWrite={canWrite}
                    mayReview={mayReview}
                    key={a.id}
                    courseId={courseId}
                    unit={a}
                    title={t('learningUnit.tasksTitle', { title: a.title })}
                    mayManage={mayManageAssignments}
                    publishedOnly={publishedOnly}
                    onAccessLost={onAccessLost}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('learningUnit.pages')}>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !after}
            onClick={() => {
              setSelectedUnit(null);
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
              setSelectedUnit(null);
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
          {t('learningUnit.saved')}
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
          setSelectedUnit(null);
          setBlocked(false);
          setAttempt((v) => v + 1);
          setSaved(false);
        }}
      >
        {t('account.refresh')}
      </button>
      {page && !!page.units.length && <p className="teacher-note">{t('learningUnit.scope')}</p>}
      <CourseUnitsDialog model={model} />
    </section>
  );
}
