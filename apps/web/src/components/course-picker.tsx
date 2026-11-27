'use client';
import { useEffect, useId, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { readCourseOverview, type Course } from '../lib/course-client';
import { errorKey } from '../lib/ui-error';

export function CoursePicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  const [q, setQ] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(
      () => {
        readCourseOverview({ q, sort: 'name', after: null, favorites: null }, abort.signal)
          .then((r) => {
            if (!abort.signal.aborted) {
              setCourses(r.courses);
              setError(null);
            }
          })
          .catch((e) => {
            if (!abort.signal.aborted) setError(errorKey(e));
          });
      },
      q ? 250 : 0,
    );
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [q]);
  return (
    <div className="institution-field course-picker">
      <label htmlFor={id + '-q'}>{t('admin.coursePicker.search')}</label>
      <input
        id={id + '-q'}
        type="search"
        value={q}
        maxLength={120}
        disabled={disabled}
        onChange={(e) => setQ(e.target.value)}
      />
      <label htmlFor={id + '-course'}>{t('admin.coursePicker.course')}</label>
      <select
        id={id + '-course'}
        required
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t('admin.coursePicker.choose')}</option>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} · {c.code.toUpperCase()}
          </option>
        ))}
      </select>
      {error && <p role="alert">{t(error)}</p>}
    </div>
  );
}
