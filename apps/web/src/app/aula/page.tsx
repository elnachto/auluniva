import type { Metadata } from 'next';
import { AccountAccess } from '../../components/account-access';
import { requestLocale } from '../../i18n/server';
import { translate } from '../../i18n/catalog';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'student.role'),
    robots: { index: false, follow: false },
  };
}

export default function AdministrationPage() {
  return (
    <>
      <AccountAccess mode="panel" />
    </>
  );
}
