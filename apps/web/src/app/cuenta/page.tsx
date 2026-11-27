import type { Metadata } from 'next';
import { AccountPassword } from '../../components/account-password';
import { translate } from '../../i18n/catalog';
import { requestLocale } from '../../i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'admin.password.pageTitle'),
    robots: { index: false, follow: false },
  };
}

export default function AccountPage() {
  return <AccountPassword />;
}
