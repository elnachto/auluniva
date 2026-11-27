import type { Metadata } from 'next';
import { AcademicPlanner } from '../../../components/academic-planner';
import { WorkspaceIntro } from '../../../components/workspace-intro';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'academic.title'),
    robots: { index: false, follow: false },
  };
}
export default function PlanningPage() {
  return (
    <>
      <WorkspaceIntro section="academic" />
      <AcademicPlanner />
    </>
  );
}
