'use client';
import { formatDeadline } from '@auluniva/scheduling';

import Link from 'next/link';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { can, type AccountSession } from '../lib/identity-client';
import { readCourseOverview, type CourseOverview } from '../lib/course-client';
import { formatAssignmentDate } from '../lib/assignment-date';
import {
  defaultHomePreferences,
  homePreferenceKey,
  parseHomePreferences,
  type HomePreferences,
} from '../lib/home-preferences';
import { errorKey } from '../lib/ui-error';
import { ChoiceField } from './ui/choice-field';
import { StudentHome } from './student-home';

interface Props {
  session: AccountSession;
  busy: boolean;
  onRefresh: () => void;
  onLogout: () => void;
}
const shortcuts = [
  {
    permission: 'offering:read',
    href: '/administracion/planificacion',
    title: 'academic.title',
    help: 'academic.homeHelp',
  },
  {
    permission: 'subject:read',
    href: '/administracion/asignaturas',
    title: 'subject.title',
    help: 'subject.homeHelp',
  },
  {
    permission: 'student:read',
    href: '/administracion/estudiantes',
    title: 'student.title',
    help: 'student.help',
  },
  {
    permission: 'organization:read',
    href: '/administracion/organizacion',
    title: 'nav.organization',
    help: 'home.organizationHelp',
  },
  {
    permission: 'appearance:read',
    href: '/administracion/apariencia',
    title: 'appearance.title',
    help: 'home.appearanceHelp',
  },
] as const;

export function PersonalHome({ session, busy, onRefresh, onLogout }: Props) {
  if (session.role === 'student') {
    return <StudentHome session={session} />;
  }
  return <StaffPersonalHome session={session} busy={busy} onRefresh={onRefresh} onLogout={onLogout} />;
}

function StaffPersonalHome({ session, busy, onRefresh, onLogout }: Props) {
  const { t, locale } = useLocale(),
    prefix = useId();
  const [preferences, setPreferences] = useState<HomePreferences>(defaultHomePreferences);
  const [ready, setReady] = useState(false),
    [storageFailed, setStorageFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState<{
    q: string;
    sort: 'name' | 'code';
    after: string | null;
    favoriteOnly: boolean;
  }>({ q: '', sort: 'name', after: null, favoriteOnly: false });
  const [page, setPage] = useState<CourseOverview | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<MessageKey | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [displayOpen, setDisplayOpen] = useState(false);
  const courseAccess = can(session, 'course:read'),
    student = session.role === 'student';
  const courseHome = student ? '/aula/cursos' : '/administracion/cursos';
  const storageKey = homePreferenceKey(session.institution.id, session.user.id);
  const favorites = query.favoriteOnly ? preferences.favorites.join(',') : null;
  useEffect(() => {
    try {
      setPreferences(parseHomePreferences(localStorage.getItem(storageKey)));
    } catch {
      setStorageFailed(true);
      setPreferences(defaultHomePreferences());
    }
    setReady(true);
  }, [storageKey]);
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setPage(null);
    setError(null);
    setLoading(courseAccess);
    if (courseAccess)
      void readCourseOverview(
        {
          after: query.after,
          q: query.q,
          sort: query.sort,
          favorites: favorites === null ? null : favorites ? favorites.split(',') : [],
        },
        controller.signal,
      )
        .then((value) => {
          if (!controller.signal.aborted) setPage(value);
        })
        .catch((cause) => {
          if (!controller.signal.aborted) setError(errorKey(cause));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    return () => controller.abort();
  }, [ready, courseAccess, query.after, query.q, query.sort, favorites, attempt, storageKey]);
  function remember(next: HomePreferences) {
    setPreferences(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }
  function favorite(id: string) {
    const present = preferences.favorites.includes(id);
    if (!present && preferences.favorites.length >= 100) {
      setError('dashboard.favoriteLimit');
      return;
    }
    remember({
      ...preferences,
      favorites: present
        ? preferences.favorites.filter((value) => value !== id)
        : [...preferences.favorites, id],
    });
    if (query.favoriteOnly) setQuery((value) => ({ ...value, after: null }));
  }
  function searchCourses(event: FormEvent) {
    event.preventDefault();
    setQuery((value) => ({ ...value, q: search.trim(), after: null }));
  }
  const expiry = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
    new Date(session.expiresAt),
  );
  const role = student
    ? t('student.role')
    : session.role === 'administrator'
      ? t('account.role')
      : session.responsibilities.length
        ? session.responsibilities.map((r) => r.title).join(' · ')
        : t('teaching.staff');
  const actions = shortcuts.filter((action) => can(session, action.permission));
  const initials = session.user.name
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toLocaleUpperCase(locale);
  return (
    <div className="personal-home" aria-busy={busy}>
      <div className="personal-home-main">
        <section className="personal-greeting" aria-labelledby={prefix + '-greeting'}>
          <h1 id={prefix + '-greeting'}>{t('account.hello', { name: session.user.name })}</h1>
          <p>
            {t(
              student
                ? 'dashboard.studentWelcome'
                : session.role === 'administrator'
                  ? 'dashboard.adminWelcome'
                  : 'dashboard.staffWelcome',
            )}
          </p>
        </section>
        <section className="personal-invitation">
          <div className="personal-invitation-copy">
            <h2>{t('dashboard.invitationTitle')}</h2>
            <p>{t(courseAccess ? 'dashboard.invitationHelp' : 'dashboard.areasHelp')}</p>
            <Link
              className="workspace-primary-link"
              href={courseAccess ? courseHome : '/administracion/organizacion'}
            >
              {t(courseAccess ? 'home.openCourses' : 'responsibility.openAreas')}
            </Link>
          </div>
          <div className="personal-invitation-art" aria-hidden="true">
            <div className="personal-art-sheet personal-art-sheet--back" />
            <div className="personal-art-sheet personal-art-sheet--front">
              <img src="/marca/simbolo.svg" alt="" width="112" height="112" />
            </div>
          </div>
        </section>
        {courseAccess && (
          <section
            className="personal-courses"
            aria-labelledby={prefix + '-courses'}
            aria-busy={loading}
          >
            <div className="personal-section-heading">
              <h2 id={prefix + '-courses'}>
                {t(student ? 'student.courses' : 'dashboard.accessibleCourses')}
              </h2>
              <Link href={courseHome}>{t('dashboard.manageCourses')}</Link>
            </div>
            <form className="personal-search" onSubmit={searchCourses}>
              <label htmlFor={prefix + '-search'}>{t('dashboard.search')}</label>
              <div>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  id={prefix + '-search'}
                  type="search"
                  maxLength={120}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  disabled={busy}
                />
                <button className="institution-refresh" type="submit" disabled={busy}>
                  {t('dashboard.find')}
                </button>
              </div>
            </form>
            <div className="personal-course-controls">
              <ChoiceField
                variant="segmented"
                label={t('dashboard.filter')}
                value={query.favoriteOnly ? 'favorites' : 'all'}
                onChange={(value) =>
                  setQuery((q) => ({ ...q, favoriteOnly: value === 'favorites', after: null }))
                }
                disabled={busy}
                options={[
                  { value: 'all', label: t('dashboard.all') },
                  { value: 'favorites', label: t('dashboard.favorites') },
                ]}
              />
              <button
                className="personal-display-toggle"
                type="button"
                disabled={busy}
                aria-expanded={displayOpen}
                aria-controls={prefix + '-display'}
                onClick={() => setDisplayOpen((value) => !value)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 7h16M4 17h16" />
                  <circle cx="9" cy="7" r="3" />
                  <circle cx="15" cy="17" r="3" />
                </svg>
                <span>{t('dashboard.organize')}</span>
                <svg className="personal-display-chevron" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m7 10 5 5 5-5" />
                </svg>
              </button>
            </div>
            <div
              className="personal-display-settings"
              id={prefix + '-display'}
              data-open={displayOpen}
              aria-hidden={!displayOpen}
              inert={!displayOpen}
            >
              <div className="personal-display-clip">
                <div className="personal-display-body">
                  <ChoiceField
                    variant="segmented"
                    label={t('dashboard.sort')}
                    value={query.sort}
                    onChange={(sort) => setQuery((q) => ({ ...q, sort, after: null }))}
                    disabled={busy || !displayOpen}
                    options={[
                      { value: 'name', label: t('course.name') },
                      { value: 'code', label: t('course.code') },
                    ]}
                  />
                  <ChoiceField
                    variant="segmented"
                    label={t('dashboard.view')}
                    value={preferences.view}
                    onChange={(view) => remember({ ...preferences, view })}
                    disabled={busy || !displayOpen}
                    options={[
                      { value: 'cards', label: t('structure.cards') },
                      { value: 'list', label: t('structure.list') },
                    ]}
                  />
                </div>
              </div>
            </div>
            {loading && (
              <p role="status" className="personal-feedback">
                {t('course.loading')}
              </p>
            )}
            {error && (
              <div className="personal-feedback" role="alert">
                <p>{t(error)}</p>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={loading || busy}
                  onClick={() => setAttempt((v) => v + 1)}
                >
                  {t('account.refresh')}
                </button>
              </div>
            )}
            {page && !loading && (
              <>
                <p className="personal-result" role="status">
                  {t('dashboard.results', {
                    count: new Intl.NumberFormat(locale).format(page.total),
                  })}
                </p>
                {page.courses.length === 0 ? (
                  <div className="personal-empty">
                    <h3>
                      {t(
                        query.q || query.favoriteOnly
                          ? 'dashboard.noMatches'
                          : student
                            ? 'student.emptyCoursesTitle'
                            : 'course.emptyTitle',
                      )}
                    </h3>
                    <p>
                      {t(
                        query.q || query.favoriteOnly
                          ? 'dashboard.adjustFilters'
                          : student
                            ? 'student.noCourses'
                            : can(session, 'course:create')
                              ? 'course.emptyHelp'
                              : 'teaching.noCourses',
                      )}
                    </p>
                  </div>
                ) : (
                  <ul className="personal-course-grid" data-view={preferences.view}>
                    {page.courses.map((course) => (
                      <li key={course.id}>
                        <div
                          className="personal-course-cover"
                          data-variant={parseInt(course.id.slice(0, 2), 16) % 2}
                          aria-hidden="true"
                        >
                          <span />
                          <span />
                        </div>
                        <div className="personal-course-copy">
                          <h3>
                            <Link href={courseHome + '/' + course.id}>{course.name}</Link>
                          </h3>
                          <p className="personal-course-code">
                            {t('course.codeValue', { code: course.code })}
                          </p>
                          {course.description && (
                            <p className="personal-course-description">{course.description}</p>
                          )}
                          <div className="personal-course-actions">
                            <Link href={courseHome + '/' + course.id}>{t('course.open')}</Link>
                            <button
                              className="personal-favorite"
                              type="button"
                              aria-pressed={preferences.favorites.includes(course.id)}
                              aria-label={t('dashboard.favorite', { name: course.name })}
                              disabled={busy}
                              onClick={() => favorite(course.id)}
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9Z" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {(query.after || page.nextCursor) && (
                  <nav className="unit-pagination" aria-label={t('course.pages')}>
                    <button
                      className="institution-refresh"
                      type="button"
                      disabled={!query.after || busy}
                      onClick={() => setQuery((q) => ({ ...q, after: null }))}
                    >
                      {t('course.first')}
                    </button>
                    <button
                      className="institution-refresh"
                      type="button"
                      disabled={!page.nextCursor || busy}
                      onClick={() => setQuery((q) => ({ ...q, after: page.nextCursor }))}
                    >
                      {t('course.next')}
                    </button>
                  </nav>
                )}
              </>
            )}
            <p className="personal-browser-note">
              {t(
                storageFailed ? 'dashboard.preferencesUnavailable' : 'dashboard.browserPreferences',
              )}
            </p>
          </section>
        )}
        {!!actions.length && (
          <section className="personal-shortcuts" aria-labelledby={prefix + '-shortcuts'}>
            <h2 id={prefix + '-shortcuts'}>{t('home.shortcuts')}</h2>
            <div>
              {actions.map((action) => (
                <Link key={action.href} href={action.href}>
                  <strong>{t(action.title)}</strong>
                  <span>{t(action.help)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <aside className="personal-home-side" aria-label={t('dashboard.personalPanel')}>
        <section className="personal-profile" aria-labelledby={prefix + '-account'}>
          <div className="personal-profile-heading">
            <div className="personal-avatar" aria-hidden="true">
              {initials}
            </div>
            <div>
              <h2 id={prefix + '-account'}>{session.user.name}</h2>
              <p>{role}</p>
            </div>
          </div>
          <p className="personal-institution">{session.institution.name}</p>
          <details>
            <summary>{t('dashboard.accountDetails')}</summary>
            <dl>
              <div>
                <dt>{t('account.yourEmail')}</dt>
                <dd>{session.user.email}</dd>
              </div>
              <div>
                <dt>{t('account.institutionCode')}</dt>
                <dd>{session.institution.code}</dd>
              </div>
            </dl>
          </details>
          <div className="personal-session">
            <p>{t('home.sessionUntil', { time: expiry })}</p>
            <button
              className="institution-refresh"
              type="button"
              disabled={busy}
              onClick={onRefresh}
            >
              {t('account.refresh')}
            </button>
            <button
              className="institution-refresh"
              type="button"
              disabled={busy}
              onClick={onLogout}
            >
              {t(busy ? 'account.leaving' : 'account.logout')}
            </button>
          </div>
        </section>
        {courseAccess && (
          <section className="personal-agenda" aria-labelledby={prefix + '-agenda'}>
            <h2 id={prefix + '-agenda'}>{t('dashboard.upcoming')}</h2>
            <p className="personal-agenda-help">{t('dashboard.upcomingHelp')}</p>
            {loading ? (
              <p role="status">{t('course.loading')}</p>
            ) : !page ? (
              <p>{t('dashboard.agendaUnavailable')}</p>
            ) : page.upcoming.length ? (
              <ul>
                {page.upcoming.map((item) => (
                  <li key={item.id}>
                    <time dateTime={item.at ?? item.dueDate}>
                      {item.at && item.timeZone
                        ? formatDeadline(locale, item.at, item.timeZone)
                        : formatAssignmentDate(locale, item.dueDate)}
                    </time>
                    {item.kind && (
                      <p>{t(item.kind === 'cutoff' ? 'schedule.cutoff' : 'schedule.due')}</p>
                    )}
                    <h3>{item.title}</h3>
                    <Link href={courseHome + '/' + item.courseId}>{item.courseName}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="personal-empty-agenda">{t('dashboard.noDates')}</p>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}
