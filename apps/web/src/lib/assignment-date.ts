import type { Locale } from '../i18n/catalog.ts';
export function isAssignmentDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-'))
    return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
// Calendar day, not an instant or a submission cutoff. UTC prevents day shifts.
export function formatAssignmentDate(locale: Locale, value: string): string {
  if (!isAssignmentDate(value)) throw new RangeError('Invalid calendar date');
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium' }).format(
    new Date(value + 'T00:00:00.000Z'),
  );
}
