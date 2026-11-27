'use client';
import { useEffect, useRef, useState } from 'react';
import type { Course } from '../lib/course-client';
import {
  sectionMessageKeys,
  type CourseLayoutDocument,
  type CourseSectionKey,
} from '../lib/course-structure-client';
import { useLocale } from '../i18n/locale-provider';
import { CourseAnnouncements } from './course-announcements';
import { CourseAssignments } from './course-assignments';
import { CourseUnits } from './course-units';
import { WorkspaceTabs } from './ui/workspace-tabs';
export function CourseContent({
  course,
  layout,
  studentPreview,
  readingLayout = false,
  canWrite = false,
  onAccessLost,
}: {
  course: Course;
  layout: CourseLayoutDocument;
  studentPreview: boolean;
  readingLayout?: boolean;
  canWrite?: boolean;
  onAccessLost: () => void;
}) {
  const { t } = useLocale();
  const [selected, setSelected] = useState<CourseSectionKey | null>(null);
  const sections = layout.blocks.filter((b) => b.enabled);
  const active = sections.find((b) => b.key === selected) ?? sections[0];
  const [wide, setWide] = useState(false);
  const root = useRef<HTMLDivElement>(null),
    focusPanel = useRef(false);
  const entry =
    sections.find((b) => b.key === 'units') ?? sections.find((b) => b.key !== 'overview');
  useEffect(() => {
    if (focusPanel.current) {
      root.current?.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')?.focus();
      focusPanel.current = false;
    }
  }, [selected]);
  useEffect(() => {
    if (!readingLayout) {
      setWide(false);
      return;
    }
    const media = window.matchMedia('(min-width: 72rem)');
    const update = () => setWide(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [readingLayout]);
  if (!active)
    return (
      <p className="responsibility-panel" role="status">
        {t('structure.emptyPreview')}
      </p>
    );
  return (
    <div ref={root} className="course-content course-content--modular">
      <WorkspaceTabs
        label={t('structure.sections')}
        value={active.key}
        onChange={setSelected}
        orientation={readingLayout && wide ? 'vertical' : 'horizontal'}
        items={sections.map((b) => {
          const name = b.label || t(sectionMessageKeys[b.key]);
          const content =
            b.key === 'overview' ? (
              <section
                className="course-overview"
                id="course-overview"
                aria-labelledby="course-about"
              >
                <h2 id="course-about">{name}</h2>
                <div className="course-overview-copy">
                  <p className="course-description">
                    {course.description || t('course.noDescription')}
                  </p>
                  {readingLayout && entry && (
                    <button
                      type="button"
                      className="check-button classroom-start"
                      onClick={() => {
                        focusPanel.current = true;
                        setSelected(entry.key);
                      }}
                    >
                      {t('classroom.openSection', {
                        section: entry.label || t(sectionMessageKeys[entry.key]),
                      })}
                    </button>
                  )}
                </div>
              </section>
            ) : b.key === 'announcements' ? (
              <CourseAnnouncements
                courseId={course.id}
                title={name}
                mayManage={course.permissions.includes('announcement:manage')}
                publishedOnly={studentPreview}
                onAccessLost={onAccessLost}
              />
            ) : b.key === 'units' ? (
              <CourseUnits
                canWrite={canWrite}
                mayGrade={!studentPreview && course.permissions.includes('submission:grade')}
                mayFeedback={!studentPreview && course.permissions.includes('submission:feedback')}
                mayReview={!studentPreview && course.permissions.includes('submission:review')}
                courseId={course.id}
                title={name}
                view={layout.unitView}
                mayManageAssignments={course.permissions.includes('assignment:manage')}
                mayManage={course.permissions.includes('course:structure')}
                publishedOnly={studentPreview}
                onAccessLost={onAccessLost}
              />
            ) : (
              <CourseAssignments
                canWrite={canWrite}
                mayGrade={!studentPreview && course.permissions.includes('submission:grade')}
                mayFeedback={!studentPreview && course.permissions.includes('submission:feedback')}
                mayReview={!studentPreview && course.permissions.includes('submission:review')}
                courseId={course.id}
                title={name}
                mayManage={course.permissions.includes('assignment:manage')}
                publishedOnly={studentPreview}
                onAccessLost={onAccessLost}
              />
            );
          return { value: b.key, label: name, content };
        })}
      />
    </div>
  );
}
