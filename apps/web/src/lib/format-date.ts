const DEFAULT_TIME_ZONE = 'America/La_Paz';

function parseDateValue(value: string | Date): Date | null {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(parsed.getTime()) ? parsed : null;
  }
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

export function formatDate(
  value: string | Date,
  locale: string,
  timeZone = DEFAULT_TIME_ZONE,
): string {
  const date = parseDateValue(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? 'UTC' : timeZone,
  }).format(date);
}

export function formatDateTime(
  value: string | Date,
  locale: string,
  timeZone = DEFAULT_TIME_ZONE,
): string {
  const date = parseDateValue(value);
  if (!date) return '';
  const datePart = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone,
  }).format(date);
  const timePart = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(date);
  return `${datePart} · ${timePart}`;
}

export function formatRelativeDays(
  dueDate: string,
  locale: string,
  now = new Date(),
): string {
  const isoDay = dueDate.slice(0, 10);
  const target = Date.parse(`${isoDay}T00:00:00Z`);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (!Number.isFinite(target)) return '';
  const delta = Math.round((target - today) / 86_400_000);
  const isEs = locale.toLowerCase().startsWith('es');
  if (delta === 0) return isEs ? 'Hoy' : 'Today';
  if (delta === 1) return isEs ? 'Mañana' : 'Tomorrow';
  if (delta === -1) return isEs ? 'Ayer' : 'Yesterday';
  if (delta > 1) return isEs ? `En ${delta} días` : `In ${delta} days`;
  const past = Math.abs(delta);
  return isEs ? `Hace ${past} días` : `${past} days ago`;
}
