'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { saveTeachingGrant, teachingGrants, type TeachingGrant } from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';
export function useCourseTeachingAccess({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [page, setPage] = useState<{ grants: TeachingGrant[]; nextCursor: string | null } | null>(
      null,
    ),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: TeachingGrant | null } | null>(null),
    [edit, setEdit] = useState(false),
    [announcements, setAnnouncements] = useState(false),
    [assignments, setAssignments] = useState(false),
    [structure, setStructure] = useState(false),
    [review, setReview] = useState(false),
    [feedback, setFeedback] = useState(false),
    [grade, setGrade] = useState(false),
    [active, setActive] = useState(true),
    [blocked, setBlocked] = useState(false),
    [accountId, setAccountId] = useState(''),
    [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef('course-teaching-add'),
    restore = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void teachingGrants(courseId, after, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) {
          setError(errorKey(e));
          setEditor(null);
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [courseId, after, attempt]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      dialog.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById('course-teaching-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: TeachingGrant | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setAccountId(row?.accountId ?? '');
    setEdit(row?.capabilities.includes('course:update') ?? false);
    setAnnouncements(row?.capabilities.includes('announcement:manage') ?? false);
    setAssignments(row?.capabilities.includes('assignment:manage') ?? false);
    setStructure(row?.capabilities.includes('course:structure') ?? false);
    setReview(row?.capabilities.includes('submission:review') ?? false);
    setFeedback(row?.capabilities.includes('submission:feedback') ?? false);
    setGrade(row?.capabilities.includes('submission:grade') ?? false);
    setActive(row?.active ?? true);
    setBlocked(false);
    setError(null);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setAccountId('');
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editor || busy || blocked || !accountId) return;
    setBusy(true);
    setError(null);
    try {
      await saveTeachingGrant(
        courseId,
        accountId,
        editor.row,
        edit,
        active,
        announcements,
        assignments,
        structure,
        review,
        feedback,
        grade,
      );
      setEditor(null);
      setAccountId('');
      setSaved(true);
      setAfter(null);
      setAttempt((v) => v + 1);
      restore.current = true;
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['teaching.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'teaching.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
      }
    } finally {
      setBusy(false);
    }
  }

  return {
    t,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    error,
    editor,
    edit,
    setEdit,
    announcements,
    setAnnouncements,
    assignments,
    setAssignments,
    structure,
    setStructure,
    review,
    setReview,
    feedback,
    setFeedback,
    grade,
    setGrade,
    active,
    setActive,
    blocked,
    accountId,
    setAccountId,
    saved,
    dialog,
    open,
    close,
    submit,
  };
}
