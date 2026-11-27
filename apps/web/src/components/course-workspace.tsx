'use client';
import { validCourseLayout, type CourseBlock } from '@auluniva/appearance/course-layout';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import type { Course } from '../lib/course-client';
import {
  readCourseLayout,
  saveCourseLayout,
  type CourseLayout,
  type CourseLayoutDocument,
} from '../lib/course-structure-client';
import { errorKey } from '../lib/ui-error';
import { CourseContent } from './course-content';
import { CourseLayoutEditor } from './course-layout-editor';
export function CourseWorkspace({
  course,
  reading,
  canWrite,
  onAccessLost,
  mode = 'full',
}: {
  course: Course;
  reading: boolean;
  canWrite: boolean;
  onAccessLost: () => void;
  mode?: 'full' | 'content' | 'settings';
}) {
  const { t } = useLocale();
  const [layout, setLayout] = useState<CourseLayout | null>(null),
    [draft, setDraft] = useState<CourseLayoutDocument | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [blocked, setBlocked] = useState(false),
    [error, setError] = useState<MessageKey | null>(null),
    [attempt, setAttempt] = useState(0),
    [saved, setSaved] = useState(false);
  const editor = useRef<HTMLDivElement>(null),
    restore = useRef(false);
  const managing =
    course.permissions.includes('course:structure') && !reading && mode !== 'content';
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setLayout(null);
    setDraft(null);
    setError(null);
    setBlocked(false);
    void readCourseLayout(course.id, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setLayout(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [course.id, attempt]);
  useEffect(() => {
    if (draft) editor.current?.focus();
    else if (restore.current && !loading && layout) {
      document.getElementById('course-layout-open')?.focus();
      restore.current = false;
    }
  }, [!!draft, loading, layout]);
  function start() {
    if (!layout) return;
    const { version, updatedAt, ...doc } = layout;
    setDraft(structuredClone(doc));
    setSaved(false);
    setError(null);
    setBlocked(false);
  }
  function cancel() {
    if (busy) return;
    setDraft(null);
    setError(null);
    restore.current = true;
    if (blocked) {
      setLayout(null);
      setLoading(true);
      setAttempt((v) => v + 1);
    }
    setBlocked(false);
  }
  function change(index: number, patch: Partial<CourseBlock>) {
    setDraft((v) =>
      v ? { ...v, blocks: v.blocks.map((b, n) => (n === index ? { ...b, ...patch } : b)) } : null,
    );
  }
  function reorder(index: number, delta: number) {
    setDraft((v) => {
      if (!v) return v;
      const blocks = [...v.blocks];
      [blocks[index], blocks[index + delta]] = [blocks[index + delta], blocks[index]];
      return { ...v, blocks };
    });
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!layout || !draft || busy || blocked || !validCourseLayout(draft)) return;
    setBusy(true);
    setError(null);
    try {
      setLayout(await saveCourseLayout(course.id, layout, draft));
      setDraft(null);
      setSaved(true);
      restore.current = true;
    } catch (e) {
      const k = errorKey(e);
      setError(k);
      if (['structure.conflict', 'error.unconfirmed'].includes(k)) setBlocked(true);
      if (['error.access', 'structure.unavailable'].includes(k)) {
        setDraft(null);
        setLayout(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <p role="status">{t('structure.loading')}</p>;
  if (!layout)
    return (
      <div>
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error ?? 'error.unexpected')}
        </p>
        <button
          type="button"
          className="institution-refresh"
          onClick={() => setAttempt((v) => v + 1)}
        >
          {t('account.refresh')}
        </button>
      </div>
    );
  return (
    <div className="course-workspace" data-course-editing={!!draft}>
      <div className="course-workspace-tools">
        {managing && (
          <button
            id="course-layout-open"
            className="check-button"
            type="button"
            disabled={busy || !!draft}
            onClick={start}
          >
            {t('structure.customize')}
          </button>
        )}
        {draft && (
          <p className="teacher-note" role="status">
            {t('structure.preview')}
          </p>
        )}
        {saved && (
          <p className="institution-feedback" role="status">
            {t('structure.saved')}
          </p>
        )}
      </div>
      <div className={draft ? 'course-studio course-studio--editing' : 'course-studio'}>
        {draft && (
          <CourseLayoutEditor
            editor={editor}
            draft={draft}
            busy={busy}
            blocked={blocked}
            error={error}
            change={change}
            reorder={reorder}
            setDraft={setDraft}
            submit={submit}
            cancel={cancel}
            restore={restore}
            setAttempt={setAttempt}
          />
        )}
        {mode !== 'settings' && (
          <CourseContent
            course={course}
            layout={draft ?? layout}
            studentPreview={reading || !!draft}
            readingLayout={reading}
            canWrite={canWrite && !draft}
            onAccessLost={onAccessLost}
          />
        )}
      </div>
    </div>
  );
}
