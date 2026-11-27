'use client';
import { RichContent } from './rich-content';

import type { RefObject } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { formatCourseTimestamp } from '../lib/course-timestamp';
import type { WrittenSubmission } from '../lib/submission-client';
import { ScheduleSummary } from './assignment-schedule';
import { SubmissionAttachmentsList } from './submission-attachments-list';
import { SubmissionFeedback } from './submission-feedback';
import { SubmissionGrade } from './submission-grade';

export function SubmissionReceipt({
  courseId,
  assignmentId,
  submission,
  focus,
}: {
  courseId: string;
  assignmentId: string;
  submission: WrittenSubmission;
  focus: RefObject<HTMLElement | null>;
}) {
  const { t, locale } = useLocale();
  return (
    <section
      ref={focus}
      tabIndex={-1}
      className="submission-receipt"
      aria-label={t('submission.receipt')}
    >
      <p>
        <time dateTime={submission.submittedAt!}>
          {t('submission.receivedAt', {
            date: formatCourseTimestamp(locale, submission.submittedAt!),
          })}
        </time>
      </p>
      <pre className="submission-body submission-code">{submission.body}</pre>
      <SubmissionAttachmentsList
        courseId={courseId}
        assignmentId={assignmentId}
        submissionId={submission.id}
      />
      {submission.timingStatus && (
        <p>{t(submission.timingStatus === 'late' ? 'schedule.lateReceipt' : 'schedule.onTime')}</p>
      )}
      <details>
        <summary>{t('submission.acceptedInstructions')}</summary>
        <h3>{submission.assignment.title}</h3>
        <RichContent
          value={submission.assignment.instructions}
          format={submission.assignment.format}
        />
      </details>
      {submission.assignment.schedule && (
        <details>
          <summary>{t('schedule.accepted')}</summary>
          <ScheduleSummary value={submission.assignment.schedule} />
        </details>
      )}
      <p>{t('submission.final')}</p>
      <SubmissionGrade value={submission.grade} />
      <SubmissionFeedback value={submission.feedback} />
    </section>
  );
}
