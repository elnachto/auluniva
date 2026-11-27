'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import {
  moveUnit,
  readUnits,
  saveUnit,
  type CourseUnit,
  type UnitPage,
} from '../lib/course-structure-client';
import type { ContentFormat } from '../lib/rich-text';
import { errorKey } from '../lib/ui-error';
type UnitState = CourseUnit['state'];
const emptyDraft = {
  title: '',
  content: '',
  state: 'draft' as UnitState,
  format: 'plain' as ContentFormat,
};
export function useCourseUnits({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  view,
  title,
  mayManageAssignments,
  canWrite = false,
  mayReview = false,
  mayFeedback = false,
  mayGrade = false,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  view: 'list' | 'cards';
  title: string;
  mayManageAssignments: boolean;
  canWrite?: boolean;
  mayReview?: boolean;
  mayFeedback?: boolean;
  mayGrade?: boolean;
}) {
  const { t } = useLocale();
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [page, setPage] = useState<UnitPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: CourseUnit | null } | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const opener = useRef('learning-unit-add');
  const restore = useRef(false);
  const managing = mayManage && !publishedOnly;
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readUnits(courseId, after, publishedOnly, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [courseId, after, publishedOnly, attempt]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      first.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById('learning-unit-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: CourseUnit | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setDraft(
      row
        ? {
            title: row.title,
            content: row.content,
            state: row.state,
            format: row.format ?? 'plain',
          }
        : emptyDraft,
    );
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    if (blocked) {
      refresh();
      return;
    }
    setEditor(null);
    setDraft(emptyDraft);
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  function refresh() {
    setSelectedUnit(null);
    setBlocked(false);
    setError(null);
    setPage(null);
    setLoading(true);
    setEditor(null);
    setDraft(emptyDraft);
    setAfter(null);
    setAttempt((v) => v + 1);
    restore.current = true;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editor || busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      await saveUnit(courseId, editor.row, draft);
      setSaved(true);
      refresh();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['structure.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'structure.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  async function move(row: CourseUnit, direction: 'up' | 'down') {
    if (busy || blocked) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    opener.current = 'learning-unit-edit-' + row.id;
    try {
      await moveUnit(courseId, row, direction);
      setSaved(true);
      refresh();
    } catch (e) {
      const k = errorKey(e);
      setError(k);
      if (['structure.conflict', 'error.unconfirmed'].includes(k)) setBlocked(true);
      if (['error.access', 'structure.unavailable'].includes(k)) {
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  return {
    t,
    selectedUnit,
    setSelectedUnit,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    blocked,
    setBlocked,
    saved,
    setSaved,
    error,
    editor,
    draft,
    setDraft,
    dialog,
    first,
    managing,
    open,
    close,
    refresh,
    submit,
    move,
    courseId,
    mayManage,
    publishedOnly,
    onAccessLost,
    view,
    title,
    mayManageAssignments,
    canWrite,
    mayReview,
    mayFeedback,
    mayGrade,
  };
}
