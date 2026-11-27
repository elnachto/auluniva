'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { loginLocation, sessionExpiredEvent } from '../lib/session-navigation';
import { can, signOut } from '../lib/identity-client';
import { shellSessionState } from '../lib/shell-session';
import { BrandLink } from './brand-link';
import { useLocale } from '../i18n/locale-provider';
import { useAppearance } from './appearance-provider';
import { useSession } from './session-provider';
import { useWorkspaceMotion } from './workspace-motion';
import { WorkspacePreferences } from './workspace-preferences';
import { NotificationsBell } from './notifications-bell';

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
  const { session, loading, error } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const mobileMenuRef = useRef<HTMLDetailsElement | null>(null);

  const decision = shellSessionState({
    access,
    pathname,
    loading,
    role: session?.role ?? null,
    hasSession: session !== null,
    hasError: error !== null,
  });

  const goLogin = useCallback(() => {
    router.replace(loginLocation(pathname));
  }, [pathname, router]);

  useEffect(() => {
    if (access) return;
    window.addEventListener(sessionExpiredEvent, goLogin);
    return () => {
      window.removeEventListener(sessionExpiredEvent, goLogin);
    };
  }, [access, goLogin]);

  useEffect(() => {
    if (decision.redirectTo) {
      router.replace(decision.redirectTo);
    }
  }, [decision.redirectTo, router]);

  useEffect(() => {
    if (mobileMenuRef.current) {
      mobileMenuRef.current.open = false;
    }
  }, [pathname]);

  useEffect(() => {
    document.title = `${t(
      access
        ? pathname.startsWith('/activar')
          ? 'activation.title'
          : 'account.loginTitle'
        : studentPreview
          ? 'course.studentView'
          : pathname.endsWith('/calendario')
            ? 'calendar.title'
            : pathname.startsWith('/administracion/cursos') || pathname.startsWith('/aula/cursos')
              ? pathname === '/administracion/cursos' || pathname === '/aula/cursos'
                ? 'course.title'
                : 'course.viewTitle'
              : pathname === '/administracion/planificacion'
                ? 'academic.title'
                : pathname === '/administracion/asignaturas'
                  ? 'subject.title'
                  : pathname === '/administracion/estudiantes'
                    ? 'student.title'
                    : pathname === '/administracion/docentes'
                      ? 'admin.teachers.metaTitle'
                      : pathname === '/administracion' || pathname === '/aula'
                        ? 'home.title'
                        : pathname === '/administracion/apariencia'
                          ? 'appearance.title'
                          : pathname === '/cuenta'
                            ? 'admin.password.pageTitle'
                            : 'organization.title',
    )} | Auluniva`;
  }, [locale, pathname, access, studentPreview, t]);

  const handleLogout = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } catch {
    } finally {
      setSigningOut(false);
      router.replace('/acceso');
    }
  }, [router, signingOut]);

  const calendarHref = session?.role === 'student' ? '/aula/calendario' : '/administracion/calendario';

  const navItems =
    !access && !studentPreview && session ? (
      <nav className="workspace-nav" aria-label={t('nav.label')}>
        <Link
          href={session.role === 'student' ? '/aula' : '/administracion'}
          aria-current={pathname === '/administracion' || pathname === '/aula' ? 'page' : undefined}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m4 10 8-6 8 6v10H4Z" />
            <path d="M9 20v-7h6v7" />
          </svg>
          {t('nav.home')}
        </Link>
        {can(session, 'course:read') && (
          <Link
            href={session.role === 'student' ? '/aula/cursos' : '/administracion/cursos'}
            aria-current={
              pathname.startsWith('/administracion/cursos') || pathname.startsWith('/aula/cursos')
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
        {can(session, 'course:read') && (
          <Link
            href={calendarHref}
            aria-current={pathname === calendarHref ? 'page' : undefined}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M8 3v4M16 3v4M3 10h18" />
            </svg>
            {t('calendar.title')}
          </Link>
        )}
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
        {can(session, 'teaching:manage') && (
          <Link
            href="/administracion/docentes"
            aria-current={pathname === '/administracion/docentes' ? 'page' : undefined}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="18" height="12" rx="3" />
              <path d="M7 8h7M7 11h4M12 15v3M8 21l4-3 4 3" />
            </svg>
            {t('admin.teachers.metaTitle')}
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
    ) : null;

  const brandHref = access
    ? '/acceso'
    : studentPreview
      ? pathname.replace('/vista-estudiante', '')
      : session?.role === 'student'
        ? '/aula'
        : '/administracion';

  return (
    <div
      className={`institutional-shell${access ? ' institutional-shell--access' : ''}${session?.role === 'student' ? ' institutional-shell--student' : ''}`}
      data-motion={motion.moving ? 'on' : 'off'}
      data-visible={motion.visible}
    >
      {!access && (
        <aside className="workspace-sidebar" aria-label={t('nav.installation')}>
          <div className="workspace-sidebar-top">
            <BrandLink href={brandHref} label={t('nav.brand')} />
            <details ref={mobileMenuRef} className="workspace-mobile-menu">
              <summary className="workspace-mobile-menu-trigger">{t('shell.menu')}</summary>
              <div className="workspace-mobile-menu-panel">
                {studentPreview ? (
                  <nav className="workspace-nav" aria-label={t('course.studentNavigation')}>
                    <Link href={pathname.replace('/vista-estudiante', '')}>
                      {t('course.exitPreview')}
                    </Link>
                  </nav>
                ) : (
                  navItems
                )}
                {session ? (
                  <div className="workspace-mobile-account">
                    <Link
                      className="workspace-account-name"
                      href="/cuenta"
                      aria-label={t('admin.password.accountLink', { name: session.user.name })}
                    >
                      {session.user.name}
                    </Link>
                    <button
                      type="button"
                      className="workspace-logout-btn"
                      disabled={signingOut}
                      onClick={() => void handleLogout()}
                    >
                      {signingOut ? t('shell.loggingOut') : t('shell.logout')}
                    </button>
                  </div>
                ) : null}
                <Link className="workspace-project-link" href="/">
                  {t('nav.about')} <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </details>
          </div>
          <div className="workspace-sidebar-desktop">
            {studentPreview && (
              <nav className="workspace-nav" aria-label={t('course.studentNavigation')}>
                <Link href={pathname.replace('/vista-estudiante', '')}>
                  {t('course.exitPreview')}
                </Link>
              </nav>
            )}
            {navItems}
            <Link className="workspace-project-link" href="/">
              {t('nav.about')} <span aria-hidden="true">↗</span>
            </Link>
          </div>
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
            {!access && session ? (
              <div className="workspace-header-account" aria-label={t('shell.account')}>
                <NotificationsBell />
                <Link
                  className="workspace-account-name"
                  href="/cuenta"
                  aria-label={t('admin.password.accountLink', { name: session.user.name })}
                >
                  {session.user.name}
                </Link>
                <button
                  type="button"
                  className="workspace-logout-btn"
                  disabled={signingOut}
                  onClick={() => void handleLogout()}
                >
                  {signingOut ? t('shell.loggingOut') : t('shell.logout')}
                </button>
              </div>
            ) : null}
            <WorkspacePreferences motion={motion} />
          </div>
        </header>
        <main key={pathname} id="main-content" className="workspace-main" tabIndex={-1}>
          {!confirmed && (
            <p className="workspace-theme-warning" role="status">
              {t('appearance.fallback')}
            </p>
          )}
          {decision.checking || decision.redirectTo ? (
            <p role="status">{t('account.loading')}</p>
          ) : (
            children
          )}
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
