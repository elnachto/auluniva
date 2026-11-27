'use client';
import { useSession } from './session-provider';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { can, type AccountSession } from '../lib/identity-client';
import {
  readCourses,
  createCourse,
  CourseAccessError,
  type CoursePage,
  type Course,
} from '../lib/course-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
import { courseCodePattern } from '../lib/course-code';

export function CourseCatalog({ studentSpace = false }: { studentSpace?: boolean }) {
  const { session: currentSession, loading: sessionLoading } = useSession();
  const { t } = useLocale();
  const [session, setSession] = useState<AccountSession | null>(null);
  const [page, setPage] = useState<CoursePage | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState({ name: '', code: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [created, setCreated] = useState<Course | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (sessionLoading) return;
    setSession(currentSession);
    const controller = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void (async () => {
      try {
        const current = currentSession;
        if (!current || controller.signal.aborted) return;
        const result = await readCourses(cursor, controller.signal);
        if (!controller.signal.aborted) {
          setSession(current);
          setPage(result);
          setUncertain(false);
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(errorKey(cause));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [cursor, attempt, currentSession, sessionLoading]);

  useEffect(() => {
    if (!loading && !session) {
      setDraft({ name: '', code: '', description: '' });
      setCreated(null);
    }
  }, [loading, session]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!can(session, 'course:create') || loading || busy || uncertain) return;
    setBusy(true);
    setError(null);
    setCreated(null);
    try {
      const course = await createCourse(draft);
      if (!mounted.current) return;
      setDraft({ name: '', code: '', description: '' });
      setCreated(course);
      setCursor(null);
      setAttempt((value) => value + 1);
    } catch (cause) {
      if (!mounted.current) return;
      if (cause instanceof CourseAccessError) {
        setSession(null);
        setPage(null);
      }
      const key = errorKey(cause);
      setError(key);
      if (key === 'error.unconfirmed') setUncertain(true);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <div aria-busy={loading || busy}>
      {loading && <p role="status">{t('course.loading')}</p>}
      {!loading && !session && !error && (
        <p>
          {t('course.login')} <Link href="/acceso">{t('account.enter')}</Link>
        </p>
      )}
      {!loading && session && (
        <div
          className={
            can(session, 'course:create')
              ? 'course-catalog-layout'
              : 'course-catalog-layout course-catalog-layout--reading'
          }
        >
          {can(session, 'course:create') && (
            <section className="course-create" aria-labelledby="create-course">
              <h2 id="create-course">{t('course.new')}</h2>
              <p className="course-helper">{t('course.newHelp')}</p>
              <form className="institution-form course-form" onSubmit={submit}>
                <div>
                  <label htmlFor="course-name">{t('course.name')}</label>
                  <input
                    id="course-name"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    minLength={2}
                    maxLength={160}
                    required
                    disabled={busy}
                  />
                </div>
                <div>
                  <label htmlFor="course-code">{t('course.code')}</label>
                  <input
                    id="course-code"
                    value={draft.code}
                    onChange={(event) => setDraft({ ...draft, code: event.target.value })}
                    minLength={2}
                    maxLength={40}
                    pattern={courseCodePattern}
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    disabled={busy}
                    aria-describedby="course-code-help"
                  />
                  <p id="course-code-help" className="course-helper">
                    {t('course.codePurpose')}
                  </p>
                  <details className="unit-code-guide">
                    <summary>{t('course.codeFormat')}</summary>
                    <p>{t('course.codeHelp')}</p>
                  </details>
                </div>
                <div>
                  <label htmlFor="course-description">{t('course.description')}</label>
                  <textarea
                    id="course-description"
                    rows={5}
                    maxLength={4000}
                    value={draft.description}
                    onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    disabled={busy}
                    aria-describedby="course-description-help"
                  />
                  <p className="course-helper" id="course-description-help">
                    {t('course.descriptionHelp')}
                  </p>
                </div>
                <button className="check-button" type="submit" disabled={busy || uncertain}>
                  {t(busy ? 'organization.saving' : 'course.create')}
                </button>
              </form>
            </section>
          )}
          <section className="course-list" aria-labelledby="saved-courses">
            <div className="course-list-heading">
              <h2 id="saved-courses">{t(studentSpace ? 'student.courses' : 'course.list')}</h2>
              <button
                className="institution-refresh"
                type="button"
                disabled={busy}
                onClick={() => setAttempt((value) => value + 1)}
              >
                {t('account.refresh')}
              </button>
            </div>
            {page?.courses.length === 0 && (
              <div className="course-empty">
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <path d="M5 8h12l3 4 3-4h12v24H23l-3 3-3-3H5Z" />
                  <path d="M20 12v23" />
                </svg>
                <h3>{t(studentSpace ? 'student.emptyCoursesTitle' : 'course.emptyTitle')}</h3>
                <p>
                  {t(
                    can(session, 'course:create')
                      ? 'course.emptyHelp'
                      : studentSpace
                        ? 'student.noCourses'
                        : 'teaching.noCourses',
                  )}
                </p>
                {can(session, 'course:create') && (
                  <button
                    type="button"
                    className="institution-refresh"
                    disabled={busy || uncertain}
                    onClick={() => document.getElementById('course-name')?.focus()}
                  >
                    {t('course.start')}
                  </button>
                )}
              </div>
            )}
            {page && page.courses.length > 0 && (
              <ul className="course-cards">
                {page.courses.map((course) => (
                  <li key={course.id}>
                    <div className="course-card-mark" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3Z" />
                        <path d="M12 7v14" />
                      </svg>
                    </div>
                    <div>
                      <h3>
                        <Link
                          href={
                            (studentSpace ? '/aula/cursos/' : '/administracion/cursos/') + course.id
                          }
                        >
                          {course.name}
                        </Link>
                      </h3>
                      <p>{t('course.codeValue', { code: course.code })}</p>
                      {course.description && (
                        <p className="course-card-description">{course.description}</p>
                      )}
                      <Link
                        className="course-open"
                        href={
                          (studentSpace ? '/aula/cursos/' : '/administracion/cursos/') + course.id
                        }
                      >
                        {t('course.open')} <span aria-hidden="true">↗</span>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {page && (cursor || page.nextCursor) && (
              <nav className="unit-pagination" aria-label={t('course.pages')}>
                <button
                  type="button"
                  className="institution-refresh"
                  disabled={busy || !cursor}
                  onClick={() => setCursor(null)}
                >
                  {t('course.first')}
                </button>
                <button
                  type="button"
                  className="institution-refresh"
                  disabled={busy || !page.nextCursor}
                  onClick={() => setCursor(page.nextCursor)}
                >
                  {t('course.next')}
                </button>
              </nav>
            )}
          </section>
        </div>
      )}
      {created && session && (
        <p className="course-feedback" role="status">
          {t('course.created', { name: created.name })}{' '}
          <Link href={'/administracion/cursos/' + created.id}>{t('course.open')}</Link>
        </p>
      )}
      {error && (
        <p className="status-message course-feedback" data-state="unavailable" role="alert">
          {t(error)} {!session && <Link href="/acceso">{t('account.loginLink')}</Link>}
        </p>
      )}
      {uncertain && session && <p>{t('course.checkBeforeRetry')}</p>}
    </div>
  );
}
