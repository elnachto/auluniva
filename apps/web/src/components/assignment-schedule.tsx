'use client';
import { useEffect, useRef, useState } from 'react';
import {
  localCandidates,
  localInput,
  formatDeadline,
  parseSchedule,
  receptionAt,
  type AssignmentSchedule,
  type ReceptionState,
} from '@auluniva/scheduling';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { ChoiceField } from './ui/choice-field';
export interface ScheduleDraft {
  enabled: boolean;
  zone: string;
  due: string;
  cutoff: string;
  late: boolean;
  dueChoice: string;
  cutoffChoice: string;
}
export function createScheduleDraft(value: AssignmentSchedule | null, zone = 'UTC'): ScheduleDraft {
  return {
    enabled: !!value,
    zone: value?.timeZone ?? zone,
    due: value ? localInput(value.dueAt, value.timeZone) : '',
    cutoff: value ? localInput(value.cutoffAt, value.timeZone) : '',
    late: !!value && value.cutoffAt !== value.dueAt,
    dueChoice: value?.dueAt ?? '',
    cutoffChoice: value?.cutoffAt ?? '',
  };
}
export function resolveScheduleDraft(d: ScheduleDraft): {
  schedule: AssignmentSchedule | null;
  error: MessageKey | null;
} {
  if (!d.enabled) return { schedule: null, error: null };
  const due = localCandidates(d.due, d.zone),
    cut = d.late ? localCandidates(d.cutoff, d.zone) : due;
  if (!due.length || !cut.length) return { schedule: null, error: 'schedule.gap' };
  const at = due.length === 1 ? due[0] : due.includes(d.dueChoice) ? d.dueChoice : null;
  const until = !d.late
    ? at
    : cut.length === 1
      ? cut[0]
      : cut.includes(d.cutoffChoice)
        ? d.cutoffChoice
        : null;
  if (!at || !until) return { schedule: null, error: 'schedule.ambiguous' };
  if (d.late && until <= at) return { schedule: null, error: 'schedule.order' };
  try {
    return {
      schedule: parseSchedule({ timeZone: d.zone, dueAt: at, cutoffAt: until }),
      error: null,
    };
  } catch {
    return { schedule: null, error: 'schedule.invalid' };
  }
}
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
        <input
          type="checkbox"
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
            <input
              type="checkbox"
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
export function ScheduleSummary({ value }: { value: AssignmentSchedule | null }) {
  const { t, locale } = useLocale();
  if (!value) return null;
  return (
    <div className="assignment-schedule-summary">
      <p>{t('schedule.zoneValue', { zone: value.timeZone })}</p>
      <dl>
        <dt>{t('schedule.due')}</dt>
        <dd>
          <time dateTime={value.dueAt}>{formatDeadline(locale, value.dueAt, value.timeZone)}</time>
        </dd>
        {value.cutoffAt !== value.dueAt && (
          <>
            <dt>{t('schedule.cutoff')}</dt>
            <dd>
              <time dateTime={value.cutoffAt}>
                {formatDeadline(locale, value.cutoffAt, value.timeZone)}
              </time>
            </dd>
          </>
        )}
      </dl>
      {value.cutoffAt === value.dueAt && <p>{t('schedule.noLate')}</p>}
    </div>
  );
}
export const receptionKeys: Record<ReceptionState, MessageKey> = {
  open: 'schedule.open',
  late: 'schedule.late',
  closed_manual: 'assignment.responsesClosed',
  closed_time: 'schedule.closed',
};
// Presentation follows elapsed monotonic time from a server reading. Writes always recheck PostgreSQL.
export function useReception(
  schedule: AssignmentSchedule | null,
  initial: ReceptionState,
  serverNow: string,
) {
  const [state, setState] = useState(initial);
  useEffect(() => {
    const start = performance.now(),
      base = Date.parse(serverNow);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const now = base + performance.now() - start;
      setState(
        initial === 'closed_manual'
          ? 'closed_manual'
          : receptionAt(schedule, true, new Date(now).toISOString()),
      );
      if (timer) clearTimeout(timer);
      const next = schedule
        ? [schedule.dueAt, schedule.cutoffAt].map(Date.parse).find((v) => v > now)
        : undefined;
      if (next !== undefined)
        timer = setTimeout(update, Math.min(Math.max(next - now + 5, 10), 2147483000));
    };
    update();
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [initial, serverNow, schedule?.dueAt, schedule?.cutoffAt, schedule?.timeZone]);
  return state;
}
export function ReceptionLabel({
  assignment,
}: {
  assignment: { schedule: AssignmentSchedule | null; reception: ReceptionState; serverNow: string };
}) {
  const { t } = useLocale();
  const state = useReception(assignment.schedule, assignment.reception, assignment.serverNow);
  return assignment.schedule || state === 'closed_manual' ? (
    <span>{t(receptionKeys[state])}</span>
  ) : null;
}
