'use client';
import { useEffect, useRef, useState } from 'react';
import { localCandidates, formatDeadline } from '@auluniva/scheduling';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import type { ScheduleDraft } from '../lib/assignment-schedule-draft';
import { ChoiceField } from './ui/choice-field';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';
export function AssignmentScheduleFields({
  value: d,
  onChange,
  disabled,
  id,
}: {
  value: ScheduleDraft;
  onChange: (v: ScheduleDraft) => void;
  disabled: boolean;
  id: string;
}) {
  const { t, locale } = useLocale();
  const [zones, setZones] = useState<string[]>(['UTC']),
    [q, setQ] = useState(''),
    [limit, setLimit] = useState(20);
  const picker = useRef<HTMLDetailsElement>(null),
    summary = useRef<HTMLElement>(null);
  useEffect(() => {
    setZones([...new Set(['UTC', d.zone, ...Intl.supportedValuesOf('timeZone')])].sort());
  }, [d.zone]);
  const matches = zones.filter((z) =>
    z.toLowerCase().replaceAll('_', ' ').includes(q.toLowerCase().trim().replaceAll('_', ' ')),
  );
  const field = (key: 'due' | 'cutoff', label: MessageKey) => {
    const input = d[key],
      candidates = localCandidates(input, d.zone),
      choice = key === 'due' ? 'dueChoice' : 'cutoffChoice';
    return (
      <div className="institution-field">
        <label htmlFor={id + '-' + key}>{t(label)}</label>
        <input
          type="datetime-local"
          step="1"
          min="0001-01-01T00:00:00"
          max="9999-12-31T23:59:59"
          id={id + '-' + key}
          required
          value={input}
          onChange={(e) => onChange({ ...d, [key]: e.target.value, [choice]: '' })}
        />
        {input && !candidates.length && (
          <p className="status-message" role="alert">
            {t('schedule.gap')}
          </p>
        )}
        {candidates.length > 1 && (
          <ChoiceField
            label={t('schedule.chooseOccurrence')}
            value={d[choice]}
            disabled={disabled}
            options={candidates.map((v) => ({
              value: v,
              label: formatDeadline(locale, v, d.zone),
            }))}
            onChange={(v) => onChange({ ...d, [choice]: v })}
          />
        )}
      </div>
    );
  };
  return (
    <fieldset className="assignment-schedule-fields workspace-checks" disabled={disabled}>
      <legend>{t('schedule.title')}</legend>
      <label>
        <WorkspaceCheckbox
          label={t('schedule.enabled')}
          checked={d.enabled}
          onChange={(e) => onChange({ ...d, enabled: e.target.checked })}
        />
        <span>{t('schedule.enabled')}</span>
      </label>
      {d.enabled ? (
        <>
          <details
            ref={picker}
            className="schedule-zone-picker"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && picker.current?.open) {
                e.preventDefault();
                e.stopPropagation();
                picker.current.open = false;
                summary.current?.focus();
              }
            }}
          >
            <summary ref={summary}>{t('schedule.zoneValue', { zone: d.zone })}</summary>
            <label htmlFor={id + '-zone-search'}>{t('schedule.searchZone')}</label>
            <input
              id={id + '-zone-search'}
              type="search"
              maxLength={80}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLimit(20);
              }}
            />
            <ul>
              {matches.slice(0, limit).map((z) => (
                <li key={z}>
                  <button
                    type="button"
                    aria-pressed={z === d.zone}
                    onClick={() => {
                      onChange({ ...d, zone: z, dueChoice: '', cutoffChoice: '' });
                      if (picker.current) picker.current.open = false;
                      summary.current?.focus();
                    }}
                  >
                    {z}
                  </button>
                </li>
              ))}
            </ul>
            {!matches.length && <p>{t('schedule.noZones')}</p>}
            {matches.length > limit && (
              <button
                type="button"
                className="institution-refresh"
                onClick={() => setLimit((v) => v + 20)}
              >
                {t('schedule.moreZones')}
              </button>
            )}
          </details>
          {field('due', 'schedule.due')}
          <label>
            <WorkspaceCheckbox
              label={t('schedule.allowLate')}
              checked={d.late}
              onChange={(e) => onChange({ ...d, late: e.target.checked })}
            />
            <span>{t('schedule.allowLate')}</span>
          </label>
          {d.late && field('cutoff', 'schedule.cutoff')}
          <p className="teacher-note">{t('schedule.boundaries')}</p>
        </>
      ) : (
        <p className="teacher-note">{t('schedule.legacy')}</p>
      )}
    </fieldset>
  );
}
