import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export interface Teacher {
  id: string;
  unitId: string;
  name: string;
  email: string | null;
  category: string;
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface TeacherDraft {
  name: string;
  email: string | null;
  category: string;
}
export interface TeacherPage {
  teachers: Teacher[];
  nextCursor: string | null;
}
export class TeacherAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}
const validDate = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
function valid(v: unknown): v is Teacher {
  if (!v || typeof v !== 'object') return false;
  const r = v as Partial<Teacher>;
  return (
    [r.id, r.unitId, r.name, r.category].every((s) => typeof s === 'string') &&
    (r.email === null || typeof r.email === 'string') &&
    typeof r.active === 'boolean' &&
    Number.isSafeInteger(r.version) &&
    r.version! > 0 &&
    validDate(r.createdAt) &&
    validDate(r.updatedAt)
  );
}
async function request(
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/teachers' + path, {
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
  reportSessionResponse(response.status, signal);
  if (response.status === 401 || response.status === 403) throw new TeacherAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'TEACHER_CONFLICT'
        ? 'teacher.conflict'
        : response.status === 404
          ? 'teacher.unavailable'
          : response.status === 400
            ? 'error.invalidInput'
            : 'error.unconfirmed',
    );
  }
  return data;
}
export async function readTeachers(
  unitId: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<TeacherPage> {
  const data = (await request(
    '?unitId=' + encodeURIComponent(unitId) + (after ? '&after=' + encodeURIComponent(after) : ''),
    'GET',
    undefined,
    signal,
  )) as Partial<TeacherPage> | null;
  if (
    !data ||
    !Array.isArray(data.teachers) ||
    data.teachers.length > 20 ||
    !data.teachers.every(valid) ||
    !(data.nextCursor === null || typeof data.nextCursor === 'string')
  )
    throw new UiError('error.unexpected');
  return data as TeacherPage;
}
function teacher(data: unknown): Teacher {
  if (!data || typeof data !== 'object' || !('teacher' in data) || !valid(data.teacher))
    throw new UiError('error.unconfirmed');
  return data.teacher;
}
export async function createTeacher(unitId: string, draft: TeacherDraft) {
  return teacher(await request('', 'POST', { unitId, ...draft }));
}
export async function updateTeacher(row: Teacher, draft: TeacherDraft, active: boolean) {
  return teacher(
    await request('/' + encodeURIComponent(row.id), 'PATCH', {
      ...draft,
      active,
      version: row.version,
    }),
  );
}
