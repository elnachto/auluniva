import type { Metadata } from 'next';
import { StudentAdmin } from '../../../components/student-admin';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'student.title'),
    robots: { index: false, follow: false },
  };
}
export default function StudentsPage() {
  return <StudentAdmin />;
}
