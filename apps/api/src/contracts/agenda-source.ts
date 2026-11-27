export const AGENDA_SOURCE = Symbol('AgendaSource');

export interface AgendaEntry {
  id: string;
  source: 'assignment' | 'quiz';
  title: string;
  courseId: string;
  courseName: string;
  dueDate: string;
  at: string | null;
  timeZone: string | null;
  kind: 'due' | 'cutoff' | null;
}

export interface AgendaSource {
  upcoming(token: string, limit?: number): Promise<AgendaEntry[]>;
}
