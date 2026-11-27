export interface AssignmentSchedule {
  timeZone: string;
  dueAt: string;
  cutoffAt: string;
}
export type ReceptionState = 'open' | 'late' | 'closed_manual' | 'closed_time';
export function validZone(value: unknown): value is string;
export function validInstant(value: unknown): value is string;
export function parseSchedule(value: unknown): AssignmentSchedule;
export function isSchedule(value: unknown): value is AssignmentSchedule;
export function localCandidates(value: string, zone: string): string[];
export function localInput(at: string, zone: string): string;
export function calendarDay(at: string, zone: string): string;
export function formatDeadline(locale: string, at: string, zone: string): string;
export function receptionAt(
  schedule: AssignmentSchedule | null,
  accepting: boolean,
  instant: string,
): ReceptionState;
