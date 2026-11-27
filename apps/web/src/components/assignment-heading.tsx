'use client';
import { useLocale } from '../i18n/locale-provider';
import { formatAssignmentDate } from '../lib/assignment-date';
import { ActivityMark } from './apertura/activity-mark';
import { PageHeading } from './apertura/page-heading';
import { VolumeObject } from './apertura/volume-object';
export function AssignmentHeading({
  title,
  dueDate,
  id,
  lead,
}: {
  title: string;
  dueDate: string | null;
  id: string;
  lead?: string;
}) {
  const { t, locale } = useLocale();
  return (
    <div className="assignment-heading">
      <ActivityMark kind="assignment" label={t('aula.assignment.kind')} />
      <PageHeading
        id={id}
        primary={title}
        secondary={
          dueDate
            ? t('assignment.dueValue', { date: formatAssignmentDate(locale, dueDate) })
            : t('assignment.noDue')
        }
        lead={lead}
        size="compact"
        aside={<VolumeObject kind="assignment" size="md" />}
      />
    </div>
  );
}
