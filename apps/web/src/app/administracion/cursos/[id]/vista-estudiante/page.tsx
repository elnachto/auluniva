import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseDetail } from '../../../../../components/course-detail';
import { requestLocale } from '../../../../../i18n/server';
import { translate } from '../../../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'course.studentView'),
    robots: { index: false, follow: false },
  };
}
export default async function StudentPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) notFound();
  return <CourseDetail id={id} studentPreview />;
}
