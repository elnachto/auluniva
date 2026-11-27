'use client';
import Link from 'next/link';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import type { ActivityKind, AdminSummary } from '../lib/admin-summary-client';
import { formatDateTime } from '../lib/format-date';

const label: Record<ActivityKind, MessageKey> = {
  'course.created': 'admin.home.activity.courseCreated',
  'student.activated': 'admin.home.activity.studentActivated',
  'teacher.activated': 'admin.home.activity.teacherActivated',
  'enrollment.created': 'admin.home.activity.enrollment',
  'submission.submitted': 'admin.home.activity.submission',
  'grade.published': 'admin.home.activity.grade',
};

export function AdminActivity({ items }: { items: AdminSummary['activity'] }) {
  const { t, locale } = useLocale();
  return (
    <section className="admin-activity" aria-labelledby="admin-activity-title">
      <h2 id="admin-activity-title">{t('admin.home.activityTitle')}</h2>
      {!items.length ? (
        <p>{t('admin.home.activityEmpty')}</p>
      ) : (
        <ol className="admin-activity-list">
          {items.map((a, index) => {
            const text = t(label[a.kind], { name: a.subject, course: a.courseName ?? '' });
            return (
              <li key={a.kind + a.at + index} data-kind={a.kind}>
                {a.courseId ? (
                  <Link href={'/administracion/cursos/' + a.courseId}>{text}</Link>
                ) : (
                  <span>{text}</span>
                )}
                <time dateTime={a.at}>{formatDateTime(a.at, locale)}</time>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
