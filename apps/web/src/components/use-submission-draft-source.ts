'use client';

import { useEffect, useRef, useState } from 'react';
import { createDraftAutosave, type DraftAutosaveState } from '../lib/draft-autosave';
import {
  myResponse,
  saveResponse,
  type MyResponse,
  type WrittenSubmission,
} from '../lib/submission-client';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';

const clean: DraftAutosaveState = { saving: false, dirty: false, blocked: false, error: null };

export function useSubmissionDraftSource(courseId: string, assignmentId: string) {
  const [mine, setMine] = useState<MyResponse | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [autosave, setAutosave] = useState(clean);
  const [error, setError] = useState<MessageKey | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [sendBlocked, setSendBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const queue = useRef<ReturnType<typeof createDraftAutosave<WrittenSubmission>> | null>(null);
  const currentText = useRef('');
  const saved = useRef<WrittenSubmission | null>(null);
  const recovering = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    let live = true;
    setLoading(true);
    queue.current?.dispose();
    void myResponse(courseId, assignmentId, abort.signal)
      .then((value) => {
        if (!live) return;
        saved.current = value.submission;
        setMine(value);
        setError(null);
        setSendBlocked(false);
        setAutosave(clean);
        const keepLocal =
          recovering.current &&
          currentText.current !== (value.submission?.body ?? '') &&
          value.submission?.state !== 'submitted';
        setRecovery(keepLocal);
        if (!keepLocal) {
          currentText.current = value.submission?.body ?? '';
          setText(currentText.current);
        }
        queue.current = createDraftAutosave({
          initial: value.submission,
          assignmentVersion: value.assignment.version,
          save: (version, assignmentVersion, body) =>
            saveResponse(courseId, assignmentId, version, assignmentVersion, body),
          onSaved: (row) => {
            if (live) {
              saved.current = row;
              setMine((current) => (current ? { ...current, submission: row } : current));
            }
          },
          onState: (state) => {
            if (live) {
              setAutosave(state);
              if (state.error) setError(errorKey(state.error));
            }
          },
        });
        queue.current.pause(
          keepLocal ||
            value.submission?.state === 'submitted' ||
            value.policy === 'closed' ||
            (!!value.submission &&
              value.submission.assignment.version !== value.assignment.version),
        );
      })
      .catch((cause) => {
        if (live) setError(errorKey(cause));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
      abort.abort();
      queue.current?.dispose();
    };
  }, [courseId, assignmentId, attempt]);

  return {
    mine,
    setMine,
    text,
    setText,
    loading,
    autosave,
    error,
    setError,
    recovery,
    setRecovery,
    sendBlocked,
    setSendBlocked,
    setAttempt,
    queue,
    currentText,
    saved,
    recovering,
  };
}
