import type { Metadata } from 'next';
import { CourseCatalog } from '../../../components/course-catalog';
import { WorkspaceIntro } from '../../../components/workspace-intro';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'course.title'),
    robots: { index: false, follow: false },
  };
}
export default function CoursesPage() {
  return (
    <>
      <WorkspaceIntro section="course" />
      <CourseCatalog studentSpace />
    </>
  );
}
