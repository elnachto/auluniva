'use client';

import { useEffect, useRef, useState } from 'react';
import {
  readReceivedResponse,
  publishFeedback,
  publishGrade,
  type SubmissionGrade,
} from '../lib/submission-client';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';

export function useSubmissionCorrection(course: string, assignment: string, submissionId: string) {
  const [submission, setSubmission] = useState<Awaited<
    ReturnType<typeof readReceivedResponse>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<'grade' | 'feedback' | null>(null);
  const [feedback, setFeedback] = useState('');
  const [attempt, setAttempt] = useState(0);
  const live = useRef(true);
  const saving = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    live.current = true;
    setLoading(true);
    setError(null);
    setSubmission(null);
    setEditor(null);
    setBlocked(false);
    void readReceivedResponse(course, assignment, submissionId, abort.signal)
      .then((value) => {
        if (!abort.signal.aborted) setSubmission(value);
      })
      .catch((cause) => {
        if (!abort.signal.aborted) setError(errorKey(cause));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => {
      live.current = false;
      abort.abort();
    };
  }, [course, assignment, submissionId, attempt]);

  async function grade(
    score: number,
    reason: string | null,
    onSaved: (value: SubmissionGrade) => void,
  ) {
    if (!submission || saving.current || blocked) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const value = await publishGrade(
        course,
        assignment,
        submissionId,
        submission.grade?.version ?? 0,
        score,
        reason,
      );
      if (!live.current) return;
      setSubmission((current) => (current ? { ...current, grade: value } : current));
      setEditor(null);
      setNotice('grade.saved');
      onSaved(value);
    } catch (cause) {
      if (live.current) {
        const key = errorKey(cause);
        setError(key);
        if (key !== 'error.invalidInput') setBlocked(true);
      }
    } finally {
      saving.current = false;
      if (live.current) setBusy(false);
    }
  }

  async function publish() {
    if (!submission || !feedback.trim() || saving.current || blocked) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const value = await publishFeedback(course, assignment, submissionId, feedback);
      if (!live.current) return;
      setSubmission((current) => (current ? { ...current, feedback: value } : current));
      setFeedback('');
      setEditor(null);
      setNotice('feedback.saved');
    } catch (cause) {
      if (live.current) {
        setError(errorKey(cause));
        setBlocked(true);
      }
    } finally {
      saving.current = false;
      if (live.current) setBusy(false);
    }
  }
  return {
    submission,
    loading,
    busy,
    blocked,
    error,
    notice,
    editor,
    setEditor,
    feedback,
    setFeedback,
    grade,
    publish,
    reload: () => {
      if (!saving.current) setAttempt((value) => value + 1);
    },
  };
}
