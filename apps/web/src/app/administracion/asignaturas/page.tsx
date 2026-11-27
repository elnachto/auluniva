import type { Metadata } from 'next';
import { SubjectCatalog } from '../../../components/subject-catalog';
import { WorkspaceIntro } from '../../../components/workspace-intro';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'subject.title'),
    robots: { index: false, follow: false },
  };
}
export default function SubjectsPage() {
  return (
    <>
      <WorkspaceIntro section="subject" />
      <SubjectCatalog />
    </>
  );
}
