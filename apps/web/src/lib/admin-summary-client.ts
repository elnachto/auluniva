import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';

export type ActivityKind =
  | 'course.created'
  | 'student.activated'
  | 'enrollment.created'
  | 'submission.submitted'
  | 'grade.published'
  | 'teacher.activated';
export interface AdminSummary {
  totals: {
    courses: number;
    activeCourses: number;
    students: number;
    studentsActivated: number;
    teachers: number;
    teachersActivated: number;
    submitted: number;
    ungraded: number;
  };
  courses: {
    id: string;
    name: string;
    code: string;
    students: number;
    submitted: number;
    ungraded: number;
  }[];
  activity: {
    kind: ActivityKind;
    at: string;
    subject: string;
    courseId: string | null;
    courseName: string | null;
  }[];
}
const kinds: ActivityKind[] = [
  'course.created',
  'student.activated',
  'enrollment.created',
  'submission.submitted',
  'grade.published',
  'teacher.activated',
];
const count = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;

export function isAdminSummary(v: unknown): v is AdminSummary {
  const r = v as AdminSummary | null;
  return (
    !!r &&
    !!r.totals &&
    Object.values(r.totals).length === 8 &&
    Object.values(r.totals).every(count) &&
    Array.isArray(r.courses) &&
    r.courses.length <= 6 &&
    r.courses.every(
      (c) =>
        typeof c.id === 'string' &&
        typeof c.name === 'string' &&
        typeof c.code === 'string' &&
        [c.students, c.submitted, c.ungraded].every(count),
    ) &&
    Array.isArray(r.activity) &&
    r.activity.length <= 8 &&
    r.activity.every(
      (a) =>
        kinds.includes(a.kind) &&
        Number.isFinite(Date.parse(a.at)) &&
        typeof a.subject === 'string' &&
        (a.courseId === null || typeof a.courseId === 'string') &&
        (a.courseName === null || typeof a.courseName === 'string'),
    )
  );
}

export async function readAdminSummary(signal?: AbortSignal): Promise<AdminSummary> {
  let r: Response;
  try {
    r = await fetch('/api/v1/courses/summary', {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
    });
  } catch {
    throw new UiError('error.unconfirmed');
  }
  reportSessionResponse(r.status, signal);
  if ([401, 403].includes(r.status)) throw new UiError('error.access');
  const data: unknown = await r.json().catch(() => null);
  if (!r.ok) throw new UiError('error.unconfirmed');
  if (!isAdminSummary(data)) throw new UiError('error.unexpected');
  return data;
}

export function percent(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}
