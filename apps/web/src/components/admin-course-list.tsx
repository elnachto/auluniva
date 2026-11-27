'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { readAcademicReferences, type AcademicReference } from '../lib/academics-client';
import { readCourses, type CoursePage } from '../lib/course-client';
import { can } from '../lib/identity-client';
import { errorKey } from '../lib/ui-error';
import { EmptyState } from './apertura';
import { useSession } from './session-provider';

export function AdminCourseList({ revision }: { revision: number }) {
  const { t } = useLocale();
  const { session } = useSession();
  const canFilterPeriods = !!session && can(session, 'offering:manage');
  const [periods, setPeriods] = useState<AcademicReference[]>([]);
  const [period, setPeriod] = useState('');
  const [after, setAfter] = useState<string | null>(null);
  const [page, setPage] = useState<CoursePage | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(() => {
    if (!canFilterPeriods) {
      setPeriods([]);
      return;
    }
    const abort = new AbortController();
    readAcademicReferences('periods', '', null, abort.signal)
      .then((r) => setPeriods(r.options))
      .catch(() => setPeriods([]));
    return () => abort.abort();
  }, [revision, canFilterPeriods]);
  useEffect(() => {
    const abort = new AbortController();
    readCourses(after, abort.signal, period || null)
      .then((r) => {
        if (!abort.signal.aborted) {
          setPage(r);
          setError(null);
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      });
    return () => abort.abort();
  }, [after, period, revision]);
  return (
    <section className="admin-course-list" aria-labelledby="admin-course-list-title">
      <div className="admin-section-heading">
        <h2 id="admin-course-list-title">{t('admin.courses.listTitle')}</h2>
        {canFilterPeriods && (
          <div className="institution-field">
            <label htmlFor="admin-course-period">{t('admin.courses.filterPeriod')}</label>
            <select
              id="admin-course-period"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setAfter(null);
              }}
            >
              <option value="">{t('admin.courses.allPeriods')}</option>
              <option value="none">{t('admin.courses.noPeriod')}</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      {!page && !error && <p role="status">{t('account.loading')}</p>}
      {page && !page.courses.length && (
        <EmptyState
          kind="material"
          title={t(period ? 'admin.courses.emptyFiltered' : 'admin.courses.empty')}
          description={t('admin.courses.emptyHelp')}
        />
      )}
      {page && page.courses.length > 0 && (
        <ul className="admin-course-rows">
          {page.courses.map((c) => (
            <li key={c.id}>
              <Link href={'/administracion/cursos/' + c.id}>
                <strong>{c.name}</strong>
                <span className="admin-course-code">{c.code.toUpperCase()}</span>
              </Link>
              <p>
                {[c.subjectName, c.periodName].filter(Boolean).join(' · ') ||
                  t('admin.courses.unlinked')}
              </p>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('admin.courses.pages')}>
          <button
            type="button"
            className="organization-text-button"
            disabled={!after}
            onClick={() => setAfter(null)}
          >
            {t('admin.pages.first')}
          </button>
          <button
            type="button"
            className="organization-text-button"
            disabled={!page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('admin.pages.next')}
          </button>
        </nav>
      )}
    </section>
  );
}
