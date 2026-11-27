import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseForums } from '../../../../../components/course-forums';
import { translate } from '../../../../../i18n/catalog';
import { requestLocale } from '../../../../../i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'forums.title'),
    robots: { index: false, follow: false },
  };
}

export default async function TeacherForumsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) notFound();
  return <CourseForums courseId={id} standalone />;
}
