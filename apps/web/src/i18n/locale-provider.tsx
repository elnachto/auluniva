'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  directions,
  isLocale,
  localeCookie,
  translate,
  formatDate,
  type Locale,
  type MessageKey,
} from './catalog';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (value: Locale) => void;
}
const LocaleContext = createContext<LocaleContextValue>({ locale: 'es', setLocale: () => {} });

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, updateLocale] = useState(initialLocale);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = directions[locale];
    const skip = document.querySelector<HTMLAnchorElement>('.skip-link');
    if (skip) skip.textContent = translate(locale, 'nav.skip');
    return () => {
      document.documentElement.lang = 'es';
      document.documentElement.dir = 'ltr';
      if (skip) skip.textContent = translate('es', 'nav.skip');
    };
  }, [locale]);

  function setLocale(value: Locale) {
    if (!isLocale(value)) return;
    // Preferencia de lectura sin identidad ni credenciales; no modifica la cookie de sesión.
    document.cookie = `${localeCookie}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    updateLocale(value);
  }
  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      <div lang={locale} dir={directions[locale]}>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const { locale, setLocale } = useContext(LocaleContext);
  const t = useCallback(
    (key: MessageKey, values?: Record<string, string | number>) => translate(locale, key, values),
    [locale],
  );
  const date = useCallback((value: string) => formatDate(locale, value), [locale]);
  return { locale, setLocale, t, date };
}
