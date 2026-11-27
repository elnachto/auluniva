import type { Locale } from '../i18n/catalog';

export function formatCourseTimestamp(locale: Locale, value: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  );
}
