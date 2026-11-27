'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { formatDateTime } from '../lib/format-date';
import { readStudentOwnGrades, type StudentOwnGrades } from '../lib/gradebook-client';
import { ActivityMark, ArrowLink, EmptyState, ProgressRing, VolumeObject } from './apertura';

export function StudentGradesView({ courseId }: { courseId: string }) {
  const { t, locale } = useLocale();
  const [data, setData] = useState<StudentOwnGrades | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void readStudentOwnGrades(courseId, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId]);

  if (loading) return <p role="status">{t('account.loading')}</p>;
  if (!data || data.items.length === 0) {
    return (
      <EmptyState
        kind="grade"
        title={t('gradebook.myAverage')}
        description={t('gradebook.myGradesEmpty')}
        action={
          <ArrowLink href="/aula/calendario" tone="brand">
            {t('studentHome.viewCalendar')}
          </ArrowLink>
        }
      />
    );
  }

  return (
    <div className="ap3-student-grades">
      <div className="ap3-student-grades-summary">
        <ProgressRing
          value={data.finalPercent ?? 0}
          tone="grade"
          size={84}
          strokeWidth={7}
          label={t('gradebook.myAverage')}
          detail={
            data.categories.length > 0
              ? data.categories.map((c) => `${c.name} ${c.weightPercent}%`).join(' · ')
              : undefined
          }
        />
        {data.finalPercent !== null ? (
          <VolumeObject kind="grade" size="sm" value={Math.round(data.finalPercent)} />
        ) : null}
      </div>

      <h2 className="ap3-student-grades-heading">{t('gradebook.myGradesTitle')}</h2>
      <ul className="ap3-journey-rows">
        {data.items.map((item) => (
          <li key={item.id} className="ap3-journey-row">
            <ActivityMark
              kind={item.source === 'quiz' ? 'quiz' : 'assignment'}
              label={t(item.source === 'quiz' ? 'calendar.sourceQuiz' : 'calendar.sourceAssignment')}
            />
            <div>
              <strong>{item.title}</strong>
              {item.cell.submittedAt ? (
                <span className="ap3-journey-meta">
                  {formatDateTime(item.cell.submittedAt, locale)}
                </span>
              ) : null}
            </div>
            <span className="ap3-gradebook-final">
              {item.cell.percent !== null
                ? `${item.cell.percent.toFixed(1)}%`
                : t('gradebook.pendingGrade')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
