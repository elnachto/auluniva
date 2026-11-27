'use client';
import { useEffect, useRef, useState } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { teachingAccounts, type TeachingAccount } from '../lib/teaching-client';
import { errorKey } from '../lib/ui-error';

export function TeachingAccountPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const [q, setQ] = useState(''),
    [after, setAfter] = useState<string | null>(null),
    [page, setPage] = useState<{ accounts: TeachingAccount[]; nextCursor: string | null } | null>(
      null,
    ),
    [selected, setSelected] = useState<TeachingAccount | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<MessageKey | null>(null);
  const field = useRef<HTMLSelectElement>(null),
    pageFocus = useRef(false);
  useEffect(() => {
    const abort = new AbortController();
    setPage(null);
    setLoading(true);
    setError(null);
    const timer = setTimeout(
      () => {
        void teachingAccounts(q, after, abort.signal)
          .then((r) => {
            if (!abort.signal.aborted) setPage(r);
          })
          .catch((e) => {
            if (!abort.signal.aborted) setError(errorKey(e));
          })
          .finally(() => {
            if (!abort.signal.aborted) {
              setLoading(false);
              if (pageFocus.current) {
                field.current?.focus();
                pageFocus.current = false;
              }
            }
          });
      },
      q ? 250 : 0,
    );
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [q, after]);
  const rows = page?.accounts ?? [];
  const options = selected && !rows.some((r) => r.id === selected.id) ? [selected, ...rows] : rows;
  return (
    <div className="institution-field academic-reference">
      <label htmlFor="teaching-account-search">{t('teaching.search')}</label>
      <input
        id="teaching-account-search"
        type="search"
        value={q}
        maxLength={80}
        placeholder={t('teaching.searchHelp')}
        disabled={disabled}
        onChange={(e) => {
          setQ(e.target.value);
          setAfter(null);
        }}
      />
      <label htmlFor="teaching-account-select">{t('teaching.teacher')}</label>
      <select
        ref={field}
        id="teaching-account-select"
        required
        value={value}
        disabled={disabled || loading || !!error}
        onChange={(e) => {
          const r = options.find((a) => a.id === e.target.value) ?? null;
          setSelected(r);
          onChange(r?.id ?? '');
        }}
      >
        <option value="">{t('teaching.choose')}</option>
        {options.map((r) => (
          <option key={r.id} value={r.id} disabled={!r.active || !r.teacherActive}>
            {r.unitName
              ? t('teaching.option', { name: r.name, unit: r.unitName, email: r.email })
              : t('admin.teachingOption', { name: r.name, email: r.email })}
          </option>
        ))}
      </select>
      <p>{t('admin.pickerHelp')}</p>
      {loading && <p role="status">{t('account.loading')}</p>}
      {error && <p role="alert">{t(error)}</p>}
      {page && (after || page.nextCursor) && (
        <div className="unit-pagination">
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !after}
            onClick={() => setAfter(null)}
          >
            {t('organization.firstPage')}
          </button>
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('organization.nextPage')}
          </button>
        </div>
      )}
    </div>
  );
}
