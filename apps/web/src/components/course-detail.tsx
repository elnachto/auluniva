'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { readCourse, type Course } from '../lib/course-client';
import { type AccountSession } from '../lib/identity-client';
import { errorKey } from '../lib/ui-error';
import { CourseManagement } from './course-management';
import { CourseWorkspace } from './course-workspace';
import { useSession } from './session-provider';

export function CourseDetail({
  id,
  studentPreview = false,
  studentAccess = false,
}: {
  id: string;
  studentPreview?: boolean;
  studentAccess?: boolean;
}) {
  const { session: currentSession, loading: sessionLoading } = useSession();
  const { t } = useLocale();
  const [course, setCourse] = useState<Course | null>(null);
  const [session, setSession] = useState<AccountSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<MessageKey | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (sessionLoading) return;
    setSession(currentSession);
    const controller = new AbortController();
    setLoading(true);
    setCourse(null);
    setError(null);
    void (async () => {
      try {
        const current = currentSession;
        if (!current || controller.signal.aborted) return;
        const result = await readCourse(id, studentPreview, controller.signal);
        if (!controller.signal.aborted) {
          setSession(current);
          setCourse(result);
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(errorKey(cause));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [id, studentPreview, attempt, currentSession, sessionLoading]);

  if (loading) return <p role="status">{t('course.loading')}</p>;
  if (error)
    return (
      <div className="course-error">
        <h1>{t('course.viewTitle')}</h1>
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
        {error === 'error.access' && <Link href="/acceso">{t('account.loginLink')}</Link>}
        <Link href={studentAccess ? '/aula/cursos' : '/administracion/cursos'}>
          {t('course.back')}
        </Link>
        <button
          className="institution-refresh"
          type="button"
          onClick={() => setAttempt((value) => value + 1)}
        >
          {t('account.refresh')}
        </button>
      </div>
    );
  if (!session || !course)
    return (
      <p>
        {t('course.login')} <Link href="/acceso">{t('account.loginLink')}</Link>
      </p>
    );
  const url = '/administracion/cursos/' + course.id;
  const reading = studentPreview || studentAccess;
  return (
    <div className={reading ? 'course-room course-room--student' : 'course-room'}>
      {studentPreview ? (
        <div className="student-preview-notice">
          <p>{t('course.previewNotice')}</p>
          <Link href={url}>{t('course.exitPreview')}</Link>
        </div>
      ) : (
        <Link
          className="course-back"
          href={studentAccess ? '/aula/cursos' : '/administracion/cursos'}
        >
          ← {t('course.back')}
        </Link>
      )}
      <header className="course-heading">
        {!reading && (
          <div className="course-heading-symbol" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <path d="M6 10h14l4 4 4-4h14v28H28l-4 4-4-4H6Z" />
              <path d="M24 14v28" />
            </svg>
          </div>
        )}
        <div>
          <h1>{course.name}</h1>
          <p>{t('course.codeValue', { code: course.code })}</p>
        </div>
      </header>

      {reading ? (
        <CourseWorkspace
          course={course}
          reading={reading}
          canWrite={
            studentAccess &&
            session.role === 'student' &&
            session.permissions.includes('submission:write')
          }
          onAccessLost={() => {
            setCourse(null);
            setAttempt((v) => v + 1);
          }}
        />
      ) : (
        <CourseManagement
          course={course}
          session={session}
          onSaved={setCourse}
          onRefresh={() => {
            setCourse(null);
            setAttempt((v) => v + 1);
          }}
          onAccessLost={() => {
            setCourse(null);
            setAttempt((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}
