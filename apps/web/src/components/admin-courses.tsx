'use client';
import { useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { can } from '../lib/identity-client';
import { AdminCourseList } from './admin-course-list';
import { PageHeading, VolumeObject } from './apertura';
import { CourseCreateForm } from './course-create-form';
import { useSession } from './session-provider';

export function AdminCourses() {
  const { t } = useLocale();
  const { session, loading } = useSession();
  const [revision, setRevision] = useState(0);
  if (loading) return <p role="status">{t('account.loading')}</p>;
  const creator = !!session && session.role === 'administrator' && can(session, 'course:create');
  return (
    <div className="admin-page admin-courses">
      <PageHeading
        size="compact"
        primary={t('admin.courses.title')}
        secondary={t(creator ? 'admin.courses.titleAccent' : 'admin.courses.titleAccentTeacher')}
        lead={t(creator ? 'admin.courses.lead' : 'admin.courses.leadTeacher')}
        aside={<VolumeObject kind="assignment" size="md" />}
      />
      <div className={creator ? 'admin-columns admin-columns--wide' : undefined}>
        <AdminCourseList revision={revision} />
        {creator && <CourseCreateForm onCreated={() => setRevision((v) => v + 1)} />}
      </div>
    </div>
  );
}
