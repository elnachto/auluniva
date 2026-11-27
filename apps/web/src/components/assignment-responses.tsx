'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CourseAssignment } from '../lib/assignment-client';
import { useLocale } from '../i18n/locale-provider';
import { MyAssignmentResponse } from './my-assignment-response';
import { TeacherAssignmentReview } from './teacher-assignment-review';
import { PillButton } from './apertura';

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
  const { t } = useLocale();
  const id = useId();
  const [view, setView] = useState<'mine' | 'received' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const closeRequest = useRef<(() => void) | null>(null);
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
    if ((view === 'mine' && !canWrite) || (view === 'received' && !canReview)) setView(null);
  }, [view, canWrite, canReview]);
  function open(mode: 'mine' | 'received') {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setView(mode);
  }
  return (
    <div className="assignment-response-actions">
      {canWrite && <PillButton onClick={() => open('mine')}>{t('submission.yours')}</PillButton>}
      {canReview && (
        <button type="button" className="institution-refresh" onClick={() => open('received')}>
          {t('submission.received')}
        </button>
      )}
      <dialog
        ref={dialog}
        className={
          'workspace-dialog submission-dialog' +
          (view === 'received' ? ' submission-dialog--review' : '')
        }
        tabIndex={-1}
        aria-labelledby={id}
        onCancel={(event) => {
          event.preventDefault();
          closeRequest.current?.();
        }}
      >
        {view && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id={id}>{t(view === 'mine' ? 'submission.yours' : 'submission.received')}</h2>
              <button
                type="button"
                className="workspace-dialog-close"
                aria-label={t('organization.close')}
                onClick={() => closeRequest.current?.()}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p className="submission-task-name">{assignment.title}</p>
            {view === 'mine' && canWrite && (
              <MyAssignmentResponse
                courseId={courseId}
                assignment={assignment}
                closeRequest={closeRequest}
                onClose={() => setView(null)}
              />
            )}
            {view === 'received' && canReview && (
              <TeacherAssignmentReview
                courseId={courseId}
                assignmentId={assignment.id}
                canGrade={canGrade}
                canFeedback={canFeedback}
                closeRequest={closeRequest}
                onClose={() => setView(null)}
                onAccessLost={onAccessLost}
              />
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
