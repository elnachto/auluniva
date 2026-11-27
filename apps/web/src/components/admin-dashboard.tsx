'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { percent, readAdminSummary, type AdminSummary } from '../lib/admin-summary-client';
import type { AccountSession } from '../lib/identity-client';
import { errorKey } from '../lib/ui-error';
import { AdminActivity } from './admin-activity';
import { ArrowLink, PageHeading, ProgressRing, VolumeObject } from './apertura';

export function AdminDashboard({ session }: { session: AccountSession }) {
  const { t } = useLocale();
  const [data, setData] = useState<AdminSummary | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    readAdminSummary(abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setData(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      });
    return () => abort.abort();
  }, []);
  const first = session.user.name.trim().split(/\s+/)[0];
  const totals = data?.totals;
  const graded = totals ? totals.submitted - totals.ungraded : 0;
  const maxStudents = Math.max(1, ...(data?.courses.map((c) => c.students) ?? [0]));
  return (
    <div className="admin-page admin-dashboard">
      <PageHeading
        humanAccent={t('admin.home.hello', { name: first })}
        primary={t('admin.home.title')}
        secondary={
          totals
            ? totals.ungraded > 0
              ? t('admin.home.pending', { count: totals.ungraded })
              : t('admin.home.allGraded')
            : undefined
        }
        lead={t('admin.home.lead', { institution: session.institution.name })}
        aside={
          totals && totals.submitted > 0 ? (
            <ProgressRing
              value={percent(graded, totals.submitted)}
              label={t('admin.home.gradedRing')}
              detail={t('admin.home.gradedDetail', { graded, total: totals.submitted })}
              size={150}
              strokeWidth={12}
            />
          ) : (
            <VolumeObject kind="grade" size="lg" />
          )
        }
      />
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      {!data && !error && <p role="status">{t('account.loading')}</p>}
      {totals && (
        <dl className="admin-metrics">
          <div>
            <dt>{t('admin.home.metricCourses')}</dt>
            <dd>
              <strong>{totals.activeCourses}</strong>
              <span>{t('admin.home.metricCoursesDetail', { total: totals.courses })}</span>
            </dd>
          </div>
          <div>
            <dt>{t('admin.home.metricStudents')}</dt>
            <dd>
              <strong>{totals.students}</strong>
              <span>{t('admin.home.metricActivated', { count: totals.studentsActivated })}</span>
            </dd>
          </div>
          <div>
            <dt>{t('admin.home.metricTeachers')}</dt>
            <dd>
              <strong>{totals.teachers}</strong>
              <span>{t('admin.home.metricActivated', { count: totals.teachersActivated })}</span>
            </dd>
          </div>
          <div>
            <dt>{t('admin.home.metricUngraded')}</dt>
            <dd>
              <strong>{totals.ungraded}</strong>
              <span>{t('admin.home.metricUngradedDetail', { total: totals.submitted })}</span>
            </dd>
          </div>
        </dl>
      )}
      {data && (
        <div className="admin-columns">
          <section className="admin-course-bars" aria-labelledby="admin-course-bars-title">
            <h2 id="admin-course-bars-title">{t('admin.home.coursesTitle')}</h2>
            {!data.courses.length ? (
              <p>{t('admin.courses.empty')}</p>
            ) : (
              <ul>
                {data.courses.map((c) => (
                  <li key={c.id}>
                    <Link href={'/administracion/cursos/' + c.id}>{c.name}</Link>
                    <div
                      className="admin-bar"
                      role="img"
                      aria-label={t('admin.home.barLabel', {
                        students: c.students,
                        ungraded: c.ungraded,
                      })}
                    >
                      <span style={{ inlineSize: `${(c.students / maxStudents) * 100}%` }} />
                    </div>
                    <p>
                      {t('admin.home.barDetail', { students: c.students, ungraded: c.ungraded })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <AdminActivity items={data.activity} />
        </div>
      )}
      <nav className="admin-shortcuts" aria-label={t('admin.home.shortcuts')}>
        <ArrowLink href="/administracion/docentes">{t('admin.teachers.metaTitle')}</ArrowLink>
        <ArrowLink href="/administracion/estudiantes">{t('student.title')}</ArrowLink>
        <ArrowLink href="/administracion/cursos">{t('course.title')}</ArrowLink>
        <ArrowLink href="/administracion/asignaturas">{t('subject.title')}</ArrowLink>
      </nav>
    </div>
  );
}
