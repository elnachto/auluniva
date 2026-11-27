import { BadRequestException } from '@nestjs/common';
import { calendarDay, type AssignmentSchedule } from '@auluniva/scheduling';
export interface ScheduleRow {
  time_zone: string | null;
  due_at: Date | null;
  cutoff_at: Date | null;
}
export const scheduleProjection = (r: ScheduleRow): AssignmentSchedule | null =>
  r.due_at
    ? {
        timeZone: r.time_zone!,
        dueAt: r.due_at.toISOString(),
        cutoffAt: r.cutoff_at!.toISOString(),
      }
    : null;
export function requireScheduleDay(schedule: AssignmentSchedule | null, day: string | null) {
  if (schedule && calendarDay(schedule.dueAt, schedule.timeZone) !== day)
    throw new BadRequestException({
      errorCode: 'ASSIGNMENT_SCHEDULE_INVALID',
      message: 'El día de calendario no coincide con el plazo y su zona.',
    });
}
// Alias and clock expressions are internal constants, never request values.
export const receptionSQL = (a: string, clock = 'statement_timestamp()') =>
  `CASE WHEN NOT ${a}.accepting_responses THEN 'closed_manual' WHEN ${a}.cutoff_at IS NOT NULL AND ${clock}>=${a}.cutoff_at THEN 'closed_time' WHEN ${a}.due_at IS NOT NULL AND ${clock}>=${a}.due_at THEN 'late' ELSE 'open' END`;
