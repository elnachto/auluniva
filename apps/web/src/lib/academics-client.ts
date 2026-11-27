import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export type AcademicKind = 'periods' | 'groups';
export type ReferenceKind = 'subjects' | 'periods' | 'courses';
export interface AcademicReference {
  id: string;
  name: string;
  code: string;
}
interface AcademicBase extends AcademicReference {
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface AcademicPeriod extends AcademicBase {
  startsOn: string | null;
  endsOn: string | null;
}
export interface TeachingGroup extends AcademicBase {
  subject: AcademicReference;
  period: AcademicReference | null;
  course: AcademicReference | null;
}
export type AcademicRow = AcademicPeriod | TeachingGroup;
export interface AcademicPage {
  rows: AcademicRow[];
  nextCursor: string | null;
}
export interface ReferencePage {
  options: AcademicReference[];
  nextCursor: string | null;
}
export interface PeriodDraft {
  name: string;
  code: string;
  startsOn: string | null;
  endsOn: string | null;
}
export interface GroupDraft {
  name: string;
  code: string;
  subjectId: string;
  periodId: string | null;
  courseId: string | null;
}
export class AcademicAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}
const uuid = (v: unknown) =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function reference(v: unknown): v is AcademicReference {
  if (!v || typeof v !== 'object') return false;
  const r = v as Partial<AcademicReference>;
  return uuid(r.id) && typeof r.name === 'string' && typeof r.code === 'string';
}
function valid(v: unknown, kind: AcademicKind): v is AcademicRow {
  if (!reference(v)) return false;
  const r = v as Partial<AcademicPeriod & TeachingGroup>;
  if (
    typeof r.active !== 'boolean' ||
    !Number.isSafeInteger(r.version) ||
    r.version! < 1 ||
    ![r.createdAt, r.updatedAt].every(
      (d) => typeof d === 'string' && Number.isFinite(Date.parse(d)),
    )
  )
    return false;
  return kind === 'periods'
    ? [r.startsOn, r.endsOn].every(
        (d) => d === null || (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)),
      )
    : reference(r.subject) &&
        (r.period === null || reference(r.period)) &&
        (r.course === null || reference(r.course));
}
async function request(
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/academics/' + path, {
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
  if ([401, 403].includes(response.status)) throw new AcademicAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'ACADEMIC_CONFLICT'
        ? 'academic.conflict'
        : code === 'ACADEMIC_DUPLICATE_CODE'
          ? 'academic.duplicate'
          : code === 'ACADEMIC_INACTIVE_REFERENCE'
            ? 'academic.inactiveReference'
            : code === 'ACADEMIC_LINK_FIXED'
              ? 'academic.linkFixed'
              : response.status === 404
                ? 'academic.unavailable'
                : response.status === 400
                  ? 'error.invalidInput'
                  : 'error.unconfirmed',
    );
  }
  return data;
}
const cursor = (v: unknown) => v === null || uuid(v);
export async function readAcademicPage(
  kind: AcademicKind,
  after: string | null,
  signal?: AbortSignal,
): Promise<AcademicPage> {
  const data = (await request(
    kind + (after ? '?after=' + encodeURIComponent(after) : ''),
    'GET',
    undefined,
    signal,
  )) as Record<string, unknown> | null;
  const rows = data?.[kind];
  if (
    !data ||
    !Array.isArray(rows) ||
    rows.length > 20 ||
    !rows.every((r) => valid(r, kind)) ||
    !cursor(data.nextCursor)
  )
    throw new UiError('error.unexpected');
  return { rows, nextCursor: data.nextCursor as string | null };
}
export async function readAcademicReferences(
  kind: ReferenceKind,
  q: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<ReferencePage> {
  const params = new URLSearchParams({ kind, q });
  if (after) params.set('after', after);
  const data = (await request(
    'references?' + params,
    'GET',
    undefined,
    signal,
  )) as Partial<ReferencePage> | null;
  if (
    !data ||
    !Array.isArray(data.options) ||
    data.options.length > 20 ||
    !data.options.every(reference) ||
    !cursor(data.nextCursor)
  )
    throw new UiError('error.unexpected');
  return data as ReferencePage;
}
export async function saveAcademic(
  kind: AcademicKind,
  row: AcademicRow | null,
  draft: PeriodDraft | GroupDraft,
  active: boolean,
): Promise<AcademicRow> {
  let body: object = draft;
  if (row) {
    body =
      kind === 'periods'
        ? { ...draft, active, version: row.version }
        : {
            name: draft.name,
            code: draft.code,
            courseId: (draft as GroupDraft).courseId,
            active,
            version: row.version,
          };
  }
  const data = (await request(
    kind + (row ? '/' + encodeURIComponent(row.id) : ''),
    row ? 'PATCH' : 'POST',
    body,
  )) as Record<string, unknown> | null;
  const result = data?.[kind === 'periods' ? 'period' : 'group'];
  if (!valid(result, kind)) throw new UiError('error.unconfirmed');
  return result;
}
