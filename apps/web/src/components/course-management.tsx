'use client';

import { useRef, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { Course } from '../lib/course-client';
import { courseGradebookHref, courseManagementAccess } from '../lib/course-management';
import type { AccountSession } from '../lib/identity-client';
import { ArrowLink, Tabs } from './apertura';
import { CourseEnrollments } from './course-enrollments';
import { CoursePresentationEditor } from './course-presentation-editor';
import { CourseTeachingAccess } from './course-teaching-access';
import { CourseWorkspace } from './course-workspace';
import { ResponseConfirmDialog } from './response-confirm-dialog';

type ManagementTab = 'content' | 'people' | 'grades' | 'settings';

export function CourseManagement({
  course,
  session,
  onSaved,
  onRefresh,
  onAccessLost,
}: {
  course: Course;
  session: AccountSession;
  onSaved: (course: Course) => void;
  onRefresh: () => void;
  onAccessLost: () => void;
}) {
  const { t, date } = useLocale();
  const [tab, setTab] = useState<ManagementTab>('content');
  const [pending, setPending] = useState<ManagementTab | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const access = courseManagementAccess(session, course);
  if (!access.enabled) return null;
  function change(value: ManagementTab) {
    if (value === tab) return;
    if (root.current?.querySelector('[data-course-editing="true"]')) setPending(value);
    else setTab(value);
  }
  return (
    <div ref={root}>
      <Tabs
        label={t('aula.course.management')}
        value={tab}
        onChange={change}
        items={[
          {
            value: 'content',
            label: t('aula.course.content'),
            content: (
              <CourseWorkspace
                course={course}
                reading={false}
                canWrite={false}
                mode="content"
                onAccessLost={onAccessLost}
              />
            ),
          },
          {
            value: 'people',
            label: t('aula.course.people'),
            content: (
              <section aria-label={t('aula.course.people')}>
                {access.teachers && <CourseTeachingAccess courseId={course.id} />}
                {access.students && <CourseEnrollments courseId={course.id} />}
                {!access.teachers && !access.students && (
                  <p>{t('aula.course.peopleUnavailable')}</p>
                )}
              </section>
            ),
          },
          {
            value: 'grades',
            label: t('aula.course.grades'),
            content: (
              <section>
                <h2>{t('aula.course.grades')}</h2>
                {access.grades ? (
                  <>
                    <p>{t('aula.course.gradebookHelp')}</p>
                    <ArrowLink href={courseGradebookHref(course.id)}>
                      {t('aula.course.openGradebook')}
                    </ArrowLink>
                  </>
                ) : (
                  <p>{t('aula.course.gradesUnavailable')}</p>
                )}
              </section>
            ),
          },
          {
            value: 'settings',
            label: t('aula.course.settings'),
            content: (
              <section aria-label={t('aula.course.settings')}>
                <h2>{t('aula.course.settings')}</h2>
                {access.presentation && (
                  <CoursePresentationEditor
                    course={course}
                    onSaved={onSaved}
                    onRefresh={onRefresh}
                  />
                )}
                {access.layout && (
                  <CourseWorkspace
                    course={course}
                    reading={false}
                    canWrite={false}
                    mode="settings"
                    onAccessLost={onAccessLost}
                  />
                )}
                {!access.presentation && !access.layout && (
                  <p>{t('aula.course.settingsUnavailable')}</p>
                )}
                {course.permissions.includes('course:preview') && (
                  <ArrowLink href={'/administracion/cursos/' + course.id + '/vista-estudiante'}>
                    {t('course.previewOpen')}
                  </ArrowLink>
                )}
                <p>{t('course.createdAt', { date: date(course.createdAt) })}</p>
              </section>
            ),
          },
        ]}
      />
      <ResponseConfirmDialog
        open={pending !== null}
        title={t('aula.course.discardTitle')}
        description={t('aula.course.discardHelp')}
        confirmLabel={t('aula.course.discardContinue')}
        cancelLabel={t('submission.keepWriting')}
        busy={false}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) setTab(pending);
          setPending(null);
        }}
      />
    </div>
  );
}
