'use client';
import { useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { can } from '../lib/identity-client';
import { PageHeading, VolumeObject } from './apertura';
import { PlanImport } from './plan-import';
import { useSession } from './session-provider';
import { SubjectCatalog } from './subject-catalog';

export function SubjectAdmin() {
  const { t } = useLocale();
  const { session } = useSession();
  const [revision, setRevision] = useState(0);
  return (
    <div className="admin-page subject-admin">
      <PageHeading
        size="compact"
        primary={t('admin.subjects.title')}
        secondary={t('admin.subjects.titleAccent')}
        lead={t('admin.subjects.lead')}
        aside={<VolumeObject kind="material" size="md" />}
      />
      {session && session.role === 'administrator' && can(session, 'subject:create') && (
        <PlanImport onImported={() => setRevision((v) => v + 1)} />
      )}
      <SubjectCatalog key={revision} />
    </div>
  );
}
