'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import type { AcademicReference } from '../lib/academics-client';
import { courseCodePattern } from '../lib/course-code';
import { createCourse, type Course } from '../lib/course-client';
import { errorKey } from '../lib/ui-error';
import { AcademicReferencePicker } from './academic-reference-picker';
import { PillButton } from './apertura';

const empty = { name: '', code: '', description: '' };

export function CourseCreateForm({ onCreated }: { onCreated: (course: Course) => void }) {
  const { t } = useLocale();
  const [draft, setDraft] = useState(empty);
  const [subject, setSubject] = useState<AcademicReference | null>(null);
  const [period, setPeriod] = useState<AcademicReference | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [created, setCreated] = useState<Course | null>(null);
  const [lost, setLost] = useState(false);
  const field = (key: keyof typeof empty) => ({
    value: draft[key],
    disabled: busy,
    onChange: (e: { target: { value: string } }) => {
      const value = e.target.value;
      setDraft((d) => ({ ...d, [key]: value }));
    },
  });
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !subject) return;
    setBusy(true);
    setError(null);
    setCreated(null);
    try {
      const course = await createCourse({
        ...draft,
        subjectId: subject.id,
        periodId: period?.id ?? null,
      });
      setCreated(course);
      setDraft(empty);
      onCreated(course);
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      setBusy(false);
    }
  }
  if (lost)
    return (
      <p className="status-message" data-state="unavailable" role="alert">
        {t('error.access')}
      </p>
    );
  return (
    <section className="course-create" aria-labelledby="course-create-title">
      <h2 id="course-create-title">{t('admin.courses.createTitle')}</h2>
      <p>{t('admin.courses.createHelp')}</p>
      <form className="course-create-form" onSubmit={submit} aria-busy={busy}>
        <AcademicReferencePicker
          kind="subjects"
          value={subject}
          disabled={busy}
          onChange={(value) => {
            setSubject(value);
            if (value && !draft.name) setDraft((d) => ({ ...d, name: value.name }));
          }}
          onAccessLost={() => setLost(true)}
        />
        <AcademicReferencePicker
          kind="periods"
          value={period}
          disabled={busy}
          onChange={setPeriod}
          onAccessLost={() => setLost(true)}
        />
        <div className="institution-field">
          <label htmlFor="course-create-name">{t('admin.courses.name')}</label>
          <input
            id="course-create-name"
            required
            minLength={2}
            maxLength={160}
            {...field('name')}
          />
        </div>
        <div className="institution-field">
          <label htmlFor="course-create-code">{t('admin.courses.code')}</label>
          <input
            id="course-create-code"
            required
            pattern={courseCodePattern}
            maxLength={40}
            aria-describedby="course-create-code-help"
            {...field('code')}
          />
          <p id="course-create-code-help" className="teacher-note">
            {t('admin.courses.codeHelp')}
          </p>
        </div>
        <div className="institution-field">
          <label htmlFor="course-create-description">{t('admin.courses.description')}</label>
          <textarea
            id="course-create-description"
            rows={3}
            maxLength={4000}
            {...field('description')}
          />
        </div>
        <div className="roster-actions">
          <PillButton type="submit" disabled={busy || !subject} arrow="right">
            {t(busy ? 'account.wait' : 'admin.courses.create')}
          </PillButton>
          {error && (
            <p className="inline-feedback" data-state="error" role="alert">
              {t(error)}
            </p>
          )}
          {created && (
            <p className="inline-feedback" data-state="ok" role="status">
              {t('admin.courses.created', { name: created.name })}{' '}
              <Link href={'/administracion/cursos/' + created.id}>{t('admin.courses.open')}</Link>
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
