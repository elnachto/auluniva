'use client';
import { useEffect, useRef, useState } from 'react';
import {
  readAcademicReferences,
  AcademicAccessError,
  type AcademicReference,
  type ReferenceKind,
  type ReferencePage,
} from '../lib/academics-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function AcademicReferencePicker({
  kind,
  value,
  disabled,
  onChange,
  onAccessLost,
}: {
  kind: ReferenceKind;
  value: AcademicReference | null;
  disabled: boolean;
  onChange: (value: AcademicReference | null) => void;
  onAccessLost: () => void;
}) {
  const { t } = useLocale();
  const [query, setQuery] = useState(''),
    [after, setAfter] = useState<string | null>(null),
    [page, setPage] = useState<ReferencePage | null>(null);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState<MessageKey | null>(null),
    [attempt, setAttempt] = useState(0);
  const select = useRef<HTMLSelectElement>(null),
    restoreFocus = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    // Evita una petición por cada tecla, manteniendo la búsqueda y paginación acotadas.
    const timer = window.setTimeout(
      () => {
        void readAcademicReferences(kind, query, after, controller.signal)
          .then((result) => {
            if (!controller.signal.aborted) setPage(result);
          })
          .catch((cause) => {
            if (!controller.signal.aborted) {
              setError(errorKey(cause));
              if (cause instanceof AcademicAccessError) onAccessLost();
            }
          })
          .finally(() => {
            if (!controller.signal.aborted) setLoading(false);
          });
      },
      query ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [kind, query, after, attempt, onAccessLost]);
  useEffect(() => {
    if (!loading && restoreFocus.current) {
      select.current?.focus();
      restoreFocus.current = false;
    }
  }, [loading]);
  const id = 'academic-reference-' + kind;
  return (
    <div className="institution-field academic-reference">
      <label htmlFor={id}>
        {t(
          kind === 'subjects'
            ? 'academic.subject'
            : kind === 'periods'
              ? 'academic.period'
              : 'academic.course',
        )}
      </label>
      <input
        type="search"
        aria-label={t('academic.searchReference', {
          name: t(
            kind === 'subjects'
              ? 'subject.title'
              : kind === 'periods'
                ? 'academic.periods'
                : 'course.title',
          ),
        })}
        placeholder={t('academic.search')}
        maxLength={80}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setAfter(null);
        }}
        disabled={disabled}
      />
      <select
        ref={select}
        id={id}
        value={value?.id ?? ''}
        required={kind === 'subjects'}
        disabled={disabled || loading || !!error}
        onChange={(e) => onChange(page?.options.find((r) => r.id === e.target.value) ?? null)}
      >
        <option value="">
          {t(
            kind === 'subjects'
              ? 'academic.chooseSubject'
              : kind === 'periods'
                ? 'academic.noPeriod'
                : 'academic.noCourse',
          )}
        </option>
        {value && !page?.options.some((r) => r.id === value.id) && (
          <option value={value.id}>
            {t('academic.referenceOption', { name: value.name, code: value.code })}
          </option>
        )}
        {page?.options.map((r) => (
          <option key={r.id} value={r.id}>
            {t('academic.referenceOption', { name: r.name, code: r.code })}
          </option>
        ))}
      </select>
      {loading && <p role="status">{t('academic.loadingChoices')}</p>}
      {page && !page.options.length && <p>{t('academic.noMatches')}</p>}
      {error && (
        <p role="alert">
          {t(error)}{' '}
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled}
            onClick={() => setAttempt((n) => n + 1)}
          >
            {t('account.refresh')}
          </button>
        </p>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-parent-pages" aria-label={t('academic.referencePages')}>
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !after}
            onClick={() => {
              restoreFocus.current = true;
              setAfter(null);
            }}
          >
            {t('organization.firstPage')}
          </button>
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !page.nextCursor}
            onClick={() => {
              restoreFocus.current = true;
              setAfter(page.nextCursor);
            }}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
    </div>
  );
}
