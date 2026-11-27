import { isSchedule, type AssignmentSchedule, type ReceptionState } from '@auluniva/scheduling';
import { isAssignmentDate } from './assignment-date';
import { isContentFormat, type ContentFormat } from './rich-text';
import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export type AssignmentState = 'draft' | 'published' | 'archived';
export interface AssignmentUnit {
  id: string;
  title: string;
  state: AssignmentState;
}
export interface CourseAssignment {
  id: string;
  title: string;
  instructions: string;
  format?: ContentFormat;
  dueDate: string | null;
  acceptingResponses: boolean;
  schedule: AssignmentSchedule | null;
  reception: ReceptionState;
  serverNow: string;
  state: AssignmentState;
  unit: AssignmentUnit | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface AssignmentPage {
  assignments: CourseAssignment[];
  nextCursor: string | null;
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function unit(v: unknown): v is AssignmentUnit {
  if (!v || typeof v !== 'object') return false;
  const u = v as AssignmentUnit;
  return (
    uuid(u.id) &&
    typeof u.title === 'string' &&
    u.title.length >= 2 &&
    u.title.length <= 160 &&
    ['draft', 'published', 'archived'].includes(u.state)
  );
}
function assignment(v: unknown): v is CourseAssignment {
  if (!v || typeof v !== 'object') return false;
  const a = v as CourseAssignment;
  return (
    uuid(a.id) &&
    typeof a.title === 'string' &&
    a.title.length >= 2 &&
    a.title.length <= 160 &&
    isContentFormat(a.format) &&
    typeof a.instructions === 'string' &&
    a.instructions.length > 0 &&
    a.instructions.length <= 8000 &&
    (a.schedule === null || isSchedule(a.schedule)) &&
    ['open', 'late', 'closed_manual', 'closed_time'].includes(a.reception) &&
    typeof a.serverNow === 'string' &&
    Number.isFinite(Date.parse(a.serverNow)) &&
    typeof a.acceptingResponses === 'boolean' &&
    (a.dueDate === null || isAssignmentDate(a.dueDate)) &&
    ['draft', 'published', 'archived'].includes(a.state) &&
    (a.unit === null || unit(a.unit)) &&
    Number.isSafeInteger(a.version) &&
    a.version > 0 &&
    [a.createdAt, a.updatedAt].every((x) => typeof x === 'string' && Number.isFinite(Date.parse(x)))
  );
}
async function request(
  courseId: string,
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch('/api/v1/courses/' + encodeURIComponent(courseId) + '/assignments' + path, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
      headers: body ? { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' } : {},
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new UiError('error.unconfirmed');
  }
  reportSessionResponse(r.status, signal);
  const data: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'ASSIGNMENT_SCHEDULE_INVALID'
        ? 'schedule.invalid'
        : code === 'ASSIGNMENT_CONFLICT'
          ? 'assignment.conflict'
          : code === 'ASSIGNMENT_UNIT_UNAVAILABLE'
            ? 'assignment.unitUnavailable'
            : [401, 403].includes(r.status)
              ? 'error.access'
              : r.status === 404
                ? 'assignment.unavailable'
                : r.status === 400
                  ? 'error.invalidInput'
                  : 'error.unconfirmed',
    );
  }
  return data;
}
export async function readAssignments(
  courseId: string,
  after: string | null,
  publishedOnly: boolean,
  signal?: AbortSignal,
  unitId?: string,
): Promise<AssignmentPage> {
  const params = new URLSearchParams();
  if (after) params.set('after', after);
  if (publishedOnly) params.set('publishedOnly', 'true');
  if (unitId) params.set('unitId', unitId);
  const r = (await request(
    courseId,
    params.size ? '?' + params : '',
    'GET',
    undefined,
    signal,
  )) as AssignmentPage | null;
  if (
    !r ||
    !Array.isArray(r.assignments) ||
    r.assignments.length > 20 ||
    !r.assignments.every(assignment) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r;
}
export async function readAssignmentUnits(
  courseId: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<{ units: AssignmentUnit[]; nextCursor: string | null }> {
  const r = (await request(
    courseId,
    '/unit-options' + (after ? '?after=' + encodeURIComponent(after) : ''),
    'GET',
    undefined,
    signal,
  )) as { units: unknown[]; nextCursor: unknown } | null;
  if (
    !r ||
    !Array.isArray(r.units) ||
    r.units.length > 20 ||
    !r.units.every(unit) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r as { units: AssignmentUnit[]; nextCursor: string | null };
}
export async function saveAssignment(
  courseId: string,
  row: CourseAssignment | null,
  draft: {
    title: string;
    instructions: string;
    format?: ContentFormat;
    dueDate: string;
    state: AssignmentState;
    unitId: string | null;
    acceptingResponses: boolean;
    schedule: AssignmentSchedule | null;
  },
) {
  const body = {
    ...draft,
    dueDate: draft.dueDate || null,
    ...(row ? { version: row.version } : {}),
  };
  const r = (await request(
    courseId,
    row ? '/' + encodeURIComponent(row.id) : '',
    row ? 'PATCH' : 'POST',
    body,
  )) as { assignment: unknown } | null;
  if (!r || !assignment(r.assignment)) throw new UiError('error.unconfirmed');
  return r.assignment;
}
