import { Temporal } from '@js-temporal/polyfill';
const keys = ['timeZone', 'dueAt', 'cutoffAt'];
export function validZone(zone) {
  if (
    typeof zone !== 'string' ||
    zone.length > 80 ||
    !/^(UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+.-]+)+)$/.test(zone)
  )
    return false;
  try {
    Temporal.Instant.from('2026-01-01T00:00:00Z').toZonedDateTimeISO(zone);
    return true;
  } catch {
    return false;
  }
}
export function validInstant(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.000Z$/.test(value) ||
    value.startsWith('0000-')
  )
    return false;
  try {
    return Temporal.Instant.from(value).toString({ fractionalSecondDigits: 3 }) === value;
  } catch {
    return false;
  }
}
export function parseSchedule(value) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== 3 ||
    Object.keys(value).some((k) => !keys.includes(k)) ||
    !validZone(value.timeZone) ||
    !validInstant(value.dueAt) ||
    !validInstant(value.cutoffAt) ||
    Temporal.Instant.compare(value.dueAt, value.cutoffAt) > 0
  )
    throw new RangeError('Invalid assignment schedule');
  return {
    timeZone: Temporal.Instant.from(value.dueAt).toZonedDateTimeISO(value.timeZone).timeZoneId,
    dueAt: value.dueAt,
    cutoffAt: value.cutoffAt,
  };
}
export function isSchedule(value) {
  try {
    parseSchedule(value);
    return true;
  } catch {
    return false;
  }
}
export function localCandidates(value, zone) {
  if (
    !validZone(zone) ||
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value) ||
    value.startsWith('0000-')
  )
    return [];
  try {
    const local = Temporal.PlainDateTime.from(value, { overflow: 'reject' });
    return [
      ...new Set(
        ['earlier', 'later']
          .map((disambiguation) => local.toZonedDateTime(zone, { disambiguation }))
          .filter((v) => v.toPlainDateTime().equals(local))
          .map((v) => v.toInstant().toString({ fractionalSecondDigits: 3 })),
      ),
    ]
      .filter(validInstant)
      .sort();
  } catch {
    return [];
  }
}
export function localInput(at, zone) {
  return Temporal.Instant.from(at)
    .toZonedDateTimeISO(zone)
    .toPlainDateTime()
    .toString({ smallestUnit: 'second' });
}
export function calendarDay(at, zone) {
  return Temporal.Instant.from(at).toZonedDateTimeISO(zone).toPlainDate().toString();
}
export function formatDeadline(locale, at, zone) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(at));
}
export function receptionAt(schedule, accepting, instant) {
  if (!accepting) return 'closed_manual';
  if (!schedule) return 'open';
  parseSchedule(schedule);
  const now = Temporal.Instant.from(instant);
  if (Temporal.Instant.compare(now, schedule.cutoffAt) >= 0) return 'closed_time';
  return Temporal.Instant.compare(now, schedule.dueAt) >= 0 ? 'late' : 'open';
}
