'use client';
import { useLocale } from '../i18n/locale-provider';
import type { ScheduleDraft } from '../lib/assignment-schedule-draft';
import { changeDeadlineDate, changeDeadlineTime } from '../lib/assignment-schedule-draft';
import { AssignmentTimeZonePicker } from './assignment-time-zone-picker';
import { ScheduleOccurrence } from './schedule-occurrence';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';

export function AssignmentScheduleFields({
  value: draft,
  dueDate,
  onChange,
  disabled,
  id,
}: {
  value: ScheduleDraft;
  dueDate: string;
  onChange: (value: ScheduleDraft, date: string) => void;
  disabled: boolean;
  id: string;
}) {
  const { t } = useLocale();
  return (
    <fieldset className="assignment-schedule-fields workspace-checks" disabled={disabled}>
      <legend>{t('aula.deadline.title')}</legend>
      <div className="institution-field">
        <label htmlFor={id + '-date'}>{t('aula.deadline.date')}</label>
        <input
          id={id + '-date'}
          type="date"
          min="0001-01-01"
          max="9999-12-31"
          required={draft.enabled}
          value={dueDate}
          onChange={(event) =>
            onChange(changeDeadlineDate(draft, event.target.value), event.target.value)
          }
        />
      </div>
      <label>
        <WorkspaceCheckbox
          label={t('aula.deadline.useTime')}
          checked={draft.enabled}
          onChange={(event) => onChange({ ...draft, enabled: event.target.checked }, dueDate)}
        />
        <span>{t('aula.deadline.useTime')}</span>
      </label>
      {draft.enabled ? (
        <>
          <AssignmentTimeZonePicker
            id={id + '-zone'}
            value={draft.zone}
            disabled={disabled}
            onChange={(zone) =>
              onChange({ ...draft, zone, dueChoice: '', cutoffChoice: '' }, dueDate)
            }
          />
          <div className="institution-field">
            <label htmlFor={id + '-time'}>{t('aula.deadline.time')}</label>
            <input
              id={id + '-time'}
              type="time"
              step="60"
              required
              value={draft.due.split('T')[1]?.slice(0, 5) ?? ''}
              onChange={(event) =>
                onChange(changeDeadlineTime(draft, dueDate, event.target.value), dueDate)
              }
            />
            <ScheduleOccurrence
              input={draft.due}
              zone={draft.zone}
              value={draft.dueChoice}
              disabled={disabled}
              onChange={(dueChoice) => onChange({ ...draft, dueChoice }, dueDate)}
            />
          </div>
          <label>
            <WorkspaceCheckbox
              label={t('schedule.allowLate')}
              checked={draft.late}
              onChange={(event) => onChange({ ...draft, late: event.target.checked }, dueDate)}
            />
            <span>{t('schedule.allowLate')}</span>
          </label>
          {draft.late && (
            <div className="institution-field">
              <label htmlFor={id + '-cutoff'}>{t('schedule.cutoff')}</label>
              <input
                id={id + '-cutoff'}
                type="datetime-local"
                step="60"
                min="0001-01-01T00:00"
                max="9999-12-31T23:59"
                required
                value={draft.cutoff.slice(0, 16)}
                onChange={(event) =>
                  onChange({ ...draft, cutoff: event.target.value, cutoffChoice: '' }, dueDate)
                }
              />
              <ScheduleOccurrence
                input={draft.cutoff}
                zone={draft.zone}
                value={draft.cutoffChoice}
                disabled={disabled}
                onChange={(cutoffChoice) => onChange({ ...draft, cutoffChoice }, dueDate)}
              />
            </div>
          )}
          <p className="teacher-note">{t('schedule.boundaries')}</p>
        </>
      ) : (
        <p className="teacher-note">{t(dueDate ? 'aula.deadline.dayOnly' : 'assignment.noDue')}</p>
      )}
    </fieldset>
  );
}
