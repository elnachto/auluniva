import type { Metadata } from 'next';
import { AcademicOrganization } from '../../../components/academic-organization';
import { WorkspaceIntro } from '../../../components/workspace-intro';
import { requestLocale } from '../../../i18n/server';
import { translate } from '../../../i18n/catalog';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: translate(await requestLocale(), 'organization.title'),
    robots: { index: false, follow: false },
  };
}
export default function OrganizationPage() {
  return (
    <>
      <WorkspaceIntro section="organization" />
      <AcademicOrganization />
    </>
  );
}
