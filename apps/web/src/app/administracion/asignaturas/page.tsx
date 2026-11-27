import type { Metadata } from 'next';
import { SubjectAdmin } from '../../../components/subject-admin';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'subject.title'),
    robots: { index: false, follow: false },
  };
}
export default function SubjectsPage() {
  return <SubjectAdmin />;
}
