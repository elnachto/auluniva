import { es } from './es.ts';
import { en } from './en.ts';

export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];
export type MessageKey = keyof typeof es;
export const localeCookie = 'auluniva_language';
export const languageNames: Record<Locale, string> = { es: 'Español', en: 'English' };
export const directions: Record<Locale, 'ltr' | 'rtl'> = { es: 'ltr', en: 'ltr' };
export const catalogs: Record<Locale, Record<MessageKey, string>> = { es, en };
export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && locales.includes(value as Locale);

export function resolveLocale(preference?: string, acceptLanguage = ''): Locale {
  if (isLocale(preference)) return preference;
  const candidates = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, ...parameters] = part.trim().split(';');
      const quality = parameters.find((value) => value.trim().startsWith('q='));
      const q = quality ? Number(quality.trim().slice(2)) : 1;
      return { language: tag.toLowerCase().split('-')[0], q };
    })
    .filter(({ q }) => Number.isFinite(q) && q > 0 && q <= 1)
    .sort((a, b) => b.q - a.q);
  return (
    (candidates.find(({ language }) => isLocale(language))?.language as Locale | undefined) ?? 'es'
  );
}

export function translate(
  locale: Locale,
  key: MessageKey,
  values: Record<string, string | number> = {},
): string {
  return catalogs[locale][key].replace(/\{(\w+)\}/g, (token, name: string) =>
    values[name] === undefined ? token : String(values[name]),
  );
}

export function formatDate(locale: Locale, value: string): string {
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(
    new Date(value),
  );
}
