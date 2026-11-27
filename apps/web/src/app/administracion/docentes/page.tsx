import type { Metadata } from 'next';
import { TeacherDirectory } from '../../../components/teacher-directory';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'admin.teachers.metaTitle'),
    robots: { index: false, follow: false },
  };
}
export default function TeachersPage() {
  return <TeacherDirectory />;
}
