import type { Metadata } from 'next';
import { AppearanceProvider } from '../../components/appearance-provider';
import { InstitutionalShell } from '../../components/institutional-shell';
import { ResetPassword } from '../../components/reset-password';
import { translate } from '../../i18n/catalog';
import { LocaleProvider } from '../../i18n/locale-provider';
import { requestLocale } from '../../i18n/server';
import { requestAppearance } from '../../lib/appearance-server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'admin.reset.pageTitle'),
    robots: { index: false, follow: false },
  };
}

export default async function ResetAccessPage() {
  const [locale, appearance] = await Promise.all([requestLocale(), requestAppearance()]);
  return (
    <LocaleProvider initialLocale={locale}>
      <AppearanceProvider initial={appearance.appearance} confirmed={appearance.confirmed}>
        <InstitutionalShell access>
          <div className="workspace-access-layout">
            <ResetPassword />
          </div>
        </InstitutionalShell>
      </AppearanceProvider>
    </LocaleProvider>
  );
}
