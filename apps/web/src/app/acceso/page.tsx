import type { Metadata } from 'next';
import { InstitutionalShell } from '../../components/institutional-shell';
import { AccountAccess } from '../../components/account-access';
import { LocaleProvider } from '../../i18n/locale-provider';
import { requestLocale } from '../../i18n/server';
import { AccessWelcome } from '../../components/access-welcome';
import { translate } from '../../i18n/catalog';
import { requestAppearance } from '../../lib/appearance-server';
import { AppearanceProvider } from '../../components/appearance-provider';
import { privateReturnPath } from '../../lib/session-navigation';
import { AccessLayout } from '../../components/access-layout';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'account.loginTitle'),
    robots: { index: false, follow: false },
  };
}

export default async function AccessPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const returnTo = privateReturnPath((await searchParams).returnTo);
  const [locale, appearance] = await Promise.all([requestLocale(), requestAppearance()]);
  return (
    <LocaleProvider initialLocale={locale}>
      <AppearanceProvider initial={appearance.appearance} confirmed={appearance.confirmed}>
        <InstitutionalShell access>
          <AccessLayout
            welcome={<AccessWelcome />}
            login={<AccountAccess mode="login" returnTo={returnTo} />}
          />
        </InstitutionalShell>
      </AppearanceProvider>
    </LocaleProvider>
  );
}
