import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface SubjectDraft {
  name: string;
  code: string;
  description: string;
}
export interface SubjectPage {
  subjects: Subject[];
  nextCursor: string | null;
}
export class SubjectAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}
function valid(value: unknown): value is Subject {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<Subject>;
  return (
    [r.id, r.name, r.code, r.description].every((v) => typeof v === 'string') &&
    typeof r.active === 'boolean' &&
    Number.isSafeInteger(r.version) &&
    r.version! > 0 &&
    [r.createdAt, r.updatedAt].every((v) => typeof v === 'string' && Number.isFinite(Date.parse(v)))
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
    response = await fetch('/api/v1/subjects' + path, {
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
  if (response.status === 401 || response.status === 403) throw new SubjectAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'SUBJECT_DUPLICATE_CODE'
        ? 'subject.duplicate'
        : code === 'SUBJECT_CONFLICT'
          ? 'subject.conflict'
          : response.status === 404
            ? 'subject.unavailable'
            : response.status === 400
              ? 'error.invalidInput'
              : 'error.unconfirmed',
    );
  }
  return data;
}
export async function readSubjects(
  after: string | null,
  signal?: AbortSignal,
): Promise<SubjectPage> {
  const data = (await request(
    after ? '?after=' + encodeURIComponent(after) : '',
    'GET',
    undefined,
    signal,
  )) as Partial<SubjectPage> | null;
  if (
    !data ||
    !Array.isArray(data.subjects) ||
    data.subjects.length > 20 ||
    !data.subjects.every(valid) ||
    !(data.nextCursor === null || typeof data.nextCursor === 'string')
  )
    throw new UiError('error.unexpected');
  return data as SubjectPage;
}
function subject(data: unknown) {
  if (!data || typeof data !== 'object' || !('subject' in data) || !valid(data.subject))
    throw new UiError('error.unconfirmed');
  return data.subject;
}
export async function createSubject(draft: SubjectDraft) {
  return subject(await request('', 'POST', draft));
}
export async function updateSubject(row: Subject, draft: SubjectDraft, active: boolean) {
  return subject(
    await request('/' + encodeURIComponent(row.id), 'PATCH', {
      ...draft,
      active,
      version: row.version,
    }),
  );
}
export type SubjectBatchIssue = 'exists' | 'duplicate';
export interface SubjectBatchResult {
  index: number;
  code: string;
  name: string;
  issue: SubjectBatchIssue | null;
  subject: Subject | null;
}
export async function importSubjects(
  rows: { code: string; name: string; description: string }[],
  dryRun: boolean,
) {
  const r = (await request('/batch', 'POST', { rows, dryRun })) as {
    ready?: unknown;
    results?: unknown;
  } | null;
  if (
    !r ||
    !Number.isSafeInteger(r.ready) ||
    !Array.isArray(r.results) ||
    !r.results.every(
      (x: SubjectBatchResult) =>
        x &&
        Number.isSafeInteger(x.index) &&
        typeof x.code === 'string' &&
        typeof x.name === 'string' &&
        (x.issue === null || ['exists', 'duplicate'].includes(x.issue)) &&
        (x.subject === null || valid(x.subject)),
    )
  )
    throw new UiError('error.unexpected');
  return { ready: r.ready as number, results: r.results as SubjectBatchResult[] };
}
