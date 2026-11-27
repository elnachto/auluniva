'use client';

import { useEffect, useId, useRef, type RefObject } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { formatCourseTimestamp } from '../lib/course-timestamp';
import { RichContent } from './rich-content';
import type { SubmissionGrade as Grade } from '../lib/submission-client';
import { useSubmissionCorrection } from './use-submission-correction';
import { GradeEditor, SubmissionGrade } from './submission-grade';
import { SubmissionAttachmentsList } from './submission-attachments-list';
import { SubmissionFeedback } from './submission-feedback';
import { PillButton } from './apertura';

export function SubmissionCorrectionPanel({
  courseId,
  assignmentId,
  submissionId,
  canGrade,
  canFeedback,
  gradeRequest,
  discardRequest,
  onEditing,
  onBusy,
  onGraded,
}: {
  courseId: string;
  assignmentId: string;
  submissionId: string;
  canGrade: boolean;
  canFeedback: boolean;
  gradeRequest: RefObject<(() => void) | null>;
  discardRequest: RefObject<(() => void) | null>;
  onEditing: (value: boolean) => void;
  onBusy: (value: boolean) => void;
  onGraded: (id: string, value: Grade) => void;
}) {
  const { t, locale } = useLocale();
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const feedbackField = useRef<HTMLTextAreaElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const model = useSubmissionCorrection(courseId, assignmentId, submissionId);
  useEffect(() => {
    onEditing(!!model.editor);
    return () => onEditing(false);
  }, [model.editor, onEditing]);
  useEffect(() => {
    onBusy(model.busy);
    return () => onBusy(false);
  }, [model.busy, onBusy]);
  useEffect(() => {
    discardRequest.current = () => {
      model.setEditor(null);
      model.setFeedback('');
    };
    gradeRequest.current = () => {
      if (
        canGrade &&
        model.submission &&
        !model.busy &&
        !model.blocked &&
        model.editor !== 'feedback'
      ) {
        model.setEditor('grade');
        field.current?.focus();
      }
    };
    return () => {
      gradeRequest.current = null;
      discardRequest.current = null;
    };
  });
  useEffect(() => {
    if (model.editor === 'feedback') feedbackField.current?.focus();
  }, [model.editor]);
  useEffect(() => {
    if (model.notice) result.current?.focus();
  }, [model.notice]);

  if (model.loading) return <p role="status">{t('account.loading')}</p>;
  const row = model.submission;
  return (
    <section className="submission-correction-panel" aria-label={t('aula.review.correction')}>
      {row && (
        <>
          <h3>{row.studentName}</h3>
          <p>
            <time dateTime={row.submittedAt!}>
              {t('submission.receivedAt', {
                date: formatCourseTimestamp(locale, row.submittedAt!),
              })}
            </time>
          </p>
          {row.timingStatus && (
            <p>{t(row.timingStatus === 'late' ? 'schedule.lateReceipt' : 'schedule.onTime')}</p>
          )}
          <pre className="submission-body submission-code">{row.body}</pre>
          <SubmissionAttachmentsList
            courseId={courseId}
            assignmentId={assignmentId}
            submissionId={submissionId}
          />
          <details>
            <summary>{t('submission.acceptedInstructions')}</summary>
            <h4>{row.assignment.title}</h4>
            <RichContent value={row.assignment.instructions} format={row.assignment.format} />
          </details>
          <SubmissionGrade value={row.grade} nested />
          {canGrade &&
            (model.editor === 'grade' ? (
              <GradeEditor
                key={submissionId}
                value={row.grade}
                field={field}
                disabled={model.busy || model.blocked}
                onPublish={(score, reason) =>
                  void model.grade(score, reason, (value) => onGraded(submissionId, value))
                }
                onCancel={() => model.setEditor(null)}
              />
            ) : (
              <PillButton
                disabled={model.busy || model.blocked || !!model.editor}
                onClick={() => model.setEditor('grade')}
              >
                {t(row.grade ? 'grade.correct' : 'grade.publish')}
              </PillButton>
            ))}
          <SubmissionFeedback value={row.feedback} nested />
          {canFeedback &&
            !row.feedback &&
            (model.editor === 'feedback' ? (
              <form
                className="institution-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void model.publish();
                }}
              >
                <label htmlFor={id}>{t('feedback.body')}</label>
                <textarea
                  ref={feedbackField}
                  id={id}
                  rows={5}
                  maxLength={4000}
                  disabled={model.busy || model.blocked}
                  value={model.feedback}
                  onChange={(event) => model.setFeedback(event.target.value)}
                />
                <p>{t('feedback.help')}</p>
                <div className="unit-form-actions">
                  <PillButton
                    type="submit"
                    disabled={model.busy || model.blocked || !model.feedback.trim()}
                  >
                    {t('feedback.publish')}
                  </PillButton>
                  <button
                    type="button"
                    className="institution-refresh"
                    disabled={model.busy}
                    onClick={() => model.setEditor(null)}
                  >
                    {t('feedback.cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="institution-refresh"
                disabled={model.busy || model.blocked || !!model.editor}
                onClick={() => model.setEditor('feedback')}
              >
                {t('feedback.open')}
              </button>
            ))}
        </>
      )}
      {model.notice && (
        <div ref={result} tabIndex={-1} role="status">
          {t(model.notice)}
        </div>
      )}
      {model.error && (
        <div>
          <p className="status-message" role="alert">
            {t(model.error)}
          </p>
          <button
            type="button"
            className="institution-refresh"
            disabled={model.busy}
            onClick={model.reload}
          >
            {t('feedback.refresh')}
          </button>
        </div>
      )}
    </section>
  );
}
