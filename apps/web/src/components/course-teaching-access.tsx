'use client';
import { CourseTeachingAccessDialog } from './course-teaching-access-dialog';
import { useCourseTeachingAccess } from './use-course-teaching-access';
import { templateLabel } from './teaching-template-picker';
import { templateOf } from '../lib/teaching-templates';

export function CourseTeachingAccess({ courseId }: { courseId: string }) {
  const model = useCourseTeachingAccess({ courseId });
  const {
    t,
    page,
    after,
    setAfter,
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
      aria-labelledby="course-teaching-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="course-teaching-title">{t('teaching.team')}</h2>
          <p>{t('teaching.teamHelp')}</p>
        </div>
        <button
          id="course-teaching-add"
          className="check-button"
          type="button"
          disabled={busy || loading || !page}
          onClick={(e) => open(e.currentTarget, null)}
        >
          {t('teaching.assign')}
        </button>
      </div>
      {saved && (
        <p className="institution-feedback" role="status">
          {t('teaching.saved')}
        </p>
      )}
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.grants.length && <p className="responsibility-empty">{t('teaching.empty')}</p>}
      {page && !!page.grants.length && (
        <ul className="responsibility-list">
          {page.grants.map((r) => (
            <li key={r.id}>
              <div className="responsibility-person">
                <h3>{r.name}</h3>
                <p>{r.email}</p>
                <p>
                  {t('admin.template.current', {
                    template: t(
                      templateOf(r.capabilities)
                        ? templateLabel[templateOf(r.capabilities)!]
                        : 'admin.template.custom',
                    ),
                  })}
                </p>
                <span className="responsibility-state">
                  {t(
                    !r.active
                      ? 'teaching.revoked'
                      : r.effective
                        ? 'teaching.effective'
                        : r.pending
                          ? 'admin.template.pending'
                          : 'teaching.unavailableAccount',
                  )}
                </span>
              </div>
              <div className="responsibility-actions">
                <button
                  id={'course-teaching-edit-' + r.id}
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  aria-label={t('teaching.permissionsLabel', { name: r.name })}
                  onClick={(e) => open(e.currentTarget, r)}
                >
                  {t('responsibility.permissions')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('teaching.pages')}>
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
      <CourseTeachingAccessDialog model={model} />
    </section>
  );
}
