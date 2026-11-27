'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { reviewShortcut } from '../lib/review-shortcuts';
import { useReviewRoster } from './use-review-roster';
import { SubmissionReviewTable } from './submission-review-table';
import { SubmissionCorrectionPanel } from './submission-correction-panel';
import { ResponseConfirmDialog } from './response-confirm-dialog';

export function TeacherAssignmentReview({
  courseId,
  assignmentId,
  canGrade,
  canFeedback,
  closeRequest,
  onClose,
  onAccessLost,
}: {
  courseId: string;
  assignmentId: string;
  canGrade: boolean;
  canFeedback: boolean;
  closeRequest: RefObject<(() => void) | null>;
  onClose: () => void;
  onAccessLost: () => void;
}) {
  const { t } = useLocale();
  const roster = useReviewRoster(courseId, assignmentId);
  const gradeRequest = useRef<(() => void) | null>(null);
  const pendingAction = useRef<(() => void) | null>(null);
  const discardRequest = useRef<(() => void) | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const reviewable = roster.page?.students.filter((row) => row.submissionId) ?? [];
  const index = reviewable.findIndex((row) => row.accountId === roster.selected);

  function act(action: () => void, allowLoading = false) {
    if (busy || (!allowLoading && roster.loading)) return;
    if (editing) {
      pendingAction.current = action;
      setDiscarding(true);
    } else action();
  }
  function move(delta: number) {
    const next = reviewable[index + delta];
    if (next) act(() => roster.setSelected(next.accountId));
  }
  useEffect(() => {
    closeRequest.current = () => act(onClose, true);
    return () => {
      closeRequest.current = null;
    };
  });
  useEffect(() => {
    if (roster.error === 'error.access' || roster.error === 'assignment.unavailable') {
      onClose();
      onAccessLost();
    }
  }, [roster.error]);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const action = reviewShortcut(
        event,
        !!target?.closest(
          'input,textarea,select,[contenteditable]:not([contenteditable="false"])',
        ),
      );
      if (!action || busy || discarding || roster.loading) return;
      if (action === 'grade' && canGrade && !editing) {
        event.preventDefault();
        gradeRequest.current?.();
      } else if (action === 'next' || action === 'previous') {
        event.preventDefault();
        move(action === 'next' ? 1 : -1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div>
      <p>{t('aula.review.shortcuts')}</p>
      {roster.loading && <p role="status">{t('account.loading')}</p>}
      <div className="submission-review-layout">
        <SubmissionReviewTable
          page={roster.page}
          selected={roster.selected}
          busy={busy || roster.loading}
          onSelect={(value) => act(() => roster.setSelected(value))}
          onSearch={(query, state) => act(() => roster.search(query, state))}
        />
        <div>
          <nav className="unit-form-actions" aria-label={t('aula.review.navigation')}>
            <button
              type="button"
              className="institution-refresh"
              disabled={busy || roster.loading || index < 1}
              onClick={() => move(-1)}
            >
              {t('aula.review.previous')}
            </button>
            <button
              type="button"
              className="institution-refresh"
              disabled={busy || roster.loading || index + 1 >= reviewable.length}
              onClick={() => move(1)}
            >
              {t('aula.review.next')}
            </button>
          </nav>
          {roster.current?.submissionId ? (
            <SubmissionCorrectionPanel
              key={roster.current.submissionId}
              courseId={courseId}
              assignmentId={assignmentId}
              submissionId={roster.current.submissionId}
              canGrade={canGrade}
              canFeedback={canFeedback}
              gradeRequest={gradeRequest}
              discardRequest={discardRequest}
              onEditing={setEditing}
              onBusy={setBusy}
              onGraded={roster.gradeSaved}
            />
          ) : (
            roster.current && (
              <p>{t('aula.review.missingHelp', { name: roster.current.studentName })}</p>
            )
          )}
        </div>
      </div>
      {roster.page && (roster.after || roster.page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('submission.pages')}>
          <button
            type="button"
            className="institution-refresh"
            disabled={busy || roster.loading || !roster.after}
            onClick={() => act(() => roster.changePage(null))}
          >
            {t('admin.pages.first')}
          </button>
          <button
            type="button"
            className="institution-refresh"
            disabled={busy || roster.loading || !roster.page.nextCursor}
            onClick={() => act(() => roster.changePage(roster.page!.nextCursor))}
          >
            {t('admin.pages.next')}
          </button>
        </nav>
      )}
      {roster.error && (
        <div>
          <p role="alert" className="status-message">
            {t(roster.error)}
          </p>
          <button type="button" className="institution-refresh" onClick={() => act(roster.reload)}>
            {t('account.refresh')}
          </button>
        </div>
      )}
      <ResponseConfirmDialog
        open={discarding}
        title={t('aula.response.discardTitle')}
        description={t('aula.review.discardHelp')}
        confirmLabel={t('submission.discard')}
        cancelLabel={t('submission.keepWriting')}
        busy={busy}
        onCancel={() => {
          setDiscarding(false);
          pendingAction.current = null;
        }}
        onConfirm={() => {
          setDiscarding(false);
          discardRequest.current?.();
          setEditing(false);
          pendingAction.current?.();
          pendingAction.current = null;
        }}
      />
    </div>
  );
}
