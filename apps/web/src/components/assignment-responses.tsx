'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { CourseAssignment } from '../lib/assignment-client';
import {
  myResponse,
  receivedResponses,
  saveResponse,
  sendResponse,
  publishFeedback,
  publishGrade,
  type MyResponse,
  type ReceivedPage,
} from '../lib/submission-client';
import { ScheduleSummary, useReception, receptionKeys } from './assignment-schedule';
import { SubmissionFeedback } from './submission-feedback';
import { GradeEditor, SubmissionGrade } from './submission-grade';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';

export function AssignmentResponses({
  courseId,
  assignment,
  canWrite,
  canReview,
  canFeedback = false,
  canGrade = false,
  onAccessLost,
}: {
  courseId: string;
  assignment: CourseAssignment;
  canWrite: boolean;
  canReview: boolean;
  canFeedback?: boolean;
  canGrade?: boolean;
  onAccessLost: () => void;
}) {
  const { t, locale } = useLocale(),
    id = useId(),
    dialog = useRef<HTMLDialogElement>(null),
    first = useRef<HTMLTextAreaElement>(null),
    receipt = useRef<HTMLElement>(null),
    refresh = useRef<HTMLButtonElement>(null),
    feedbackField = useRef<HTMLTextAreaElement>(null),
    feedbackResult = useRef<HTMLDivElement>(null),
    resultFocus = useRef<
      'write' | 'receipt' | 'refresh' | 'feedback' | 'grade' | 'grade-edit' | null
    >(null),
    keep = useRef<HTMLButtonElement>(null),
    opener = useRef<HTMLButtonElement | null>(null);
  const [view, setView] = useState<'mine' | 'received' | null>(null),
    [mine, setMine] = useState<MyResponse | null>(null),
    [page, setPage] = useState<ReceivedPage | null>(null),
    [text, setText] = useState(''),
    [feedbackDraft, setFeedbackDraft] = useState<{ submissionId: string; body: string } | null>(
      null,
    ),
    [publishedId, setPublishedId] = useState<string | null>(null);
  const gradeField = useRef<HTMLInputElement>(null),
    gradeResult = useRef<HTMLDivElement>(null),
    gradeOpener = useRef<string | null>(null);
  const [gradeTarget, setGradeTarget] = useState<{ id: string; version: number } | null>(null),
    [gradedId, setGradedId] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [blocked, setBlocked] = useState(false),
    [discarding, setDiscarding] = useState(false),
    [error, setError] = useState<MessageKey | null>(null),
    [notice, setNotice] = useState<MessageKey | null>(null);
  const sent = mine?.submission?.state === 'submitted',
    dirty = !!mine && text !== (mine.submission?.body ?? ''),
    changed = !!mine?.submission && mine.submission.assignment.version !== mine.assignment.version;
  // A fresh null schedule means the deadline was removed, not that data is missing.
  const reception = useReception(
      mine ? mine.assignment.schedule : assignment.schedule,
      mine?.reception ?? assignment.reception,
      mine?.serverNow ?? assignment.serverNow,
    ),
    closed = reception === 'closed_manual' || reception === 'closed_time';
  useEffect(() => {
    if (view === 'mine' && closed && !dirty) dialog.current?.focus();
  }, [reception]);
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(new Date(value));
  useEffect(() => {
    if (view) {
      dialog.current?.showModal();
      dialog.current?.focus();
    } else {
      dialog.current?.close();
      opener.current?.focus();
    }
  }, [view]);
  useEffect(() => {
    if (!loading && view) {
      if (view === 'mine' && !sent) first.current?.focus();
      else dialog.current?.focus();
    }
  }, [loading, view]);
  useEffect(() => {
    if (busy || !resultFocus.current) return;
    const target = resultFocus.current;
    resultFocus.current = null;
    const frame = requestAnimationFrame(() => {
      if (target === 'write') first.current?.focus();
      else if (target === 'receipt') receipt.current?.focus();
      else if (target === 'feedback') feedbackResult.current?.focus();
      else if (target === 'grade') gradeResult.current?.focus();
      else if (target === 'grade-edit') gradeField.current?.focus();
      else refresh.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [busy]);
  useEffect(() => {
    if (discarding) keep.current?.focus();
  }, [discarding]);
  useEffect(() => {
    if (feedbackDraft) feedbackField.current?.focus();
  }, [feedbackDraft?.submissionId]);
  useEffect(() => {
    if (!view) return;
    const abort = new AbortController();
    setLoading(true);
    setError(null);
    setNotice(null);
    setBlocked(false);
    setMine(null);
    setPage(null);
    setText('');
    setFeedbackDraft(null);
    setPublishedId(null);
    setGradeTarget(null);
    setGradedId(null);
    setDiscarding(false);
    void (
      view === 'mine'
        ? myResponse(courseId, assignment.id, abort.signal).then((r) => {
            if (!abort.signal.aborted) {
              setMine(r);
              setText(r.submission?.body ?? '');
            }
          })
        : receivedResponses(courseId, assignment.id, after, abort.signal).then((r) => {
            if (!abort.signal.aborted) setPage(r);
          })
    )
      .catch((e) => {
        if (!abort.signal.aborted) {
          const key = errorKey(e);
          setError(key);
          if (key === 'error.access' || key === 'assignment.unavailable') {
            setView(null);
            onAccessLost();
          }
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [view, courseId, assignment.id, after, attempt]);
  function open(button: HTMLButtonElement, mode: 'mine' | 'received') {
    opener.current = button;
    setAfter(null);
    setView(mode);
  }
  function leave() {
    setView(null);
    setMine(null);
    setPage(null);
    setText('');
    setFeedbackDraft(null);
    setPublishedId(null);
    setGradeTarget(null);
    setGradedId(null);
    setDiscarding(false);
  }
  function close() {
    if (busy) return;
    if (
      (view === 'mine' && dirty && !sent) ||
      (view === 'received' && (feedbackDraft?.body || gradeTarget))
    ) {
      setDiscarding(true);
      return;
    }
    leave();
  }
  async function write(send: boolean) {
    if (!mine || busy || blocked || sent || closed) return;
    if (send && (!mine.submission || dirty || changed || !text.trim())) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const row = send
        ? await sendResponse(
            courseId,
            assignment.id,
            mine.submission!.version,
            mine.assignment.version,
          )
        : await saveResponse(
            courseId,
            assignment.id,
            mine.submission?.version ?? 0,
            mine.assignment.version,
            text,
          );
      setMine({ ...mine, submission: row });
      setText(row.body);
      setNotice(send ? 'submission.sent' : 'submission.saved');
      resultFocus.current = send ? 'receipt' : 'write';
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      setBlocked(true);
      if (key === 'error.access' || key === 'assignment.unavailable') {
        leave();
        onAccessLost();
      } else resultFocus.current = 'refresh';
    } finally {
      setBusy(false);
    }
  }
  async function publish() {
    if (!feedbackDraft || busy || blocked || !feedbackDraft.body.trim()) return;
    const submissionId = feedbackDraft.submissionId;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const value = await publishFeedback(
        courseId,
        assignment.id,
        submissionId,
        feedbackDraft.body,
      );
      setPage((current) =>
        current
          ? {
              ...current,
              submissions: current.submissions.map((s) =>
                s.id === submissionId ? { ...s, feedback: value } : s,
              ),
            }
          : current,
      );
      setFeedbackDraft(null);
      setPublishedId(submissionId);
      setNotice('feedback.saved');
      resultFocus.current = 'feedback';
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      setBlocked(true);
      if (key === 'error.access' || key === 'assignment.unavailable') {
        leave();
        onAccessLost();
      } else resultFocus.current = 'refresh';
    } finally {
      setBusy(false);
    }
  }
  async function gradeSubmission(scoreUnits: number, reason: string | null) {
    if (!gradeTarget || busy || blocked || !canGrade) return;
    const { id: submissionId, version } = gradeTarget;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const grade = await publishGrade(
        courseId,
        assignment.id,
        submissionId,
        version,
        scoreUnits,
        reason,
      );
      setPage((current) =>
        current
          ? {
              ...current,
              submissions: current.submissions.map((row) =>
                row.id === submissionId ? { ...row, grade } : row,
              ),
            }
          : current,
      );
      setGradeTarget(null);
      setGradedId(submissionId);
      setNotice('grade.saved');
      resultFocus.current = 'grade';
    } catch (error) {
      const key = errorKey(error);
      setError(key);
      if (key === 'error.access' || key === 'assignment.unavailable') {
        leave();
        onAccessLost();
      } else if (key === 'error.invalidInput') resultFocus.current = 'grade-edit';
      else {
        setBlocked(true);
        resultFocus.current = 'refresh';
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="assignment-response-actions">
      {canWrite && (
        <button
          type="button"
          className="institution-refresh"
          onClick={(e) => open(e.currentTarget, 'mine')}
        >
          {t('submission.yours')}
        </button>
      )}
      {canReview && (
        <button
          type="button"
          className="institution-refresh"
          onClick={(e) => open(e.currentTarget, 'received')}
        >
          {t('submission.received')}
        </button>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog submission-dialog"
        tabIndex={-1}
        aria-labelledby={id + '-title'}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {view && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id={id + '-title'}>
                {t(view === 'mine' ? 'submission.yours' : 'submission.received')}
              </h2>
              <button
                type="button"
                className="workspace-dialog-close"
                disabled={busy}
                aria-label={t('organization.close')}
                onClick={close}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p className="submission-task-name">{mine?.assignment.title ?? assignment.title}</p>
            {loading && <p role="status">{t('account.loading')}</p>}
            {mine && (
              <>
                {closed && (
                  <p className="submission-change-note" role="status">
                    {t(
                      reception === 'closed_time'
                        ? 'schedule.closedNotice'
                        : 'submission.closedNotice',
                    )}
                  </p>
                )}
                {closed && dirty && !sent && <p role="status">{t('schedule.pendingClosed')}</p>}
                {mine.assignment.schedule && (
                  <>
                    <h3>{t('schedule.current')}</h3>
                    <ScheduleSummary value={mine.assignment.schedule} />
                    {!closed && !sent && <p role="status">{t(receptionKeys[reception])}</p>}
                  </>
                )}
                {sent ? (
                  <section
                    ref={receipt}
                    tabIndex={-1}
                    className="submission-receipt"
                    aria-label={t('submission.receipt')}
                  >
                    <p className="submission-received-date">
                      <time dateTime={mine.submission!.submittedAt!}>
                        {t('submission.receivedAt', { date: date(mine.submission!.submittedAt!) })}
                      </time>
                    </p>
                    <p className="submission-body">{mine.submission!.body}</p>
                    <dl>
                      <dt>{t('submission.reference')}</dt>
                      <dd>{mine.submission!.id}</dd>
                    </dl>
                    <details>
                      <summary>{t('submission.acceptedInstructions')}</summary>
                      <h3>{mine.submission!.assignment.title}</h3>
                      <p className="submission-body">{mine.submission!.assignment.instructions}</p>
                    </details>
                    {mine.submission!.timingStatus && (
                      <p className="submission-timing-status">
                        {t(
                          mine.submission!.timingStatus === 'late'
                            ? 'schedule.lateReceipt'
                            : 'schedule.onTime',
                        )}
                      </p>
                    )}
                    {mine.submission!.assignment.schedule && (
                      <details>
                        <summary>{t('schedule.accepted')}</summary>
                        <ScheduleSummary value={mine.submission!.assignment.schedule} />
                      </details>
                    )}
                    <p>{t('submission.final')}</p>
                    <SubmissionGrade value={mine.submission!.grade} />
                    <SubmissionFeedback value={mine.submission!.feedback} />
                  </section>
                ) : closed && !dirty ? (
                  <section aria-label={t('submission.savedDraft')}>
                    <h3>{t('submission.savedDraft')}</h3>
                    <p className="submission-body">
                      {mine.submission
                        ? mine.submission.body || t('submission.emptySavedDraft')
                        : t('submission.noSavedDraft')}
                    </p>
                  </section>
                ) : (
                  <>
                    <p className="submission-help">
                      {t(
                        mine.assignment.schedule
                          ? 'schedule.serverAuthority'
                          : 'submission.openPolicy',
                      )}
                    </p>
                    {changed && (
                      <p role="status" className="submission-change-note">
                        {t('submission.changed')}
                      </p>
                    )}
                    <details className="submission-instructions" open={changed}>
                      <summary>{t('submission.instructions')}</summary>
                      <p className="submission-body">{mine.assignment.instructions}</p>
                    </details>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void write(false);
                      }}
                    >
                      <fieldset disabled={busy || loading || blocked || discarding}>
                        <label htmlFor={id + '-body'}>{t('submission.answer')}</label>
                        <textarea
                          ref={first}
                          id={id + '-body'}
                          rows={9}
                          maxLength={8000}
                          readOnly={closed}
                          value={text}
                          aria-describedby={id + '-help'}
                          onChange={(e) => {
                            setText(e.target.value);
                            setNotice(null);
                          }}
                        />
                        <p id={id + '-help'} className="submission-help">
                          {t('submission.manualSave')}
                        </p>
                        {dirty && <p role="status">{t('submission.unsaved')}</p>}
                        <div className="unit-form-actions">
                          <button type="submit" className="institution-refresh" disabled={closed}>
                            {t(busy ? 'account.wait' : 'submission.save')}
                          </button>
                          <button
                            type="button"
                            className="check-button"
                            disabled={
                              closed || !mine.submission || dirty || changed || !text.trim()
                            }
                            onClick={() => void write(true)}
                          >
                            {t('submission.send')}
                          </button>
                        </div>
                      </fieldset>
                    </form>
                  </>
                )}
              </>
            )}
            {page && (
              <>
                {!page.submissions.length && <p>{t('submission.none')}</p>}
                <ul className="received-response-list">
                  {page.submissions.map((s) => (
                    <li key={s.id}>
                      <article>
                        <h3>{s.studentName}</h3>
                        <time dateTime={s.submittedAt!}>
                          {t('submission.receivedAt', { date: date(s.submittedAt!) })}
                        </time>
                        {s.timingStatus && (
                          <p className="submission-timing-status">
                            {t(
                              s.timingStatus === 'late'
                                ? 'schedule.lateReceipt'
                                : 'schedule.onTime',
                            )}
                          </p>
                        )}
                        <p className="submission-body">{s.body}</p>
                        {s.assignment.schedule && (
                          <details>
                            <summary>{t('schedule.accepted')}</summary>
                            <ScheduleSummary value={s.assignment.schedule} />
                          </details>
                        )}
                        <details>
                          <summary>{t('submission.acceptedInstructions')}</summary>
                          <h4>{s.assignment.title}</h4>
                          <p className="submission-body">{s.assignment.instructions}</p>
                        </details>
                        <dl>
                          <dt>{t('submission.reference')}</dt>
                          <dd>{s.id}</dd>
                        </dl>
                        <div
                          ref={gradedId === s.id ? gradeResult : undefined}
                          tabIndex={gradedId === s.id ? -1 : undefined}
                        >
                          <SubmissionGrade value={s.grade} nested />
                        </div>
                        {canGrade &&
                          (gradeTarget?.id === s.id ? (
                            <GradeEditor
                              value={s.grade}
                              field={gradeField}
                              disabled={busy || blocked || discarding}
                              onPublish={gradeSubmission}
                              onCancel={() => {
                                setGradeTarget(null);
                                requestAnimationFrame(() => {
                                  if (gradeOpener.current)
                                    document.getElementById(gradeOpener.current)?.focus();
                                });
                              }}
                            />
                          ) : (
                            <button
                              type="button"
                              className="institution-refresh"
                              disabled={busy || blocked || !!feedbackDraft || !!gradeTarget}
                              id={id + '-grade-open-' + s.id}
                              onClick={(event) => {
                                gradeOpener.current = event.currentTarget.id;
                                setGradeTarget({ id: s.id, version: s.grade?.version ?? 0 });
                                setNotice(null);
                                setError(null);
                              }}
                            >
                              {t(s.grade ? 'grade.correct' : 'grade.publish')}
                            </button>
                          ))}
                        <div
                          ref={publishedId === s.id ? feedbackResult : undefined}
                          tabIndex={publishedId === s.id ? -1 : undefined}
                        >
                          <SubmissionFeedback value={s.feedback} nested />
                        </div>
                        {canFeedback &&
                          !s.feedback &&
                          (feedbackDraft?.submissionId === s.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void publish();
                              }}
                            >
                              <fieldset disabled={busy || blocked || discarding}>
                                <label htmlFor={id + '-feedback-' + s.id}>
                                  {t('feedback.body')}
                                </label>
                                <textarea
                                  ref={feedbackField}
                                  id={id + '-feedback-' + s.id}
                                  rows={5}
                                  maxLength={4000}
                                  value={feedbackDraft.body}
                                  aria-describedby={id + '-feedback-help-' + s.id}
                                  onChange={(e) =>
                                    setFeedbackDraft({ submissionId: s.id, body: e.target.value })
                                  }
                                />
                                <p id={id + '-feedback-help-' + s.id} className="submission-help">
                                  {t('feedback.help')}
                                </p>
                                <div className="unit-form-actions">
                                  <button
                                    type="submit"
                                    className="check-button"
                                    disabled={!feedbackDraft.body.trim()}
                                  >
                                    {t(busy ? 'account.wait' : 'feedback.publish')}
                                  </button>
                                  <button
                                    type="button"
                                    className="institution-refresh"
                                    onClick={() => {
                                      setFeedbackDraft(null);
                                      requestAnimationFrame(() =>
                                        document
                                          .getElementById(id + '-feedback-open-' + s.id)
                                          ?.focus(),
                                      );
                                    }}
                                  >
                                    {t('feedback.cancel')}
                                  </button>
                                </div>
                              </fieldset>
                            </form>
                          ) : (
                            <button
                              id={id + '-feedback-open-' + s.id}
                              type="button"
                              className="institution-refresh"
                              disabled={busy || blocked || !!feedbackDraft || !!gradeTarget}
                              onClick={() => {
                                setFeedbackDraft({ submissionId: s.id, body: '' });
                                setNotice(null);
                              }}
                            >
                              {t('feedback.open')}
                            </button>
                          ))}
                      </article>
                    </li>
                  ))}
                </ul>
                {(after || page.nextCursor) && (
                  <nav className="unit-pagination" aria-label={t('submission.pages')}>
                    <button
                      className="institution-refresh"
                      type="button"
                      disabled={!after || loading || busy || !!feedbackDraft || !!gradeTarget}
                      onClick={() => setAfter(null)}
                    >
                      {t('organization.firstPage')}
                    </button>
                    <button
                      className="institution-refresh"
                      type="button"
                      disabled={
                        !page.nextCursor || loading || busy || !!feedbackDraft || !!gradeTarget
                      }
                      onClick={() => setAfter(page.nextCursor)}
                    >
                      {t('organization.nextPage')}
                    </button>
                  </nav>
                )}
              </>
            )}
            {mine?.assignment.schedule && !error && (
              <button
                type="button"
                className="institution-refresh"
                disabled={busy || loading || dirty}
                onClick={() => setAttempt((v) => v + 1)}
              >
                {t('schedule.refresh')}
              </button>
            )}
            {notice && (
              <p className="submission-notice" role="status">
                {t(notice)}
              </p>
            )}
            {error && (
              <p className="status-message" data-state="unavailable" role="alert">
                {t(error)}
              </p>
            )}
            {error && (
              <button
                ref={refresh}
                type="button"
                className="institution-refresh"
                disabled={busy || loading}
                onClick={() => setAttempt((v) => v + 1)}
              >
                {t(view === 'received' ? 'feedback.refresh' : 'submission.refresh')}
              </button>
            )}
            {discarding && (
              <div className="submission-discard" role="alert">
                <p>
                  {t(
                    view === 'received'
                      ? gradeTarget
                        ? 'grade.pending'
                        : 'feedback.pending'
                      : 'submission.discardHelp',
                  )}
                </p>
                <div className="unit-form-actions">
                  <button
                    ref={keep}
                    type="button"
                    className="check-button"
                    onClick={() => {
                      setDiscarding(false);
                      requestAnimationFrame(() => {
                        if (view === 'received' && gradeTarget) gradeField.current?.focus();
                        else if (view === 'received') feedbackField.current?.focus();
                        else first.current?.focus();
                      });
                    }}
                  >
                    {t('submission.keepWriting')}
                  </button>
                  <button type="button" className="institution-refresh" onClick={leave}>
                    {t('submission.discard')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
