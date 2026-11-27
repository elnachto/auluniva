'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { courseEnrollments, saveEnrollment, type Enrollment } from '../lib/student-client';
import { errorKey } from '../lib/ui-error';
export function useCourseEnrollments({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [page, setPage] = useState<{ enrollments: Enrollment[]; nextCursor: string | null } | null>(
      null,
    ),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: Enrollment | null } | null>(null),
    [active, setActive] = useState(true),
    [blocked, setBlocked] = useState(false),
    [accountId, setAccountId] = useState(''),
    [saved, setSaved] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef('course-enrollment-add'),
    restore = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void courseEnrollments(courseId, after, abort.signal)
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
        document.getElementById(opener.current) ?? document.getElementById('course-enrollment-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: Enrollment | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setAccountId(row?.accountId ?? '');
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
      await saveEnrollment(courseId, accountId, editor.row, active);
      setEditor(null);
      setAccountId('');
      setSaved(true);
      setPage(null);
      setLoading(true);
      setAfter(null);
      setAttempt((v) => v + 1);
      restore.current = true;
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['student.conflict', 'student.duplicate', 'error.unconfirmed'].includes(key))
        setBlocked(true);
      if (['error.access', 'student.unavailable'].includes(key)) {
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
