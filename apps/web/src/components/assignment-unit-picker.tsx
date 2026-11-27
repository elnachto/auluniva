'use client';
import { useEffect, useRef, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { readAssignmentUnits, type AssignmentUnit } from '../lib/assignment-client';
import { errorKey } from '../lib/ui-error';
import { ChoiceField } from './ui/choice-field';
const states: Record<AssignmentUnit['state'], MessageKey> = {
  draft: 'assignment.draft',
  published: 'assignment.published',
  archived: 'assignment.archived',
};

/** Paginated metadata only; choosing a container never grants authority over its content. */
export function AssignmentUnitPicker({
  courseId,
  value,
  disabled,
  onChange,
}: {
  courseId: string;
  value: AssignmentUnit | null;
  disabled: boolean;
  onChange: (unit: AssignmentUnit | null) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false),
    [after, setAfter] = useState<string | null>(null),
    [page, setPage] = useState<{ units: AssignmentUnit[]; nextCursor: string | null } | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState<MessageKey | null>(null),
    [attempt, setAttempt] = useState(0);
  const choices = useRef<HTMLDivElement>(null),
    restore = useRef(false);
  useEffect(() => {
    if (!open) return;
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readAssignmentUnits(courseId, after, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [courseId, open, after, attempt]);
  useEffect(() => {
    if (!loading && page && restore.current) {
      choices.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
      restore.current = false;
    }
  }, [loading, page]);
  const options = [
    { value: '', label: t('assignment.noUnit') },
    ...(value && !page?.units.some((u) => u.id === value.id)
      ? [
          {
            value: value.id,
            label: t('assignment.unitOption', {
              title: value.title,
              state: t(states[value.state]),
            }),
          },
        ]
      : []),
    ...(page?.units.map((u) => ({
      value: u.id,
      label: t('assignment.unitOption', { title: u.title, state: t(states[u.state]) }),
    })) ?? []),
  ];
  return (
    <div className="assignment-unit-picker">
      <div className="assignment-unit-selection">
        <p>{t('assignment.location', { unit: value?.title ?? t('assignment.noUnit') })}</p>
        <button
          type="button"
          className="institution-refresh"
          disabled={disabled}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {t(open ? 'assignment.closeUnits' : 'assignment.chooseUnit')}
        </button>
      </div>
      {open && (
        <div ref={choices} className="assignment-unit-choices">
          <ChoiceField
            label={t('assignment.unit')}
            value={value?.id ?? ''}
            disabled={disabled || loading || !!error}
            options={options}
            onChange={(id) =>
              onChange(page?.units.find((u) => u.id === id) ?? (value?.id === id ? value : null))
            }
          />
          {loading && <p role="status">{t('account.loading')}</p>}
          {page && !page.units.length && <p className="field-help">{t('assignment.noUnits')}</p>}
          {error && (
            <p role="alert">
              {t(error)}{' '}
              <button
                type="button"
                className="institution-refresh"
                disabled={disabled}
                onClick={() => setAttempt((v) => v + 1)}
              >
                {t('account.refresh')}
              </button>
            </p>
          )}
          {page && (after || page.nextCursor) && (
            <nav className="unit-pagination" aria-label={t('assignment.unitPages')}>
              <button
                type="button"
                className="institution-refresh"
                disabled={disabled || loading || !after}
                onClick={() => {
                  restore.current = true;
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
                  restore.current = true;
                  setAfter(page.nextCursor);
                }}
              >
                {t('organization.nextPage')}
              </button>
            </nav>
          )}
        </div>
      )}
      <p className="field-help">
        {t(value ? 'aula.assignment.selectedUnitHelp' : 'assignment.unitHelp')}
      </p>
    </div>
  );
}
