import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StudentCourseJourney } from '../../../../components/student-course-journey';
import { requestLocale } from '../../../../i18n/server';
import { translate } from '../../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'course.viewTitle'),
    robots: { index: false, follow: false },
  };
}
export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) notFound();
  return <StudentCourseJourney id={id} />;
}
