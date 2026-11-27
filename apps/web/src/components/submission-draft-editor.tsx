'use client';
import { RichContent } from './rich-content';

import { useId, type RefObject } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MySubmissionModel } from './use-my-submission';
import { PillButton } from './apertura';

export function SubmissionDraftEditor({
  model,
  field,
}: {
  model: MySubmissionModel;
  field: RefObject<HTMLTextAreaElement | null>;
}) {
  const { t } = useLocale();
  const id = useId();
  const locked = model.phase !== 'idle' || !!model.confirmation || model.recovery;
  const unavailable = model.closed || model.blocked || locked;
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
