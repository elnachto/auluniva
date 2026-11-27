import type { ReactNode } from 'react';
import { InstitutionalShell } from '../../components/institutional-shell';
import { LocaleProvider } from '../../i18n/locale-provider';
import { requestLocale } from '../../i18n/server';
import { requestAppearance } from '../../lib/appearance-server';
import { AppearanceProvider } from '../../components/appearance-provider';

export default async function AdministrationLayout({ children }: { children: ReactNode }) {
  const [locale, appearance] = await Promise.all([requestLocale(), requestAppearance()]);
  return (
    <LocaleProvider initialLocale={locale}>
      <AppearanceProvider initial={appearance.appearance} confirmed={appearance.confirmed}>
        <InstitutionalShell>{children}</InstitutionalShell>
      </AppearanceProvider>
    </LocaleProvider>
  );
}
