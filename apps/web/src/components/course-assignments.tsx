'use client';
import type { MessageKey } from '../i18n/catalog';
import { type AssignmentState, type AssignmentUnit } from '../lib/assignment-client';
import { formatAssignmentDate } from '../lib/assignment-date';
import { ActivityMark } from './apertura/activity-mark';
import { AssignmentDetail } from './assignment-detail';
import { AssignmentResponses } from './assignment-responses';
import { ReceptionLabel, ScheduleSummary } from './assignment-schedule';
import { CourseAssignmentsDialog } from './course-assignments-dialog';
import { RichContent } from './rich-content';
import { useCourseAssignments } from './use-course-assignments';

const stateKeys: Record<AssignmentState, MessageKey> = {
  draft: 'assignment.draft',
  published: 'assignment.published',
  archived: 'assignment.archived',
};

export function CourseAssignments({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  title,
  unit,
  canWrite = false,
  mayReview = false,
  mayFeedback = false,
  mayGrade = false,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  title?: string;
  unit?: AssignmentUnit;
  canWrite?: boolean;
  mayReview?: boolean;
  mayFeedback?: boolean;
  mayGrade?: boolean;
}) {
  const model = useCourseAssignments({
    courseId,
    mayManage,
    publishedOnly,
    onAccessLost,
    title,
    unit,
    canWrite,
    mayReview,
    mayFeedback,
    mayGrade,
  });
  const {
    t,
    locale,
    id,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    blocked,
    saved,
    setSaved,
    error,
    editor,
    managing,
    Heading,
    ItemHeading,
    open,
  } = model;
  return (
    <section
      id={id('course-assignments')}
      className="responsibility-panel course-assignments"
      aria-labelledby={id('assignment-title')}
      aria-busy={loading || busy}
    >
      <div className="responsibility-heading">
        <div>
          <Heading id={id('assignment-title')}>{title ?? t('assignment.title')}</Heading>
          <p>{t('assignment.help')}</p>
        </div>
        {managing && (
          <button
            id={id('assignment-add')}
            className="check-button"
            type="button"
            disabled={loading || busy || blocked || !page}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('assignment.new')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.assignments.length && (
        <p className="responsibility-empty">
          {t(managing ? 'assignment.emptyManage' : 'assignment.empty')}
        </p>
      )}
      {page && !!page.assignments.length && (
        <ul className="responsibility-list course-message-list">
          {page.assignments.map((a) => (
            <li key={a.id}>
              <article className="course-message" aria-labelledby={id('assignment-' + a.id)}>
                <div className="course-message-meta">
                  <ActivityMark kind="assignment" label={t('aula.assignment.kind')} />
                  {managing && (
                    <span className="responsibility-state">{t(stateKeys[a.state])}</span>
                  )}
                  {a.unit && <span>{a.unit.title}</span>}
                  <ReceptionLabel assignment={a} />
                  {!a.schedule && (
                    <span>
                      {a.dueDate
                        ? t('assignment.dueValue', {
                            date: formatAssignmentDate(locale, a.dueDate),
                          })
                        : t('assignment.noDue')}
                    </span>
                  )}
                </div>
                {managing && a.unit && a.unit.state !== 'published' && (
                  <p className="teacher-note">{t('assignment.unitHidden')}</p>
                )}
                <ItemHeading id={id('assignment-' + a.id)}>{a.title}</ItemHeading>
                <RichContent value={a.instructions} format={a.format} />
                <ScheduleSummary value={a.schedule} />
                <AssignmentDetail assignment={a} />
              </article>
              {(canWrite || (mayReview && !publishedOnly)) && (
                <AssignmentResponses
                  courseId={courseId}
                  assignment={a}
                  canWrite={canWrite}
                  canReview={mayReview && !publishedOnly}
                  canFeedback={mayFeedback && !publishedOnly}
                  canGrade={mayGrade && !publishedOnly}
                  onAccessLost={onAccessLost}
                />
              )}{' '}
              {managing && (
                <div className="responsibility-actions">
                  <button
                    id={id('assignment-edit-' + a.id)}
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked}
                    aria-label={t('assignment.editLabel', { title: a.title })}
                    onClick={(e) => open(e.currentTarget, a)}
                  >
                    {t('assignment.editAction')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('assignment.pages')}>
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
          {t('assignment.saved')}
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
      {page && !!page.assignments.length && (
        <p className="teacher-note">{t('assignment.readingStage')}</p>
      )}
      <CourseAssignmentsDialog model={model} />
    </section>
  );
}
