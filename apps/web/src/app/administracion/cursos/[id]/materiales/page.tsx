import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseMaterialsManager } from '../../../../../components/course-materials-manager';
import { translate } from '../../../../../i18n/catalog';
import { requestLocale } from '../../../../../i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'files.title'),
    robots: { index: false, follow: false },
  };
}

export default async function TeacherMaterialsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) notFound();
  return <CourseMaterialsManager courseId={id} />;
}
