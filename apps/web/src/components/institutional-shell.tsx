'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { loginLocation, sessionExpiredEvent } from '../lib/session-navigation';
import { can, readAccountSession, type AccountSession } from '../lib/identity-client';
import { BrandLink } from './brand-link';
import { useLocale } from '../i18n/locale-provider';
import { useAppearance } from './appearance-provider';
import { useWorkspaceMotion } from './workspace-motion';
import { WorkspacePreferences } from './workspace-preferences';

export function InstitutionalShell({
  children,
  access = false,
}: {
  children: ReactNode;
  access?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const studentPreview = /^\/administracion\/cursos\/[^/]+\/vista-estudiante$/.test(pathname);
  const { locale, t } = useLocale();
  const { confirmed } = useAppearance();
  const motion = useWorkspaceMotion();
  const [session, setSession] = useState<AccountSession | null>(null);
  const [checking, setChecking] = useState(!access);
  const [redirecting, setRedirecting] = useState(false);
  const goLogin = useCallback(() => {
    setSession(null);
    setRedirecting(true);
    router.replace(loginLocation(pathname));
  }, [pathname, router]);
  useEffect(() => {
    if (access) {
      setSession(null);
      setChecking(false);
      setRedirecting(false);
      return;
    }
    const controller = new AbortController();
    setChecking(true);
    setRedirecting(false);
    const refresh = () => {
      if (document.visibilityState === 'visible')
        void readAccountSession(controller.signal)
          .then((value) => {
            if (!controller.signal.aborted) {
              if (value) {
                if (
                  (value.role === 'student' && !pathname.startsWith('/aula')) ||
                  (value.role !== 'student' && pathname.startsWith('/aula'))
                ) {
                  setSession(null);
                  setRedirecting(true);
                  router.replace(value.role === 'student' ? '/aula' : '/administracion');
                } else setSession(value);
              } else goLogin();
            }
          })
          .catch(() => {
            if (!controller.signal.aborted) setSession(null);
          })
          .finally(() => {
            if (!controller.signal.aborted) setChecking(false);
          });
    };
    window.addEventListener(sessionExpiredEvent, goLogin);
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.removeEventListener(sessionExpiredEvent, goLogin);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [access, pathname, goLogin]);
  useEffect(() => {
    if (access || !session) return;
    const timer = window.setTimeout(
      goLogin,
      Math.max(0, Date.parse(session.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [access, session, goLogin]);
  useEffect(() => {
    document.title = `${t(access ? (pathname.startsWith('/activar') ? 'activation.title' : 'account.loginTitle') : studentPreview ? 'course.studentView' : pathname.startsWith('/administracion/cursos') || pathname.startsWith('/aula/cursos') ? (pathname === '/administracion/cursos' || pathname === '/aula/cursos' ? 'course.title' : 'course.viewTitle') : pathname === '/administracion/planificacion' ? 'academic.title' : pathname === '/administracion/asignaturas' ? 'subject.title' : pathname === '/administracion/estudiantes' ? 'student.title' : pathname === '/administracion' || pathname === '/aula' ? 'home.title' : pathname === '/administracion/apariencia' ? 'appearance.title' : 'organization.title')} | Auluniva`;
  }, [locale, pathname, access, studentPreview, t]);

  return (
    <div
      className={`institutional-shell${access ? ' institutional-shell--access' : ''}`}
      data-motion={motion.moving ? 'on' : 'off'}
      data-visible={motion.visible}
    >
      {!access && (
        <aside className="workspace-sidebar" aria-label={t('nav.installation')}>
          <BrandLink
            href={
              access
                ? '/acceso'
                : studentPreview
                  ? pathname.replace('/vista-estudiante', '')
                  : session?.role === 'student'
                    ? '/aula'
                    : '/administracion'
            }
            label={t('nav.brand')}
          />
          {studentPreview && (
            <nav className="workspace-nav" aria-label={t('course.studentNavigation')}>
              <Link href={pathname.replace('/vista-estudiante', '')}>
                {t('course.exitPreview')}
              </Link>
            </nav>
          )}
          {!access && !studentPreview && session && (
            <nav className="workspace-nav" aria-label={t('nav.label')}>
              <Link
                href={session.role === 'student' ? '/aula' : '/administracion'}
                aria-current={
                  pathname === '/administracion' || pathname === '/aula' ? 'page' : undefined
                }
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 10 8-6 8 6v10H4Z" />
                  <path d="M9 20v-7h6v7" />
                </svg>
                {t('nav.home')}
              </Link>
              {can(session, 'subject:read') && (
                <Link
                  href="/administracion/asignaturas"
                  aria-current={pathname === '/administracion/asignaturas' ? 'page' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="4" y="3" width="16" height="18" rx="3" />
                    <path d="M8 8h8M8 12h8M8 16h5" />
                  </svg>
                  {t('subject.title')}
                </Link>
              )}
              {can(session, 'offering:read') && (
                <Link
                  href="/administracion/planificacion"
                  aria-current={pathname === '/administracion/planificacion' ? 'page' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="3" />
                    <path d="M7 3v4M17 3v4M3 11h18M7 15h3M14 15h3" />
                  </svg>
                  {t('academic.title')}
                </Link>
              )}
              {can(session, 'course:read') && (
                <Link
                  href={session.role === 'student' ? '/aula/cursos' : '/administracion/cursos'}
                  aria-current={
                    pathname.startsWith('/administracion/cursos') ||
                    pathname.startsWith('/aula/cursos')
                      ? 'page'
                      : undefined
                  }
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3Z" />
                    <path d="M12 7v14" />
                  </svg>
                  {t('course.title')}
                </Link>
              )}
              {can(session, 'student:read') && (
                <Link
                  href="/administracion/estudiantes"
                  aria-current={pathname === '/administracion/estudiantes' ? 'page' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="9" cy="7" r="3" />
                    <path d="M3 21v-4a6 6 0 0 1 12 0v4M17 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v2" />
                  </svg>
                  {t('student.title')}
                </Link>
              )}
              {can(session, 'organization:read') && (
                <Link
                  href="/administracion/organizacion"
                  aria-current={pathname === '/administracion/organizacion' ? 'page' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="8" width="7" height="12" rx="2" />
                    <rect x="14" y="4" width="7" height="16" rx="2" />
                    <path d="M6.5 12v1m0 3v1m11-9v1m0 3v1m0 3v1" />
                  </svg>
                  {t('nav.organization')}
                </Link>
              )}
              {can(session, 'appearance:read') && (
                <Link
                  href="/administracion/apariencia"
                  aria-current={pathname === '/administracion/apariencia' ? 'page' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <path d="M3 12h18M12 3v18" />
                    <circle cx="7.5" cy="7.5" r="1" />
                  </svg>
                  {t('appearance.title')}
                </Link>
              )}
            </nav>
          )}
          <Link className="workspace-project-link" href="/">
            {t('nav.about')} <span aria-hidden="true">↗</span>
          </Link>
        </aside>
      )}
      <div className="workspace-body">
        <header className="workspace-header">
          {access ? (
            <BrandLink href="/acceso" label={t('nav.brand')} />
          ) : (
            <div className="workspace-header-context">
              <p>{session?.institution.name ?? t('shell.space')}</p>
              <span className="workspace-role">
                {t(
                  studentPreview
                    ? 'course.studentView'
                    : !session
                      ? 'shell.access'
                      : session.role === 'student'
                        ? 'student.role'
                        : session.role === 'staff'
                          ? session.responsibilities.length
                            ? 'responsibility.staff'
                            : 'teaching.staff'
                          : 'shell.admin',
                )}
              </span>
            </div>
          )}
          <div className="workspace-tools">
            <WorkspacePreferences motion={motion} />
          </div>
        </header>
        <main key={pathname} id="main-content" className="workspace-main" tabIndex={-1}>
          {!confirmed && (
            <p className="workspace-theme-warning" role="status">
              {t('appearance.fallback')}
            </p>
          )}
          {checking || redirecting ? <p role="status">{t('account.loading')}</p> : children}
        </main>
        <footer className="workspace-footer">
          <span>{t('shell.free')}</span>
          {access && <Link href="/">{t('nav.about')}</Link>}
          <Link href="/licencia">{t('shell.license')}</Link>
        </footer>
      </div>
    </div>
  );
}
