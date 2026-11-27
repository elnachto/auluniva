'use client';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { PageHeading, VolumeObject, type ActivityKind } from './apertura';

const sections: Record<
  'organization' | 'academic' | 'studio',
  { primary: MessageKey; secondary: MessageKey; lead: MessageKey; kind: ActivityKind }
> = {
  organization: {
    primary: 'admin.heading.organization',
    secondary: 'admin.heading.organizationAccent',
    lead: 'organization.intro',
    kind: 'material',
  },
  academic: {
    primary: 'admin.heading.academic',
    secondary: 'admin.heading.academicAccent',
    lead: 'academic.intro',
    kind: 'quiz',
  },
  studio: {
    primary: 'admin.heading.studio',
    secondary: 'admin.heading.studioAccent',
    lead: 'appearance.intro',
    kind: 'grade',
  },
};

export function AdminHeading({ section }: { section: keyof typeof sections }) {
  const { t } = useLocale();
  const s = sections[section];
  return (
    <div className="admin-page admin-heading">
      <PageHeading
        size="compact"
        primary={t(s.primary)}
        secondary={t(s.secondary)}
        lead={t(s.lead)}
        aside={<VolumeObject kind={s.kind} size="md" />}
      />
    </div>
  );
}
