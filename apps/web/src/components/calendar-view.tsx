'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatDate, formatDateTime } from '../lib/format-date';
import { useLocale } from '../i18n/locale-provider';
import {
  buildMonthDays,
  groupEventsByDate,
  readCalendarEvents,
  type CalendarEvent,
} from '../lib/calendar-client';
import {
  ActivityMark,
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  Tabs,
  VolumeObject,
} from './apertura';

export function CalendarView({ role }: { role: 'student' | 'staff' }) {
  const { t, locale } = useLocale();
  const [view, setView] = useState<'month' | 'agenda'>('agenda');
  const [courseId, setCourseId] = useState<string>('');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const now = new Date();
  const [year, setYear] = useState(now.getUTCFullYear());
  const [month, setMonth] = useState(now.getUTCMonth());

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void readCalendarEvents({ courseId: courseId || undefined, limit: 150 }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setEvents(data.events);
        if (!courseId) setCourses(data.courses);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId]);

  const byDate = useMemo(() => groupEventsByDate(events), [events]);
  const monthCells = useMemo(() => buildMonthDays(year, month), [year, month]);
  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(Date.UTC(year, month, 1)),
      ),
    [locale, month, year],
  );
  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
    return [0, 1, 2, 3, 4, 5, 6].map((offset) => fmt.format(new Date(Date.UTC(2026, 10, 2 + offset))));
  }, [locale]);

  function stepMonth(delta: number) {
    const next = new Date(Date.UTC(year, month + delta, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth());
  }

  function eventHref(ev: CalendarEvent): string {
    const base = role === 'student' ? '/aula/cursos' : '/administracion/cursos';
    if (ev.source === 'quiz') {
      return role === 'student'
        ? `${base}/${ev.courseId}/cuestionarios/${ev.id}`
        : `${base}/${ev.courseId}/cuestionarios`;
    }
    return `${base}/${ev.courseId}`;
  }

  const agendaPanel = loading ? (
    <p role="status">{t('account.loading')}</p>
  ) : events.length === 0 ? (
    <EmptyState
      kind="assignment"
      title={t('calendar.emptyTitle')}
      description={t('calendar.emptyBody')}
      action={
        <ArrowLink href={role === 'student' ? '/aula/cursos' : '/administracion/cursos'} tone="brand">
          {t('course.title')}
        </ArrowLink>
      }
    />
  ) : (
    <ul className="ap3-calendar-agenda">
      {events.map((ev) => (
        <li key={`${ev.source}-${ev.id}`} className="ap3-calendar-row">
          <ActivityMark
            kind={ev.source === 'quiz' ? 'quiz' : 'assignment'}
            label={t(ev.source === 'quiz' ? 'calendar.sourceQuiz' : 'calendar.sourceAssignment')}
          />
          <div className="ap3-calendar-row-copy">
            <strong>{ev.title}</strong>
            <span>{ev.courseName}</span>
          </div>
          <span className="ap3-calendar-row-date">
            {ev.at
              ? formatDateTime(ev.at, locale, ev.timeZone ?? undefined)
              : formatDate(ev.dueDate, locale)}
          </span>
          <ArrowLink href={eventHref(ev)} tone="brand">
            {t('calendar.openEvent')}
          </ArrowLink>
        </li>
      ))}
    </ul>
  );

  const monthPanel = (
    <div className="ap3-calendar-month">
      <div className="ap3-calendar-month-bar">
        <h2 className="ap3-calendar-month-title">{monthLabel}</h2>
        <div className="ap3-calendar-month-nav">
          <PillButton size="sm" tone="quiet" onClick={() => stepMonth(-1)}>
            {t('calendar.previousMonth')}
          </PillButton>
          <PillButton
            size="sm"
            tone="quiet"
            onClick={() => {
              const d = new Date();
              setYear(d.getUTCFullYear());
              setMonth(d.getUTCMonth());
            }}
          >
            {t('calendar.today')}
          </PillButton>
          <PillButton size="sm" tone="quiet" onClick={() => stepMonth(1)}>
            {t('calendar.nextMonth')}
          </PillButton>
        </div>
      </div>
      <div className="ap3-calendar-grid" role="grid" aria-label={monthLabel}>
        {weekdays.map((wd) => (
          <div key={wd} className="ap3-calendar-weekday" role="columnheader">
            {wd}
          </div>
        ))}
        {monthCells.map((cell) => {
          const dayEvents = byDate.get(cell.dateKey) ?? [];
          return (
            <div
              key={cell.dateKey}
              className="ap3-calendar-cell"
              data-in-month={cell.inMonth ? 'true' : 'false'}
              role="gridcell"
            >
              <span className="ap3-calendar-day">{cell.day}</span>
              {dayEvents.map((ev) => (
                <a
                  key={`${ev.source}-${ev.id}`}
                  href={eventHref(ev)}
                  className="ap3-calendar-chip"
                  data-source={ev.source}
                >
                  {ev.title}
                </a>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="ap3-canvas">
      <PageHeading
        primary={t('calendar.headingPrimary')}
        secondary={t('calendar.headingSecondary')}
        lead={t('calendar.lead')}
        aside={<VolumeObject kind="assignment" size="md" />}
      />

      <div className="ap3-calendar-toolbar">
        <label htmlFor="calendar-course-filter" className="ap3-calendar-filter-label">
          {t('calendar.courseFilter')}
        </label>
        <select
          id="calendar-course-filter"
          className="ap3-tabs-select ap3-calendar-select"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
        >
          <option value="">{t('calendar.allCourses')}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <Tabs
        label={t('calendar.viewLabel')}
        value={view}
        onChange={setView}
        items={[
          { value: 'agenda', label: t('calendar.agendaView'), count: events.length, content: agendaPanel },
          { value: 'month', label: t('calendar.monthView'), content: monthPanel },
        ]}
      />
    </div>
  );
}
