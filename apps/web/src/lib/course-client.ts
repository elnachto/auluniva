import { validInstant, validZone } from '@auluniva/scheduling';
import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
import { isAssignmentDate } from './assignment-date';
export interface Course {
  id: string;
  name: string;
  code: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  permissions: string[];
  subjectId?: string | null;
  periodId?: string | null;
  subjectName?: string | null;
  periodName?: string | null;
}
export interface CoursePage {
  courses: Course[];
  nextCursor: string | null;
}
export interface CourseOverview extends CoursePage {
  total: number;
  upcoming: {
    id: string;
    title: string;
    courseId: string;
    courseName: string;
    dueDate: string;
    at: string | null;
    timeZone: string | null;
    kind: 'due' | 'cutoff' | null;
  }[];
}
export class CourseAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
async function request(
  path: string,
  body?: object,
  signal?: AbortSignal,
  method?: string,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/courses' + path, {
      method: method ?? (body ? 'POST' : 'GET'),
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
  reportSessionResponse(response.status, signal);
  if ([401, 403].includes(response.status)) throw new CourseAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'COURSE_CONFLICT'
        ? 'course.conflict'
        : code === 'DUPLICATE_CODE'
          ? 'course.duplicateCode'
          : response.status === 404
            ? 'course.notFound'
            : response.status === 400
              ? 'error.invalidInput'
              : 'error.unconfirmed',
    );
  }
  return data;
}
function isCourse(value: unknown): value is Course {
  if (!value || typeof value !== 'object') return false;
  const course = value as Partial<Course>;
  return (
    typeof course.id === 'string' &&
    uuid.test(course.id) &&
    typeof course.name === 'string' &&
    course.name.length >= 2 &&
    course.name.length <= 160 &&
    typeof course.code === 'string' &&
    /^[a-z0-9][a-z0-9_-]{1,39}$/.test(course.code) &&
    typeof course.description === 'string' &&
    course.description.length <= 4000 &&
    typeof course.createdAt === 'string' &&
    Number.isFinite(Date.parse(course.createdAt)) &&
    typeof course.updatedAt === 'string' &&
    Number.isFinite(Date.parse(course.updatedAt)) &&
    Number.isSafeInteger(course.version) &&
    course.version! > 0 &&
    Array.isArray(course.permissions) &&
    course.permissions.every((p) =>
      [
        'course:read',
        'course:preview',
        'course:update',
        'announcement:manage',
        'assignment:manage',
        'course:structure',
        'submission:review',
        'submission:feedback',
        'submission:grade',
        'quiz:manage',
        'quiz:grade',
      ].includes(p),
    )
  );
}
export async function readCourses(
  after: string | null,
  signal?: AbortSignal,
  periodId: string | null = null,
): Promise<CoursePage> {
  const params = new URLSearchParams();
  if (after) params.set('after', after);
  if (periodId) params.set('periodId', periodId);
  const data = (await request(
    params.size ? '?' + params : '',
    undefined,
    signal,
  )) as Partial<CoursePage> | null;
  if (
    !data ||
    !Array.isArray(data.courses) ||
    data.courses.length > 20 ||
    !data.courses.every(isCourse) ||
    (data.nextCursor !== null &&
      (typeof data.nextCursor !== 'string' || !uuid.test(data.nextCursor)))
  )
    throw new UiError('error.unexpected');
  return data as CoursePage;
}
export async function readCourseOverview(
  query: { after: string | null; q: string; sort: 'name' | 'code'; favorites: string[] | null },
  signal?: AbortSignal,
): Promise<CourseOverview> {
  const params = new URLSearchParams({ q: query.q, sort: query.sort });
  if (query.after) params.set('after', query.after);
  if (query.favorites !== null) params.set('favorites', query.favorites.join(','));
  const data = (await request('/overview?' + params, undefined, signal)) as CourseOverview | null;
  if (
    !data ||
    !Array.isArray(data.courses) ||
    data.courses.length > 20 ||
    !data.courses.every(isCourse) ||
    !(
      data.nextCursor === null ||
      (typeof data.nextCursor === 'string' && uuid.test(data.nextCursor))
    ) ||
    !Number.isSafeInteger(data.total) ||
    data.total < 0 ||
    !Array.isArray(data.upcoming) ||
    data.upcoming.length > 5 ||
    !data.upcoming.every(
      (a) =>
        a &&
        typeof a.id === 'string' &&
        uuid.test(a.id) &&
        typeof a.courseId === 'string' &&
        uuid.test(a.courseId) &&
        typeof a.title === 'string' &&
        typeof a.courseName === 'string' &&
        isAssignmentDate(a.dueDate) &&
        ((a.at === null && a.timeZone === null && a.kind === null) ||
          (validInstant(a.at) && validZone(a.timeZone) && ['due', 'cutoff'].includes(a.kind!))),
    )
  )
    throw new UiError('error.unexpected');
  return data;
}
export async function readCourse(
  id: string,
  preview: boolean,
  signal?: AbortSignal,
): Promise<Course> {
  if (!uuid.test(id)) throw new UiError('course.notFound');
  const data = await request(
    '/' + encodeURIComponent(id) + (preview ? '/student-preview' : ''),
    undefined,
    signal,
  );
  if (
    !data ||
    typeof data !== 'object' ||
    !('course' in data) ||
    !isCourse(data.course) ||
    (preview && (!('view' in data) || data.view !== 'student-preview'))
  )
    throw new UiError('error.unexpected');
  return data.course;
}
export async function createCourse(input: Record<string, string | null>): Promise<Course> {
  const data = await request('', input);
  if (!data || typeof data !== 'object' || !('course' in data) || !isCourse(data.course))
    throw new UiError('error.unconfirmed');
  return data.course;
}

export async function updateCourse(
  row: Course,
  draft: { name: string; description: string },
): Promise<Course> {
  const r = (await request(
    '/' + encodeURIComponent(row.id),
    { ...draft, version: row.version },
    undefined,
    'PATCH',
  )) as { course: unknown } | null;
  if (!r || !isCourse(r.course)) throw new UiError('error.unconfirmed');
  return r.course;
}
