'use client';
import { calendarDay } from '@auluniva/scheduling';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import {
  readAssignments,
  saveAssignment,
  type AssignmentPage,
  type AssignmentState,
  type AssignmentUnit,
  type CourseAssignment,
} from '../lib/assignment-client';
import type { ContentFormat } from '../lib/rich-text';
import { errorKey } from '../lib/ui-error';
import { createScheduleDraft, resolveScheduleDraft } from './assignment-schedule';
const emptyDraft = {
  timing: createScheduleDraft(null),
  title: '',
  instructions: '',
  format: 'plain' as ContentFormat,
  dueDate: '',
  acceptingResponses: true,
  state: 'draft' as AssignmentState,
  unit: null as AssignmentUnit | null,
};

export function useCourseAssignments({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  title,
  unit,
  canWrite = false,
  mayReview = false,
  mayFeedback = false,
  mayGrade = false,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  title?: string;
  unit?: AssignmentUnit;
  canWrite?: boolean;
  mayReview?: boolean;
  mayFeedback?: boolean;
  mayGrade?: boolean;
}) {
  const { t, locale } = useLocale();
  const prefix = useId();
  const id = (key: string) => prefix + '-' + key;
  const [page, setPage] = useState<AssignmentPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: CourseAssignment | null } | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const opener = useRef(id('assignment-add'));
  const restore = useRef(false);
  const managing = mayManage && !publishedOnly;
  const Heading = unit ? ('h4' as const) : ('h2' as const);
  const ItemHeading = unit ? ('h5' as const) : ('h3' as const);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readAssignments(courseId, after, publishedOnly, abort.signal, unit?.id)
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
  }, [courseId, after, publishedOnly, attempt, unit?.id]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      first.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById(id('assignment-add'))
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: CourseAssignment | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setDraft(
      row
        ? {
            timing: createScheduleDraft(row.schedule),
            title: row.title,
            instructions: row.instructions,
            format: row.format ?? 'plain',
            dueDate: row.dueDate ?? '',
            acceptingResponses: row.acceptingResponses,
            state: row.state,
            unit: row.unit,
          }
        : {
            ...emptyDraft,
            timing: createScheduleDraft(null, Intl.DateTimeFormat().resolvedOptions().timeZone),
            unit: unit ?? null,
          },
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
      const resolved = resolveScheduleDraft(draft.timing);
      if (resolved.error) {
        setError(resolved.error);
        return;
      }
      const { unit: selectedUnit, timing, ...fields } = draft;
      await saveAssignment(courseId, editor.row, {
        ...fields,
        schedule: resolved.schedule,
        dueDate: resolved.schedule
          ? calendarDay(resolved.schedule.dueAt, resolved.schedule.timeZone)
          : fields.dueDate,
        unitId: selectedUnit?.id ?? null,
      });
      setSaved(true);
      refresh();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['assignment.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'assignment.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }

  return {
    t,
    locale,
    id,
    page,
    after,
    setAfter,
    setAttempt,
    loading,
    busy,
    blocked,
    saved,
    setSaved,
    error,
    editor,
    draft,
    setDraft,
    dialog,
    first,
    managing,
    Heading,
    ItemHeading,
    open,
    close,
    refresh,
    submit,
    courseId,
    publishedOnly,
    onAccessLost,
    title,
    unit,
    canWrite,
    mayReview,
    mayFeedback,
    mayGrade,
  };
}
