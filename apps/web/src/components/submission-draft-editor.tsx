'use client';
import { RichContent } from './rich-content';

import { useEffect, useId, useState, type RefObject } from 'react';
import { useLocale } from '../i18n/locale-provider';
import {
  listSubmissionAttachments,
  setSubmissionAttachments,
  type UploadedFileRecord,
} from '../lib/files-client';
import type { MySubmissionModel } from './use-my-submission';
import { PillButton } from './apertura';
import { FileUploadDropzone } from './files';

export function SubmissionDraftEditor({
  courseId,
  assignmentId,
  model,
  field,
}: {
  courseId: string;
  assignmentId: string;
  model: MySubmissionModel;
  field: RefObject<HTMLTextAreaElement | null>;
}) {
  const { t } = useLocale();
  const id = useId();
  const locked = model.phase !== 'idle' || !!model.confirmation || model.recovery;
  const unavailable = model.closed || model.blocked || locked;
  const submissionId = model.mine?.submission?.id ?? null;
  const [attachments, setAttachments] = useState<UploadedFileRecord[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);

  useEffect(() => {
    if (!submissionId) {
      setAttachments([]);
      return;
    }
    const controller = new AbortController();
    listSubmissionAttachments(courseId, assignmentId, submissionId, controller.signal)
      .then((data) => setAttachments(data.attachments))
      .catch(() => {});
    return () => controller.abort();
  }, [courseId, assignmentId, submissionId]);

  async function handleAttachmentsChange(next: UploadedFileRecord[]) {
    if (!submissionId) return;
    setAttachError(null);
    setAttachments(next);
    try {
      const saved = await setSubmissionAttachments(
        courseId,
        assignmentId,
        submissionId,
        next.map((item) => item.id),
      );
      setAttachments(saved.attachments);
    } catch (err: unknown) {
      setAttachError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  return (
    <>
      {model.recovery && (
        <section aria-labelledby={id + '-recovery'}>
          <h3 id={id + '-recovery'}>{t('aula.response.recoveryTitle')}</h3>
          <p>{t('aula.response.recoveryHelp')}</p>
          <h4>{t('aula.response.serverDraft')}</h4>
          <pre className="submission-body submission-code">
            {model.mine?.submission?.body || t('submission.noSavedDraft')}
          </pre>
          <div className="unit-form-actions">
            <PillButton onClick={() => model.chooseRecovery(true)}>
              {t('aula.response.keepLocal')}
            </PillButton>
            <button
              type="button"
              className="institution-refresh"
              onClick={() => model.chooseRecovery(false)}
            >
              {t('aula.response.useServer')}
            </button>
          </div>
        </section>
      )}
      <details className="submission-instructions" open={model.changed || undefined}>
        <summary>{t('submission.instructions')}</summary>
        {model.mine && (
          <RichContent
            value={model.mine.assignment.instructions}
            format={model.mine.assignment.format}
          />
        )}
      </details>
      {model.changed && (
        <div>
          <p role="status">{t('submission.changed')}</p>
          <button
            type="button"
            className="institution-refresh"
            disabled={unavailable || model.busy}
            onClick={() => void model.save(true)}
          >
            {t('aula.response.reviewed')}
          </button>
        </div>
      )}
      <form
        className="institution-form"
        onSubmit={(event) => {
          event.preventDefault();
          void model.save();
        }}
      >
        <label htmlFor={id + '-body'}>{t('submission.answer')}</label>
        <textarea
          ref={field}
          id={id + '-body'}
          className="submission-code"
          rows={10}
          maxLength={8000}
          value={model.text}
          readOnly={model.closed || locked}
          aria-describedby={id + '-help'}
          onChange={(event) => model.edit(event.target.value)}
        />
        <p id={id + '-help'}>{t('aula.response.autosaveHelp')}</p>
        <div className="ap3-submission-attachments">
          <h4>{t('files.attachmentsHeading')}</h4>
          {submissionId ? (
            <>
              <FileUploadDropzone
                courseId={courseId}
                purpose="submission"
                value={attachments}
                onChange={(next) => void handleAttachmentsChange(next)}
                maxFiles={5}
                disabled={unavailable}
              />
              <p className="ap3-journey-meta">{t('files.attachmentsFrozenHint')}</p>
            </>
          ) : (
            <p className="ap3-journey-meta">{t('files.attachmentsSaveDraftFirst')}</p>
          )}
          {attachError ? (
            <p className="status-message" role="alert">
              {attachError}
            </p>
          ) : null}
        </div>
        <p role="status">
          {t(
            model.closed && model.dirty
              ? 'schedule.pendingClosed'
              : model.blocked
                ? 'aula.response.stopped'
                : model.autosave.saving
                  ? 'aula.response.saving'
                  : model.dirty
                    ? 'aula.response.pending'
                    : model.mine?.submission
                      ? 'aula.response.saved'
                      : 'aula.response.start',
          )}
        </p>
        <div className="unit-form-actions">
          <button
            type="submit"
            className="institution-refresh"
            disabled={unavailable || model.changed || model.busy || !model.dirty}
          >
            {t('submission.save')}
          </button>
          <PillButton
            disabled={unavailable || model.changed || !model.text.trim()}
            onClick={() => void model.prepare()}
          >
            {t('submission.send')}
          </PillButton>
        </div>
      </form>
    </>
  );
}
