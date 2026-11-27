'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import type { CourseAssignment } from '../lib/assignment-client';
import { useLocale } from '../i18n/locale-provider';
import { useMySubmission } from './use-my-submission';
import { ScheduleSummary } from './assignment-schedule';
import { SubmissionReceipt } from './submission-receipt';
import { SubmissionDraftEditor } from './submission-draft-editor';
import { ResponseConfirmDialog } from './response-confirm-dialog';

export function MyAssignmentResponse({
  courseId,
  assignment,
  closeRequest,
  onClose,
}: {
  courseId: string;
  assignment: CourseAssignment;
  closeRequest: RefObject<(() => void) | null>;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const model = useMySubmission(courseId, assignment);
  const field = useRef<HTMLTextAreaElement>(null);
  const receipt = useRef<HTMLElement>(null);
  const [discarding, setDiscarding] = useState(false);

  function requestClose() {
    if (model.busy) return;
    if (model.dirty && !model.sent) {
      model.pauseForClose();
      setDiscarding(true);
    } else onClose();
  }

  useEffect(() => {
    closeRequest.current = requestClose;
    return () => {
      closeRequest.current = null;
    };
  });
  useEffect(() => {
    if (!model.loading) {
      if (model.sent) receipt.current?.focus();
      else field.current?.focus();
    }
  }, [model.loading, model.sent]);

  return (
    <>
      {model.loading && <p role="status">{t('account.loading')}</p>}
      {model.mine && (
        <>
          {model.closed && !model.sent && (
            <p role="status">
              {t(
                model.reception === 'closed_time'
                  ? 'schedule.closedNotice'
                  : 'submission.closedNotice',
              )}
            </p>
          )}
          {model.mine.assignment.schedule && (
            <ScheduleSummary value={model.mine.assignment.schedule} />
          )}
          {model.sent ? (
            <SubmissionReceipt
              courseId={courseId}
              assignmentId={assignment.id}
              submission={model.mine.submission!}
              focus={receipt}
            />
          ) : (
            <SubmissionDraftEditor
              courseId={courseId}
              assignmentId={assignment.id}
              model={model}
              field={field}
            />
          )}
        </>
      )}
      {model.error && (
        <div>
          <p className="status-message" role="alert">
            {t(model.error)}
          </p>
          <button
            type="button"
            className="institution-refresh"
            disabled={model.busy || model.loading}
            onClick={model.reload}
          >
            {t('aula.response.inspectSaved')}
          </button>
        </div>
      )}
      {model.notice && <p role="status">{t(model.notice)}</p>}
      <ResponseConfirmDialog
        open={!!model.confirmation}
        title={t('aula.response.confirmTitle')}
        description={t('aula.response.confirmHelp')}
        confirmLabel={t(model.phase === 'sending' ? 'account.wait' : 'aula.response.confirmSend')}
        cancelLabel={t('aula.response.continueEditing')}
        busy={model.phase === 'sending'}
        onConfirm={() => void model.confirm()}
        onCancel={model.cancelConfirmation}
      />
      <ResponseConfirmDialog
        open={discarding}
        title={t('aula.response.discardTitle')}
        description={t('submission.discardHelp')}
        confirmLabel={t('submission.discard')}
        cancelLabel={t('submission.keepWriting')}
        busy={model.busy}
        onConfirm={onClose}
        onCancel={() => {
          setDiscarding(false);
          model.resumeAfterClose();
        }}
      />
    </>
  );
}
