'use client';

import type { RefObject } from 'react';
import type { WrittenSubmission } from '../lib/submission-client';
import { formatCourseTimestamp } from '../lib/course-timestamp';
import { useLocale } from '../i18n/locale-provider';
import { ScheduleSummary } from './assignment-schedule';
import { SubmissionGrade } from './submission-grade';
import { SubmissionFeedback } from './submission-feedback';

export function SubmissionReceipt({
  submission,
  focus,
}: {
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
      {submission.timingStatus && (
        <p>{t(submission.timingStatus === 'late' ? 'schedule.lateReceipt' : 'schedule.onTime')}</p>
      )}
      <details>
        <summary>{t('submission.acceptedInstructions')}</summary>
        <h3>{submission.assignment.title}</h3>
        <p className="submission-body">{submission.assignment.instructions}</p>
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
