'use client';
import { CourseEnrollmentsDialog } from './course-enrollments-dialog';
import { useCourseEnrollments } from './use-course-enrollments';
import { useState } from 'react';
import { CourseBulkEnrollment } from './course-bulk-enrollment';

export function CourseEnrollments({ courseId }: { courseId: string }) {
  const model = useCourseEnrollments({ courseId });
  const [bulk, setBulk] = useState(false);
  const {
    t,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    error,
    editor,
    active,
    saved,
    open,
  } = model;
  return (
    <section
      className="responsibility-panel teaching-course-panel"
      aria-labelledby="course-enrollment-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="course-enrollment-title">{t('enrollment.title')}</h2>
          <p>{t('enrollment.help')}</p>
        </div>
        <button
          id="course-enrollment-add"
          className="check-button"
          type="button"
          disabled={busy || loading || !page}
          onClick={(e) => open(e.currentTarget, null)}
        >
          {t('enrollment.add')}
        </button>
        <button
          className="organization-text-button"
          type="button"
          aria-expanded={bulk}
          aria-controls={'bulk-' + courseId}
          onClick={() => setBulk((v) => !v)}
        >
          {t('admin.bulk.open')}
        </button>
      </div>
      {saved && (
        <p className="institution-feedback" role="status">
          {t('enrollment.saved')}
        </p>
      )}
      {bulk && (
        <div id={'bulk-' + courseId}>
          <CourseBulkEnrollment courseId={courseId} onDone={() => setAttempt((v) => v + 1)} />
        </div>
      )}
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.enrollments.length && (
        <p className="responsibility-empty">{t('enrollment.empty')}</p>
      )}
      {page && !!page.enrollments.length && (
        <ul className="responsibility-list">
          {page.enrollments.map((r) => (
            <li key={r.id}>
              <div className="responsibility-person">
                <h3>{r.name}</h3>
                <p>{r.email}</p>
                <span className="responsibility-state">
                  {t(
                    !r.active
                      ? 'enrollment.inactive'
                      : r.effective
                        ? 'enrollment.active'
                        : 'enrollment.pending',
                  )}
                </span>
              </div>
              <div className="responsibility-actions">
                <button
                  id={'course-enrollment-edit-' + r.id}
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  aria-label={t('enrollment.editLabel', { name: r.name })}
                  onClick={(e) => open(e.currentTarget, r)}
                >
                  {t('enrollment.edit')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('enrollment.pages')}>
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
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      <CourseEnrollmentsDialog model={model} />
    </section>
  );
}
