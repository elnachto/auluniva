'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { studentAccounts, type StudentAccount } from '../lib/student-client';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';
export function StudentAccountPicker({
  value,
  onChange,
  disabled,
  help = 'enrollment.pickerHelp',
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  help?: MessageKey;
}) {
  const { t } = useLocale();
  const fieldId = useId();
  const [q, setQ] = useState(''),
    [after, setAfter] = useState<string | null>(null),
    [page, setPage] = useState<{ accounts: StudentAccount[]; nextCursor: string | null } | null>(
      null,
    ),
    [selected, setSelected] = useState<StudentAccount | null>(null),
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
        void studentAccounts(q, after, abort.signal)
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
      <label htmlFor={fieldId + '-search'}>{t('student.search')}</label>
      <input
        id={fieldId + '-search'}
        type="search"
        value={q}
        maxLength={80}
        placeholder={t('student.searchHelp')}
        disabled={disabled}
        onChange={(e) => {
          setQ(e.target.value);
          setAfter(null);
        }}
      />
      <label htmlFor={fieldId + '-select'}>{t('student.person')}</label>
      <select
        ref={field}
        id={fieldId + '-select'}
        required
        value={value}
        disabled={disabled || loading || !!error}
        onChange={(e) => {
          const r = options.find((a) => a.id === e.target.value) ?? null;
          setSelected(r);
          onChange(r?.id ?? '');
        }}
      >
        <option value="">{t('student.choose')}</option>
        {options.map((r) => (
          <option key={r.id} value={r.id} disabled={!r.active}>
            {t('student.option', { name: r.name, email: r.email })}
          </option>
        ))}
      </select>
      <p>{t(help)}</p>
      {loading && <p role="status">{t('account.loading')}</p>}
      {error && <p role="alert">{t(error)}</p>}
      {page && (after || page.nextCursor) && (
        <div className="unit-pagination">
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading || !after}
            onClick={() => {
              pageFocus.current = true;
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
              pageFocus.current = true;
              setAfter(page.nextCursor);
            }}
          >
            {t('organization.nextPage')}
          </button>
        </div>
      )}
    </div>
  );
}
