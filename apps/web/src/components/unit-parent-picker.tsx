'use client';

import { useEffect, useRef, useState } from 'react';
import {
  readUnit,
  readUnits,
  OrganizationAccessError,
  type AcademicUnit,
  type UnitPage,
} from '../lib/organization-client';
import { useLocale } from '../i18n/locale-provider';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';

/** Opciones acotadas: no descargar toda la organización para elegir una ubicación. */
export function UnitParentPicker({
  value,
  excludeId,
  disabled,
  institutionName,
  onChange,
  onAccessLost,
}: {
  value: string | null;
  excludeId?: string;
  disabled: boolean;
  institutionName: string;
  onChange: (id: string | null) => void;
  onAccessLost: () => void;
}) {
  const { t } = useLocale();
  const [page, setPage] = useState<UnitPage | null>(null);
  const [selected, setSelected] = useState<AcademicUnit | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<MessageKey | null>(null);
  const select = useRef<HTMLSelectElement>(null);
  const restoreFocus = useRef(false);

  function changePage(next: string | null) {
    restoreFocus.current = true;
    setCursor(next);
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    setSelected(null);
    void (async () => {
      try {
        const result = await readUnits(cursor, controller.signal);
        const current = value
          ? (result.units.find((unit) => unit.id === value) ??
            (await readUnit(value, controller.signal)))
          : null;
        if (!controller.signal.aborted) {
          setPage(result);
          setSelected(current);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(errorKey(cause));
          if (cause instanceof OrganizationAccessError) onAccessLost();
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [cursor, value, attempt, onAccessLost]);

  useEffect(() => {
    if (!loading && !disabled && !error && restoreFocus.current) {
      const active = document.activeElement;
      if (
        active === document.body ||
        active === select.current ||
        active?.closest('.unit-parent-pages')
      )
        select.current?.focus();
      restoreFocus.current = false;
    }
  }, [loading, disabled, error]);

  return (
    <div className="institution-field unit-parent-field">
      <label htmlFor="unit-parent">{t('organization.parent')}</label>
      <select
        ref={select}
        id="unit-parent"
        value={value ?? ''}
        disabled={disabled || loading || !!error}
        aria-describedby="unit-parent-help"
        onChange={(event) => {
          restoreFocus.current = true;
          onChange(event.target.value || null);
        }}
      >
        <option value="">{t('organization.institutionOption', { name: institutionName })}</option>
        {value && !page?.units.some((unit) => unit.id === value) && (
          <option value={value}>
            {selected
              ? t('organization.parentOption', { name: selected.name, code: selected.code })
              : t('organization.loading')}
          </option>
        )}
        {page?.units.map((unit) => (
          <option key={unit.id} value={unit.id} disabled={unit.id === excludeId}>
            {t('organization.parentOption', { name: unit.name, code: unit.code })}
          </option>
        ))}
      </select>
      <p id="unit-parent-help">{t('organization.parentHelp')}</p>
      {loading && <p role="status">{t('organization.loadingParents')}</p>}
      {error && (
        <p role="alert">
          {t(error)}{' '}
          <button
            type="button"
            className="institution-refresh"
            disabled={disabled || loading}
            onClick={() => setAttempt((count) => count + 1)}
          >
            {t('account.refresh')}
          </button>
        </p>
      )}
      {page && (cursor || page.nextCursor) && (
        <div className="unit-parent-pages">
          <button
            className="institution-refresh"
            type="button"
            disabled={disabled || loading || !cursor}
            onClick={() => changePage(null)}
          >
            {t('organization.firstParents')}
          </button>
          <button
            className="institution-refresh"
            type="button"
            disabled={disabled || loading || !page.nextCursor}
            onClick={() => changePage(page.nextCursor)}
          >
            {t('organization.moreParents')}
          </button>
        </div>
      )}
    </div>
  );
}
