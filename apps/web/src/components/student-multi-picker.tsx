'use client';
import { useEffect, useId, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { studentAccounts, type StudentAccount } from '../lib/student-client';
import { errorKey } from '../lib/ui-error';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';

export function StudentMultiPicker({
  selected,
  onChange,
  disabled,
}: {
  selected: Map<string, StudentAccount>;
  onChange: (next: Map<string, StudentAccount>) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  const [q, setQ] = useState('');
  const [after, setAfter] = useState<string | null>(null);
  const [page, setPage] = useState<{
    accounts: StudentAccount[];
    nextCursor: string | null;
  } | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(
      () => {
        studentAccounts(q, after, abort.signal)
          .then((r) => {
            if (!abort.signal.aborted) {
              setPage(r);
              setError(null);
            }
          })
          .catch((e) => {
            if (!abort.signal.aborted) setError(errorKey(e));
          });
      },
      q ? 250 : 0,
    );
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [q, after]);
  const rows = (page?.accounts ?? []).filter((a) => a.active);
  const toggle = (a: StudentAccount, on: boolean) => {
    const next = new Map(selected);
    if (on) next.set(a.id, a);
    else next.delete(a.id);
    onChange(next);
  };
  return (
    <div className="student-multi-picker">
      <div className="institution-field">
        <label htmlFor={id + '-q'}>{t('admin.bulk.search')}</label>
        <input
          id={id + '-q'}
          type="search"
          maxLength={80}
          value={q}
          disabled={disabled}
          onChange={(e) => {
            setQ(e.target.value);
            setAfter(null);
          }}
        />
      </div>
      <div className="roster-actions">
        <button
          type="button"
          className="organization-text-button"
          disabled={disabled || !rows.length}
          onClick={() => {
            const next = new Map(selected);
            rows.forEach((a) => next.set(a.id, a));
            onChange(next);
          }}
        >
          {t('admin.bulk.selectPage', { count: rows.length })}
        </button>
        <span role="status">{t('admin.bulk.selected', { count: selected.size })}</span>
      </div>
      {error && <p role="alert">{t(error)}</p>}
      <fieldset className="student-multi-list" disabled={disabled}>
        <legend className="sr-only">{t('admin.bulk.listLabel')}</legend>
        {rows.map((a) => (
          <label key={a.id}>
            <WorkspaceCheckbox
              label={t('admin.bulk.choose', { name: a.name, email: a.email })}
              checked={selected.has(a.id)}
              onChange={(e) => toggle(a, e.target.checked)}
            />
            <span>
              <strong>{a.name}</strong> {a.email}
            </span>
          </label>
        ))}
      </fieldset>
      {page && (after || page.nextCursor) && (
        <div className="roster-actions">
          <button
            type="button"
            className="organization-text-button"
            disabled={!after}
            onClick={() => setAfter(null)}
          >
            {t('organization.firstPage')}
          </button>
          <button
            type="button"
            className="organization-text-button"
            disabled={!page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('organization.nextPage')}
          </button>
        </div>
      )}
    </div>
  );
}
