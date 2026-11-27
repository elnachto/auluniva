'use client';
import { useEffect, useRef, useState } from 'react';

import { sendResponse } from '../lib/submission-client';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';
import type { CourseAssignment } from '../lib/assignment-client';
import { useReception } from './assignment-schedule';
import { useSubmissionDraftSource } from './use-submission-draft-source';
import { submissionDecision, type SubmissionDecision } from '../lib/submission-decision';

type Phase = 'idle' | 'preparing' | 'sending' | 'reviewing';

export function useMySubmission(courseId: string, assignment: CourseAssignment) {
  const assignmentId = assignment.id;
  const {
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
  } = useSubmissionDraftSource(courseId, assignmentId);
  const [phase, setPhase] = useState<Phase>('idle');
  const [notice, setNotice] = useState<MessageKey | null>(null);
  const [confirmation, setConfirmation] = useState<SubmissionDecision | null>(null);
  const [closing, setClosing] = useState(false);
  const busy = useRef(false);
  const sent = mine?.submission?.state === 'submitted';
  const changed =
    !!mine?.submission && mine.submission.assignment.version !== mine.assignment.version;
  const blocked = autosave.blocked || sendBlocked;
  const dirty = !!mine && text !== (mine.submission?.body ?? '');
  const reception = useReception(
    mine ? mine.assignment.schedule : assignment.schedule,
    mine?.reception ?? assignment.reception,
    mine?.serverNow ?? assignment.serverNow,
  );
  const closed = reception === 'closed_manual' || reception === 'closed_time';

  useEffect(() => {
    queue.current?.pause(
      closed || changed || !!sent || !!confirmation || recovery || closing || phase !== 'idle',
    );
  }, [closed, changed, sent, confirmation, recovery, closing, phase, loading]);

  useEffect(() => {
    if (closed) setConfirmation(null);
  }, [closed]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || autosave.saving) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, autosave.saving]);

  function edit(value: string) {
    currentText.current = value;
    setText(value);
    setNotice(null);
    queue.current?.edit(value);
  }

  async function save(reviewed = false) {
    if (!mine?.submission && !dirty && !reviewed) return;
    if (
      busy.current ||
      closed ||
      blocked ||
      sent ||
      recovery ||
      closing ||
      !queue.current ||
      (changed && !reviewed)
    )
      return;
    busy.current = true;
    setPhase('reviewing');
    setError(null);
    try {
      await queue.current.flush(reviewed);
      setNotice('aula.response.saved');
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      busy.current = false;
      setPhase('idle');
    }
  }

  async function prepare() {
    if (
      busy.current ||
      loading ||
      closed ||
      blocked ||
      changed ||
      sent ||
      recovery ||
      closing ||
      !currentText.current.trim() ||
      !queue.current
    )
      return;
    busy.current = true;
    setPhase('preparing');
    setError(null);
    queue.current.pause(true);
    try {
      await queue.current.flush();
      setConfirmation(
        submissionDecision(saved.current, currentText.current, mine?.assignment.version ?? 0),
      );
    } catch (cause) {
      setError(errorKey(cause));
    } finally {
      busy.current = false;
      setPhase('idle');
    }
  }

  async function confirm() {
    if (!confirmation || busy.current || closed || blocked || sent) return;
    busy.current = true;
    setPhase('sending');
    setError(null);
    try {
      const row = await sendResponse(
        courseId,
        assignmentId,
        confirmation.version,
        confirmation.assignmentVersion,
      );
      saved.current = row;
      setMine((current) => (current ? { ...current, submission: row } : current));
      setConfirmation(null);
      setNotice('submission.sent');
    } catch (cause) {
      setError(errorKey(cause));
      setSendBlocked(true);
      setConfirmation(null);
    } finally {
      busy.current = false;
      setPhase('idle');
    }
  }

  function reload() {
    if (busy.current || autosave.saving || loading) return;
    recovering.current = true;
    setConfirmation(null);
    setAttempt((value) => value + 1);
  }

  function chooseRecovery(local: boolean) {
    if (!local) {
      currentText.current = mine?.submission?.body ?? '';
      setText(currentText.current);
    } else queue.current?.edit(currentText.current);
    recovering.current = false;
    setRecovery(false);
  }

  return {
    mine,
    text,
    loading,
    phase,
    autosave,
    error,
    notice,
    confirmation,
    recovery,
    sent,
    changed,
    reception,
    closed,
    blocked,
    dirty,
    edit,
    save,
    prepare,
    confirm,
    reload,
    chooseRecovery,
    cancelConfirmation: () => setConfirmation(null),
    pauseForClose: () => {
      queue.current?.pause(true);
      setClosing(true);
    },
    resumeAfterClose: () => setClosing(false),
    busy: phase !== 'idle' || autosave.saving,
  };
}

export type MySubmissionModel = ReturnType<typeof useMySubmission>;
