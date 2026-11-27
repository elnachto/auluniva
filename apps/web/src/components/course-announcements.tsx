'use client';
import { RichContent } from './rich-content';

import { CourseAnnouncementsDialog } from './course-announcements-dialog';
import { useCourseAnnouncements } from './use-course-announcements';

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
  const model = useCourseAnnouncements({ courseId, mayManage, publishedOnly, onAccessLost, title });
  const {
    t,
    date,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    saved,
    setSaved,
    error,
    editor,
    managing,
    open,
  } = model;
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
                <RichContent value={a.body} format={a.format} />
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
      <CourseAnnouncementsDialog model={model} />
    </section>
  );
}
