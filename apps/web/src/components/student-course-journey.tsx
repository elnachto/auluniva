'use client';

import { useEffect, useState } from 'react';
import { formatDate, formatDateTime } from '../lib/format-date';
import { useLocale } from '../i18n/locale-provider';
import { readCourse, type Course } from '../lib/course-client';
import { readAssignments, type CourseAssignment } from '../lib/assignment-client';
import { readUnits, type CourseUnit } from '../lib/course-structure-client';
import { listCourseQuizzes, type CourseQuiz } from '../lib/quiz-client';
import {
  fileDownloadUrl,
  formatFileSize,
  listCourseMaterials,
  type CourseMaterial,
} from '../lib/files-client';
import {
  ActivityMark,
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  ProgressRing,
  Tabs,
  VolumeObject,
} from './apertura';
import { CourseAssignments } from './course-assignments';
import { CourseAnnouncements } from './course-announcements';
import { CourseForums } from './course-forums';
import { RichContent } from './rich-content';
import { StudentGradesView } from './student-grades-view';

export function StudentCourseJourney({ id }: { id: string }) {
  const { t, locale } = useLocale();
  const [course, setCourse] = useState<Course | null>(null);
  const [units, setUnits] = useState<CourseUnit[]>([]);
  const [assignments, setAssignments] = useState<CourseAssignment[]>([]);
  const [quizzes, setQuizzes] = useState<CourseQuiz[]>([]);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [tab, setTab] = useState<
    'units' | 'assignments' | 'quizzes' | 'forums' | 'grades' | 'announcements'
  >('units');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void Promise.all([
      readCourse(id, false, controller.signal).catch(() => null),
      readUnits(id, null, true, controller.signal).catch(() => ({ units: [], nextCursor: null })),
      readAssignments(id, null, true, controller.signal).catch(() => ({
        assignments: [],
        nextCursor: null,
      })),
      listCourseQuizzes(id, true, controller.signal).catch(() => ({ quizzes: [] })),
      listCourseMaterials(id, true, controller.signal).catch(() => ({ materials: [] })),
    ])
      .then(([courseRes, unitsRes, assignRes, quizzesRes, materialsRes]) => {
        if (controller.signal.aborted) return;
        setCourse(courseRes);
        setUnits(unitsRes.units);
        setAssignments(assignRes.assignments);
        setQuizzes(quizzesRes.quizzes);
        setMaterials(materialsRes.materials);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  if (loading) return <p role="status">{t('course.loading')}</p>;
  if (!course) {
    return (
      <EmptyState
        kind="material"
        title={t('course.viewTitle')}
        description={t('error.access')}
        action={
          <ArrowLink href="/aula/cursos" tone="brand">
            {t('course.back')}
          </ArrowLink>
        }
      />
    );
  }

  const totalActivities = assignments.length + quizzes.length;
  const doneQuizzes = quizzes.filter((q) => (q.myAttempts?.bestScoreUnits ?? null) !== null).length;
  const progressPercent = totalActivities > 0 ? Math.round((doneQuizzes / totalActivities) * 100) : 0;

  const generalAssignments = assignments.filter((a) => !a.unit);
  const generalQuizzes = quizzes.filter((q) => !q.unit);

  const unitsPanel =
    units.length === 0 && generalAssignments.length === 0 && generalQuizzes.length === 0 ? (
      <EmptyState
        kind="material"
        title={t('studentCourse.emptyUnitsTitle')}
        description={t('studentCourse.emptyUnitsBody')}
        action={
          <ArrowLink href="/aula/cursos" tone="brand">
            {t('course.back')}
          </ArrowLink>
        }
      />
    ) : (
      <div className="ap3-journey-units">
        {units.map((unit) => {
          const unitMaterials = materials.filter((m) => m.unit?.id === unit.id);
          const unitAssignments = assignments.filter((a) => a.unit?.id === unit.id);
          const unitQuizzes = quizzes.filter((q) => q.unit?.id === unit.id);
          return (
            <section key={unit.id} className="ap3-journey-unit" aria-labelledby={`unit-${unit.id}`}>
              <div className="ap3-journey-unit-head">
                <h2 id={`unit-${unit.id}`}>{unit.title}</h2>
              </div>
              {unit.content ? (
                <div className="ap3-journey-unit-summary">
                  <RichContent value={unit.content} format={unit.format} />
                </div>
              ) : null}
              <ul className="ap3-journey-rows">
                {unitMaterials.map((m) => (
                  <li key={m.id} className="ap3-journey-row">
                    <ActivityMark kind="material" label={t('files.materialLabel')} />
                    <div>
                      <strong>{m.title}</strong>
                      <span className="ap3-journey-meta">
                        {m.file
                          ? `${m.file.name} · ${formatFileSize(m.file.byteSize)}`
                          : m.description || m.externalUrl}
                      </span>
                    </div>
                    {m.file ? (
                      <a
                        className="ap3-arrow-link ap3-arrow-link--brand"
                        href={fileDownloadUrl(course.id, m.file.id)}
                      >
                        <span>{t('files.download')}</span>
                        <span aria-hidden="true">↓</span>
                      </a>
                    ) : m.externalUrl ? (
                      <a
                        className="ap3-arrow-link ap3-arrow-link--brand"
                        href={m.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{t('files.openLink')}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    ) : null}
                  </li>
                ))}
                {unitAssignments.map((a) => (
                  <li key={a.id} className="ap3-journey-row">
                    <ActivityMark kind="assignment" label={t('calendar.sourceAssignment')} />
                    <div>
                      <strong>{a.title}</strong>
                      {a.dueDate ? (
                        <span className="ap3-journey-meta">{formatDate(a.dueDate, locale)}</span>
                      ) : null}
                    </div>
                    <ArrowLink onClick={() => setTab('assignments')} tone="brand">
                      {t('studentCourse.openAssignment')}
                    </ArrowLink>
                  </li>
                ))}
                {unitQuizzes.map((q) => {
                  const done = (q.myAttempts?.bestScoreUnits ?? null) !== null;
                  return (
                    <li key={q.id} className="ap3-journey-row">
                      <ActivityMark kind="quiz" label={t('calendar.sourceQuiz')} />
                      <div>
                        <strong>{q.title}</strong>
                        <span className="ap3-journey-meta">
                          {q.closeAt
                            ? formatDateTime(q.closeAt, locale, q.timeZone ?? undefined)
                            : `${q.questionCount}`}
                        </span>
                      </div>
                      <ArrowLink href={`/aula/cursos/${course.id}/cuestionarios/${q.id}`} tone="brand">
                        {done ? t('studentCourse.done') : t('studentCourse.takeQuiz')}
                      </ArrowLink>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {generalAssignments.length > 0 || generalQuizzes.length > 0 ? (
          <section className="ap3-journey-unit" aria-labelledby="unit-general">
            <div className="ap3-journey-unit-head">
              <h2 id="unit-general">{t('studentCourse.noUnit')}</h2>
            </div>
            <ul className="ap3-journey-rows">
              {generalAssignments.map((a) => (
                <li key={a.id} className="ap3-journey-row">
                  <ActivityMark kind="assignment" label={t('calendar.sourceAssignment')} />
                  <div>
                    <strong>{a.title}</strong>
                    {a.dueDate ? (
                      <span className="ap3-journey-meta">{formatDate(a.dueDate, locale)}</span>
                    ) : null}
                  </div>
                  <ArrowLink onClick={() => setTab('assignments')} tone="brand">
                    {t('studentCourse.openAssignment')}
                  </ArrowLink>
                </li>
              ))}
              {generalQuizzes.map((q) => (
                <li key={q.id} className="ap3-journey-row">
                  <ActivityMark kind="quiz" label={t('calendar.sourceQuiz')} />
                  <div>
                    <strong>{q.title}</strong>
                    {q.closeAt ? (
                      <span className="ap3-journey-meta">
                        {formatDateTime(q.closeAt, locale, q.timeZone ?? undefined)}
                      </span>
                    ) : null}
                  </div>
                  <ArrowLink href={`/aula/cursos/${course.id}/cuestionarios/${q.id}`} tone="brand">
                    {t('studentCourse.takeQuiz')}
                  </ArrowLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    );

  const quizzesPanel =
    quizzes.length === 0 ? (
      <EmptyState
        kind="quiz"
        title={t('studentCourse.emptyQuizzesTitle')}
        description={t('studentCourse.emptyQuizzesBody')}
        action={
          <ArrowLink onClick={() => setTab('units')} tone="brand">
            {t('studentCourse.unitsTab')}
          </ArrowLink>
        }
      />
    ) : (
      <ul className="ap3-journey-rows">
        {quizzes.map((q) => (
          <li key={q.id} className="ap3-journey-row">
            <ActivityMark kind="quiz" label={t('calendar.sourceQuiz')} />
            <div>
              <strong>{q.title}</strong>
              <span className="ap3-journey-meta">
                {q.closeAt
                  ? formatDateTime(q.closeAt, locale, q.timeZone ?? undefined)
                  : `${q.maxAttempts}`}
              </span>
            </div>
            <PillButton size="sm" href={`/aula/cursos/${course.id}/cuestionarios/${q.id}`} arrow="up-right">
              {t('studentCourse.takeQuiz')}
            </PillButton>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="ap3-canvas ap3-student-journey">
      <div style={{ marginBottom: '0.5rem' }}>
        <ArrowLink href="/aula/cursos">{t('course.back')}</ArrowLink>
      </div>

      <PageHeading
        primary={`${course.name}.`}
        secondary={t('studentCourse.journeyShort')}
        lead={`${course.code.toUpperCase()}${course.description ? ` · ${course.description}` : ''}`}
        actions={
          totalActivities > 0 ? (
            <ProgressRing
              value={progressPercent}
              label={t('studentHome.progressLabel')}
              detail={t('studentHome.progressDetail', {
                done: String(doneQuizzes),
                total: String(totalActivities),
              })}
            />
          ) : undefined
        }
        aside={<VolumeObject kind="material" size="lg" />}
      />

      <Tabs
        label={t('studentCourse.sectionLabel')}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'units', label: t('studentCourse.unitsTab'), count: units.length, content: unitsPanel },
          {
            value: 'assignments',
            label: t('studentCourse.assignmentsTab'),
            count: assignments.length,
            content: (
              <CourseAssignments
                courseId={course.id}
                mayManage={false}
                publishedOnly
                canWrite
                onAccessLost={() => {}}
              />
            ),
          },
          { value: 'quizzes', label: t('studentCourse.quizzesTab'), count: quizzes.length, content: quizzesPanel },
          {
            value: 'forums',
            label: t('forums.tabLabel'),
            content: <CourseForums courseId={course.id} />,
          },
          {
            value: 'grades',
            label: t('studentCourse.gradesTab'),
            content: <StudentGradesView courseId={course.id} />,
          },
          {
            value: 'announcements',
            label: t('studentCourse.announcementsTab'),
            content: (
              <CourseAnnouncements
                courseId={course.id}
                mayManage={false}
                publishedOnly
                onAccessLost={() => {}}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
