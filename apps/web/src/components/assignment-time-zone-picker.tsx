'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';

export function AssignmentTimeZonePicker({
  value,
  id,
  disabled,
  onChange,
}: {
  value: string;
  id: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const { t } = useLocale();
  const [zones, setZones] = useState<string[]>(['UTC']);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(20);
  const picker = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    setZones([...new Set(['UTC', value, ...Intl.supportedValuesOf('timeZone')])].sort());
  }, [value]);
  const matches = zones.filter((zone) =>
    zone
      .toLowerCase()
      .replaceAll('_', ' ')
      .includes(query.toLowerCase().trim().replaceAll('_', ' ')),
  );
  return (
    <details
      ref={picker}
      className="schedule-zone-picker"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && picker.current?.open) {
          event.preventDefault();
          event.stopPropagation();
          picker.current.open = false;
          summary.current?.focus();
        }
      }}
    >
      <summary ref={summary}>{t('schedule.zoneValue', { zone: value })}</summary>
      <label htmlFor={id}>{t('schedule.searchZone')}</label>
      <input
        id={id}
        type="search"
        maxLength={80}
        disabled={disabled}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setLimit(20);
        }}
      />
      <ul>
        {matches.slice(0, limit).map((zone) => (
          <li key={zone}>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={zone === value}
              onClick={() => {
                onChange(zone);
                if (picker.current) picker.current.open = false;
                summary.current?.focus();
              }}
            >
              {zone}
            </button>
          </li>
        ))}
      </ul>
      {!matches.length && <p>{t('schedule.noZones')}</p>}
      {matches.length > limit && (
        <button
          type="button"
          className="institution-refresh"
          disabled={disabled}
          onClick={() => setLimit((value) => value + 20)}
        >
          {t('schedule.moreZones')}
        </button>
      )}
    </details>
  );
}
