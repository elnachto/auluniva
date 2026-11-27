import type { Metadata } from 'next';
import { InstitutionalShell } from '../../components/institutional-shell';
import { ActivateAccount } from '../../components/activate-account';
import { LocaleProvider } from '../../i18n/locale-provider';
import { requestLocale } from '../../i18n/server';
import { translate } from '../../i18n/catalog';
import { requestAppearance } from '../../lib/appearance-server';
import { AppearanceProvider } from '../../components/appearance-provider';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'activation.title'),
    robots: { index: false, follow: false },
  };
}
export default async function ActivationPage() {
  const [locale, appearance] = await Promise.all([requestLocale(), requestAppearance()]);
  return (
    <LocaleProvider initialLocale={locale}>
      <AppearanceProvider initial={appearance.appearance} confirmed={appearance.confirmed}>
        <InstitutionalShell access>
          <div className="workspace-access-layout">
            <ActivateAccount teaching />
          </div>
        </InstitutionalShell>
      </AppearanceProvider>
    </LocaleProvider>
  );
}
