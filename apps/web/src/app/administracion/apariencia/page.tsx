import type { Metadata } from 'next';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
import { AppearanceEditor } from '../../../components/appearance-editor';
import { AdminHeading } from '../../../components/admin-heading';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'appearance.title'),
    robots: { index: false, follow: false },
  };
}
export default function AppearancePage() {
  return (
    <>
      <AdminHeading section="studio" />
      <AppearanceEditor />
    </>
  );
}
