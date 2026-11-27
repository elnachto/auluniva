import {
  localCandidates,
  localInput,
  parseSchedule,
  type AssignmentSchedule,
} from '@auluniva/scheduling';
import type { MessageKey } from '../i18n/catalog';
export interface ScheduleDraft {
  enabled: boolean;
  zone: string;
  due: string;
  cutoff: string;
  late: boolean;
  dueChoice: string;
  cutoffChoice: string;
}

export function changeDeadlineDate(draft: ScheduleDraft, date: string): ScheduleDraft {
  const time = draft.due.split('T')[1] ?? '';
  return { ...draft, due: time ? `${date}T${time}` : '', dueChoice: '' };
}

export function changeDeadlineTime(
  draft: ScheduleDraft,
  date: string,
  time: string,
): ScheduleDraft {
  return { ...draft, due: time ? `${date}T${time}` : '', dueChoice: '' };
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
