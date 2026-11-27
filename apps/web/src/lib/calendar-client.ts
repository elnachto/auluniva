export interface CalendarEvent {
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

export interface CalendarResponse {
  events: CalendarEvent[];
  courses: { id: string; name: string }[];
}

export async function readCalendarEvents(
  options?: { courseId?: string; limit?: number },
  signal?: AbortSignal,
): Promise<CalendarResponse> {
  const params = new URLSearchParams();
  if (options?.courseId) params.set('courseId', options.courseId);
  if (options?.limit) params.set('limit', String(options.limit));
  const query = params.toString();
  const res = await fetch(`/api/v1/calendar/events${query ? `?${query}` : ''}`, {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(`Calendar request failed: ${res.status}`);
  return (await res.json()) as CalendarResponse;
}

export function groupEventsByDate(events: readonly CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    const day = ev.dueDate.slice(0, 10);
    const list = map.get(day) ?? [];
    list.push(ev);
    map.set(day, list);
  }
  return map;
}

export function buildMonthDays(year: number, monthIndex: number): { dateKey: string; day: number; inMonth: boolean }[] {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const startWeekday = (first.getUTCDay() + 6) % 7;
  const start = new Date(Date.UTC(year, monthIndex, 1 - startWeekday));
  const cells: { dateKey: string; day: number; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i += 1) {
    const cur = new Date(start.getTime() + i * 86_400_000);
    const y = cur.getUTCFullYear();
    const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
    const d = String(cur.getUTCDate()).padStart(2, '0');
    cells.push({
      dateKey: `${y}-${m}-${d}`,
      day: cur.getUTCDate(),
      inMonth: cur.getUTCMonth() === monthIndex,
    });
  }
  return cells;
}

export function daysUntilDate(dueDate: string, now = new Date()): number {
  const target = Date.parse(`${dueDate.slice(0, 10)}T00:00:00Z`);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (!Number.isFinite(target)) return 0;
  return Math.round((target - today) / 86_400_000);
}
