'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  parseStudioDesign,
  serializeStudioDesign,
  StudioDesignError,
  studioDesignByteLimit,
} from '@auluniva/appearance/studio-transfer';
import type { StudioSettings } from '@auluniva/appearance/studio-document';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';

export function StudioTransfer({
  settings,
  disabled,
  valid,
  dirty,
  onImport,
}: {
  settings: StudioSettings;
  disabled: boolean;
  valid: boolean;
  dirty: boolean;
  onImport: (settings: StudioSettings) => void;
}) {
  const { t } = useLocale();
  const picker = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  const restoreFocus = useRef(false);
  const unavailable = useRef(disabled);
  unavailable.current = disabled;
  const [reading, setReading] = useState(false);
  const [candidate, setCandidate] = useState<{ name: string; settings: StudioSettings } | null>(
    null,
  );
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  useEffect(() => {
    if (!candidate && restoreFocus.current) {
      restoreFocus.current = false;
      chooseButton.current?.focus();
    }
  }, [candidate]);
  useEffect(() => {
    if (disabled) {
      request.current++;
      setReading(false);
      setCandidate(null);
      setError(null);
      setMessage(null);
    }
  }, [disabled]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || unavailable.current) return;
    const id = ++request.current;
    setCandidate(null);
    setMessage(null);
    setError(null);
    setReading(true);
    try {
      if (file.size > studioDesignByteLimit) throw new StudioDesignError('size');
      const imported = parseStudioDesign(await file.text());
      if (id === request.current && !unavailable.current)
        setCandidate({ name: file.name, settings: imported });
    } catch (cause) {
      if (id === request.current && !unavailable.current)
        setError(
          cause instanceof StudioDesignError
            ? cause.code === 'size'
              ? 'studio.fileTooLarge'
              : 'studio.fileInvalid'
            : 'studio.fileReadError',
        );
    } finally {
      if (id === request.current) setReading(false);
    }
  }
  function download() {
    if (disabled || !valid) return;
    setError(null);
    setMessage(null);
    let url: string | undefined;
    try {
      const file = new Blob([serializeStudioDesign(settings)], {
        type: 'application/json;charset=utf-8',
      });
      url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'auluniva-studio.json';
      document.body.append(link);
      link.click();
      link.remove();
      setMessage('studio.fileExported');
    } catch {
      setError('studio.fileExportError');
    } finally {
      if (url) {
        const objectUrl = url;
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    }
  }

  return (
    <details className="studio-history studio-transfer">
      <summary>{t('studio.transferTitle')}</summary>
      <p className="field-help">{t('studio.transferHelp')}</p>
      <div className="studio-secondary-actions">
        <button
          type="button"
          className="institution-refresh"
          disabled={disabled || !valid || reading}
          onClick={download}
        >
          {t('studio.fileExport')}
        </button>
        <button
          ref={chooseButton}
          type="button"
          className="institution-refresh"
          disabled={disabled || reading}
          onClick={() => picker.current?.click()}
        >
          {t('studio.fileChoose')}
        </button>
      </div>
      <input
        ref={picker}
        hidden
        type="file"
        accept=".json,application/json"
        aria-label={t('studio.fileChoose')}
        disabled={disabled || reading}
        onChange={(event) => void choose(event)}
      />
      {reading && (
        <p className="field-help" role="status">
          {t('studio.fileReading')}
        </p>
      )}
      {error && (
        <p className="field-help" role="alert">
          {t(error)}
        </p>
      )}
      {message && (
        <p className="field-help" role="status">
          {t(message)}
        </p>
      )}
      {candidate && (
        <div className="studio-import-review">
          <p className="studio-import-name">
            <span
              aria-hidden="true"
              className="studio-import-color"
              style={{ backgroundColor: candidate.settings.brandColor }}
            />
            <strong dir="auto">{candidate.name}</strong>
          </p>
          <p className="field-help" role="status">
            {t(dirty ? 'studio.fileReplaceDirty' : 'studio.fileReady')}
          </p>
          <div className="studio-secondary-actions">
            <button
              type="button"
              className="check-button"
              disabled={disabled || reading}
              onClick={() => {
                if (!unavailable.current) {
                  restoreFocus.current = true;
                  onImport(candidate.settings);
                  setCandidate(null);
                  setMessage(null);
                }
              }}
            >
              {t('studio.fileApply')}
            </button>
            <button
              type="button"
              className="institution-refresh"
              onClick={() => {
                restoreFocus.current = true;
                setCandidate(null);
              }}
            >
              {t('organization.cancel')}
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
