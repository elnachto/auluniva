'use client';
import { receptionAt, type AssignmentSchedule, type ReceptionState } from '@auluniva/scheduling';
import { useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { formatCourseTimestamp } from '../lib/course-timestamp';
export { createScheduleDraft, resolveScheduleDraft } from '../lib/assignment-schedule-draft';
export type { ScheduleDraft } from '../lib/assignment-schedule-draft';
export { AssignmentScheduleFields } from './assignment-schedule-fields';
export function ScheduleSummary({ value }: { value: AssignmentSchedule | null }) {
  const { t, locale } = useLocale();
  if (!value) return null;
  return (
    <div className="assignment-schedule-summary">
      <p>{t('schedule.zoneValue', { zone: value.timeZone })}</p>
      <dl>
        <dt>{t('schedule.due')}</dt>
        <dd>
          <time dateTime={value.dueAt}>
            {formatCourseTimestamp(locale, value.dueAt, value.timeZone)}
          </time>
        </dd>
        {value.cutoffAt !== value.dueAt && (
          <>
            <dt>{t('schedule.cutoff')}</dt>
            <dd>
              <time dateTime={value.cutoffAt}>
                {formatCourseTimestamp(locale, value.cutoffAt, value.timeZone)}
              </time>
            </dd>
          </>
        )}
      </dl>
      {value.cutoffAt === value.dueAt && <p>{t('schedule.noLate')}</p>}
    </div>
  );
}
export const receptionKeys: Record<ReceptionState, MessageKey> = {
  open: 'schedule.open',
  late: 'schedule.late',
  closed_manual: 'assignment.responsesClosed',
  closed_time: 'schedule.closed',
};
export function useReception(
  schedule: AssignmentSchedule | null,
  initial: ReceptionState,
  serverNow: string,
) {
  const [state, setState] = useState(initial);
  useEffect(() => {
    const start = performance.now(),
      base = Date.parse(serverNow);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const now = base + performance.now() - start;
      setState(
        initial === 'closed_manual'
          ? 'closed_manual'
          : receptionAt(schedule, true, new Date(now).toISOString()),
      );
      if (timer) clearTimeout(timer);
      const next = schedule
        ? [schedule.dueAt, schedule.cutoffAt].map(Date.parse).find((v) => v > now)
        : undefined;
      if (next !== undefined)
        timer = setTimeout(update, Math.min(Math.max(next - now + 5, 10), 2147483000));
    };
    update();
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [initial, serverNow, schedule?.dueAt, schedule?.cutoffAt, schedule?.timeZone]);
  return state;
}
export function ReceptionLabel({
  assignment,
}: {
  assignment: { schedule: AssignmentSchedule | null; reception: ReceptionState; serverNow: string };
}) {
  const { t } = useLocale();
  const state = useReception(assignment.schedule, assignment.reception, assignment.serverNow);
  return assignment.schedule || state === 'closed_manual' ? (
    <span>{t(receptionKeys[state])}</span>
  ) : null;
}
