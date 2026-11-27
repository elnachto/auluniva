'use client';

import { useEffect, useState } from 'react';
import { formatDate, formatDateTime, formatRelativeDays } from '../lib/format-date';
import { useLocale } from '../i18n/locale-provider';
import type { AccountSession } from '../lib/identity-client';
import { readCourseOverview, type CourseOverview } from '../lib/course-client';
import { readCalendarEvents, type CalendarEvent } from '../lib/calendar-client';
import {
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  ProgressRing,
  StackDeck,
  VolumeObject,
  type ActivityKind,
} from './apertura';

const COVER_KINDS: readonly ActivityKind[] = ['material', 'assignment', 'quiz', 'forum'];

function coverKindForCourse(id: string): ActivityKind {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i);
  return COVER_KINDS[sum % COVER_KINDS.length];
}

export function StudentHome({ session }: { session: AccountSession }) {
  const { t, locale } = useLocale();
  const [overview, setOverview] = useState<CourseOverview | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void Promise.all([
      readCourseOverview({ after: null, q: '', sort: 'name', favorites: null }, controller.signal).catch(
        () => null,
      ),
      readCalendarEvents({ limit: 6 }, controller.signal).catch(() => ({ events: [], courses: [] })),
    ])
      .then(([ov, cal]) => {
        if (controller.signal.aborted) return;
        setOverview(ov);
        setEvents(cal.events);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const courses = overview?.courses ?? [];
  const firstCourse = courses[0] ?? null;

  return (
    <div className="ap3-canvas ap3-student-home">
      <PageHeading
        humanAccent={t('studentHome.greeting', { name: session.user.name.split(' ')[0] ?? session.user.name })}
        primary={t('studentHome.headingPrimary')}
        secondary={t('studentHome.headingSecondary')}
        lead={t('studentHome.lead')}
        actions={
          <>
            {firstCourse ? (
              <PillButton href={`/aula/cursos/${firstCourse.id}`} arrow="up-right">
                {t('studentHome.continueCourse')}
              </PillButton>
            ) : null}
            <ArrowLink href="#student-courses" direction="down">
              {t('studentHome.seeCourses')}
            </ArrowLink>
          </>
        }
        aside={<VolumeObject kind="assignment" size="lg" float />}
      />

      <section className="ap3-home-section" aria-labelledby="upcoming-heading">
        <div className="ap3-home-section-head">
          <div>
            <h2 id="upcoming-heading">{t('studentHome.upcomingTitle')}</h2>
            <p>{t('studentHome.upcomingNote')}</p>
          </div>
          <ArrowLink href="/aula/calendario" tone="brand">
            {t('studentHome.viewCalendar')}
          </ArrowLink>
        </div>

        {loading ? (
          <p role="status">{t('account.loading')}</p>
        ) : events.length === 0 ? (
          <EmptyState
            kind="assignment"
            title={t('studentHome.upcomingEmptyTitle')}
            description={t('studentHome.upcomingEmptyBody')}
            action={
              <ArrowLink href="/aula/calendario" tone="brand">
                {t('studentHome.viewCalendar')}
              </ArrowLink>
            }
          />
        ) : (
          <StackDeck
            ariaLabel={t('studentHome.upcomingTitle')}
            items={events.slice(0, 4).map((ev) => ({
              id: `${ev.source}-${ev.id}`,
              kind: ev.source === 'quiz' ? 'quiz' : 'assignment',
              kindLabel: t(ev.source === 'quiz' ? 'calendar.sourceQuiz' : 'calendar.sourceAssignment'),
              title: ev.title,
              course: ev.courseName,
              dueLabel: ev.at
                ? formatDateTime(ev.at, locale, ev.timeZone ?? undefined)
                : formatDate(ev.dueDate, locale),
              countdown: formatRelativeDays(ev.dueDate, locale),
              actionLabel: t('studentHome.openActivity'),
              href:
                ev.source === 'quiz'
                  ? `/aula/cursos/${ev.courseId}/cuestionarios/${ev.id}`
                  : `/aula/cursos/${ev.courseId}`,
            }))}
          />
        )}
      </section>

      <section id="student-courses" className="ap3-home-section" aria-labelledby="courses-heading">
        <div className="ap3-home-section-head">
          <h2 id="courses-heading">{t('studentHome.coursesTitle')}</h2>
          <p>{courses.length}</p>
        </div>

        {loading ? (
          <p role="status">{t('account.loading')}</p>
        ) : courses.length === 0 ? (
          <EmptyState
            kind="material"
            title={t('studentHome.coursesEmptyTitle')}
            description={t('studentHome.coursesEmptyBody')}
            action={
              <ArrowLink href="/aula/calendario" tone="brand">
                {t('studentHome.viewCalendar')}
              </ArrowLink>
            }
          />
        ) : (
          <div className="ap3-student-course-grid">
            {courses.map((course, idx) => {
              const upcomingForCourse = events.filter((e) => e.courseId === course.id).length;
              const kind = coverKindForCourse(course.id);
              return (
                <article key={course.id} className="ap3-student-course-card">
                  <div className="ap3-student-course-cover" data-alt={idx % 2 === 1 ? 'true' : 'false'}>
                    <VolumeObject kind={kind} size="md" />
                    <ProgressRing
                      value={upcomingForCourse === 0 ? 100 : Math.max(15, 100 - upcomingForCourse * 20)}
                      label={course.code}
                      size={60}
                      strokeWidth={5}
                    />
                  </div>
                  <div className="ap3-student-course-copy">
                    <h3>{course.name}</h3>
                    <p>{course.code}</p>
                  </div>
                  <ArrowLink href={`/aula/cursos/${course.id}`} tone="brand">
                    {t('studentHome.openClassroom')}
                  </ArrowLink>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
