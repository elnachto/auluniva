'use client';
import { useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { can } from '../lib/identity-client';
import { inviteStudentsBatch } from '../lib/student-client';
import { PageHeading, VolumeObject } from './apertura';
import { RosterImport } from './roster-import';
import { useSession } from './session-provider';
import { StudentDirectory } from './student-directory';

export function StudentAdmin() {
  const { t } = useLocale();
  const { session } = useSession();
  const [revision, setRevision] = useState(0);
  return (
    <div className="admin-page student-admin">
      <PageHeading
        size="compact"
        primary={t('admin.students.title')}
        secondary={t('admin.students.titleAccent')}
        lead={t('admin.students.lead')}
        aside={<VolumeObject kind="material" size="md" />}
      />
      {session && can(session, 'student:manage') && (
        <RosterImport
          kind="student"
          submit={(rows, dryRun) => inviteStudentsBatch(rows, dryRun)}
          onCreated={() => setRevision((v) => v + 1)}
        />
      )}
      <StudentDirectory key={revision} />
    </div>
  );
}
