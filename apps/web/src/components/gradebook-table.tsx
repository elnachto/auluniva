'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import {
  gradebookCsvUrl,
  readCourseGradebook,
  saveGradebookCategories,
  type CourseGradebook,
} from '../lib/gradebook-client';
import { ActivityMark, ArrowLink, EmptyState, PageHeading, PillButton, VolumeObject } from './apertura';

export function GradebookTable({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [book, setBook] = useState<CourseGradebook | null>(null);
  const [assignWeight, setAssignWeight] = useState('60');
  const [quizWeight, setQuizWeight] = useState('40');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await readCourseGradebook(courseId);
      setBook(data);
      const aCat = data.categories.find((c) => c.source === 'assignment');
      const qCat = data.categories.find((c) => c.source === 'quiz');
      if (aCat) setAssignWeight(String(aCat.weightPercent));
      if (qCat) setQuizWeight(String(qCat.weightPercent));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [courseId]);

  async function handleSaveWeights(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await saveGradebookCategories(courseId, [
        { name: t('studentCourse.assignmentsTab'), source: 'assignment', weightPercent: Number(assignWeight) },
        { name: t('studentCourse.quizzesTab'), source: 'quiz', weightPercent: Number(quizWeight) },
      ]);
      setMessage(t('gradebook.savedWeights'));
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  return (
    <div className="ap3-canvas">
      <div style={{ marginBottom: '0.5rem' }}>
        <ArrowLink href={`/administracion/cursos/${courseId}`}>{t('quiz.backToCourse')}</ArrowLink>
      </div>

      <PageHeading
        primary={t('gradebook.headingPrimary')}
        secondary={t('gradebook.headingSecondary')}
        actions={
          <a className="ap3-pill-button" href={gradebookCsvUrl(courseId)}>
            <span>{t('gradebook.exportCsv')}</span>
            <span aria-hidden="true">↓</span>
          </a>
        }
        aside={<VolumeObject kind="grade" size="md" />}
      />

      {error ? (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="status-message" data-state="available" role="status">
          {message}
        </p>
      ) : null}

      <form className="ap3-weights-bar" onSubmit={(e) => void handleSaveWeights(e)}>
        <label>
          {t('gradebook.assignmentsWeight')}
          <input
            type="number"
            min={0}
            max={100}
            value={assignWeight}
            onChange={(e) => setAssignWeight(e.target.value)}
          />
        </label>
        <label>
          {t('gradebook.quizzesWeight')}
          <input
            type="number"
            min={0}
            max={100}
            value={quizWeight}
            onChange={(e) => setQuizWeight(e.target.value)}
          />
        </label>
        <PillButton type="submit" size="sm" tone="quiet">
          {t('gradebook.saveWeights')}
        </PillButton>
      </form>

      {loading ? (
        <p role="status">{t('account.loading')}</p>
      ) : !book || book.rows.length === 0 ? (
        <EmptyState
          kind="grade"
          title={t('gradebook.emptyTitle')}
          description={t('gradebook.emptyBody')}
          action={
            <ArrowLink href={`/administracion/cursos/${courseId}`} tone="brand">
              {t('course.back')}
            </ArrowLink>
          }
        />
      ) : (
        <div className="ap3-gradebook-scroll">
          <table className="ap3-gradebook-table">
            <thead>
              <tr>
                <th>{t('gradebook.studentColumn')}</th>
                {book.items.map((item) => (
                  <th key={item.id}>
                    <ActivityMark
                      kind={item.source === 'quiz' ? 'quiz' : 'assignment'}
                      label={item.title}
                    />
                  </th>
                ))}
                <th>{t('gradebook.finalColumn')}</th>
              </tr>
            </thead>
            <tbody>
              {book.rows.map((row) => (
                <tr key={row.studentId}>
                  <td className="ap3-gradebook-student">{row.studentName}</td>
                  {book.items.map((item) => {
                    const cell = row.cells[item.id];
                    return (
                      <td key={item.id} className="ap3-gradebook-num">
                        {cell?.percent !== null && cell?.percent !== undefined
                          ? `${cell.percent.toFixed(1)}%`
                          : '—'}
                      </td>
                    );
                  })}
                  <td className="ap3-gradebook-final">
                    {row.finalPercent !== null ? `${row.finalPercent.toFixed(1)}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
