import type { Locale } from '../i18n/catalog';

export function formatCourseTimestamp(locale: Locale, value: string, timeZone?: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(value));
}
