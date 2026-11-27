import type { Metadata } from 'next';
import { AdminCourses } from '../../../components/admin-courses';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'course.title'),
  };
}
export default function CoursesPage() {
  return <AdminCourses />;
}
