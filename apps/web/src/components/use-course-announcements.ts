'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import {
  readAnnouncements,
  saveAnnouncement,
  type AnnouncementPage,
  type CourseAnnouncement,
} from '../lib/announcement-client';
import type { ContentFormat } from '../lib/rich-text';
import { errorKey } from '../lib/ui-error';

export function useCourseAnnouncements({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  title,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  title?: string;
}) {
  const { t, locale } = useLocale();
  const date = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, options).format(new Date(value));
  const [page, setPage] = useState<AnnouncementPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: CourseAnnouncement | null } | null>(null);
  const [draft, setDraft] = useState({
    title: '',
    body: '',
    active: true,
    format: 'plain' as ContentFormat,
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const opener = useRef('announcement-add');
  const restore = useRef(false);
  const managing = mayManage && !publishedOnly;
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readAnnouncements(courseId, after, publishedOnly, abort.signal)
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
        document.getElementById(opener.current) ?? document.getElementById('announcement-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: CourseAnnouncement | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setDraft({
      title: row?.title ?? '',
      body: row?.body ?? '',
      active: row?.active ?? true,
      format: row?.format ?? 'plain',
    });
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setDraft({ title: '', body: '', active: true, format: 'plain' as ContentFormat });
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  function refresh() {
    setPage(null);
    setLoading(true);
    setEditor(null);
    setDraft({ title: '', body: '', active: true, format: 'plain' as ContentFormat });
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
      await saveAnnouncement(courseId, editor.row, draft);
      setSaved(true);
      refresh();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['announcement.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'announcement.unavailable'].includes(key)) {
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
    date,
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
    open,
    close,
    refresh,
    submit,
    title,
  };
}
