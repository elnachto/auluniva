import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
import { rosterResponse } from './teaching-client';
export interface StudentAccount {
  id: string;
  userId: string;
  name: string;
  email: string;
  active: boolean;
  activated: boolean;
  version: number;
  invitationExpiresAt: string | null;
}
export interface Enrollment {
  id: string;
  accountId: string;
  courseId: string;
  name: string;
  email: string;
  active: boolean;
  effective: boolean;
  version: number;
}
export interface StudentPage {
  accounts: StudentAccount[];
  nextCursor: string | null;
}
export interface EnrollmentPage {
  enrollments: Enrollment[];
  nextCursor: string | null;
}
export interface StudentInvitation {
  account: StudentAccount;
  invitation: { token: string; expiresAt: string };
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const date = (v: unknown): v is string => typeof v === 'string' && Number.isFinite(Date.parse(v));
function account(v: unknown): v is StudentAccount {
  if (!v || typeof v !== 'object') return false;
  const a = v as StudentAccount;
  return (
    uuid(a.id) &&
    uuid(a.userId) &&
    typeof a.name === 'string' &&
    typeof a.email === 'string' &&
    typeof a.active === 'boolean' &&
    typeof a.activated === 'boolean' &&
    Number.isSafeInteger(a.version) &&
    a.version > 0 &&
    (a.invitationExpiresAt === null || date(a.invitationExpiresAt))
  );
}
function enrollment(v: unknown): v is Enrollment {
  if (!v || typeof v !== 'object') return false;
  const e = v as Enrollment;
  return (
    uuid(e.id) &&
    uuid(e.accountId) &&
    uuid(e.courseId) &&
    typeof e.name === 'string' &&
    typeof e.email === 'string' &&
    typeof e.active === 'boolean' &&
    typeof e.effective === 'boolean' &&
    Number.isSafeInteger(e.version) &&
    e.version > 0
  );
}
async function request(
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch('/api/v1/students/' + path, {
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
      code === 'STUDENT_DUPLICATE'
        ? 'student.duplicate'
        : code === 'STUDENT_CONFLICT'
          ? 'student.conflict'
          : code === 'INVITATION_UNAVAILABLE'
            ? 'activation.unavailable'
            : [401, 403].includes(r.status)
              ? 'error.access'
              : r.status === 404
                ? 'student.unavailable'
                : r.status === 400
                  ? 'error.invalidInput'
                  : r.status === 429
                    ? 'error.rateLimit'
                    : 'error.unconfirmed',
    );
  }
  return data;
}
export async function studentAccounts(
  q: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<StudentPage> {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (after) p.set('after', after);
  const r = (await request(
    'accounts' + (p.size ? '?' + p : ''),
    'GET',
    undefined,
    signal,
  )) as StudentPage | null;
  if (
    !r ||
    !Array.isArray(r.accounts) ||
    r.accounts.length > 20 ||
    !r.accounts.every(account) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r;
}
function invitation(v: unknown): StudentInvitation {
  const r = v as StudentInvitation | null;
  if (
    !r ||
    !account(r.account) ||
    !r.invitation ||
    !/^[A-Za-z0-9_-]{43}$/.test(r.invitation.token) ||
    !date(r.invitation.expiresAt)
  )
    throw new UiError('error.unconfirmed');
  return r;
}
export async function inviteStudent(name: string, email: string) {
  return invitation(await request('accounts', 'POST', { name, email }));
}
export async function reissueStudent(a: StudentAccount) {
  return invitation(
    await request('accounts/' + encodeURIComponent(a.id) + '/invitation', 'POST', {
      version: a.version,
    }),
  );
}
export async function saveStudentState(a: StudentAccount, active: boolean) {
  const r = (await request('accounts/' + encodeURIComponent(a.id), 'PATCH', {
    active,
    version: a.version,
  })) as { account: unknown } | null;
  if (!r || !account(r.account)) throw new UiError('error.unconfirmed');
  return r.account;
}
export async function activateStudent(token: string, password: string) {
  const r = (await request('activate', 'POST', { token, password })) as {
    activated: unknown;
  } | null;
  if (r?.activated !== true) throw new UiError('error.unconfirmed');
}
export async function courseEnrollments(
  courseId: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<EnrollmentPage> {
  const p = new URLSearchParams({ courseId });
  if (after) p.set('after', after);
  const r = (await request('enrollments?' + p, 'GET', undefined, signal)) as EnrollmentPage | null;
  if (
    !r ||
    !Array.isArray(r.enrollments) ||
    r.enrollments.length > 20 ||
    !r.enrollments.every(enrollment) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r;
}
export async function saveEnrollment(
  courseId: string,
  accountId: string,
  row: Enrollment | null,
  active: boolean,
) {
  const r = (await request(
    row ? 'enrollments/' + encodeURIComponent(row.id) : 'enrollments',
    row ? 'PATCH' : 'POST',
    row ? { active, version: row.version } : { courseId, accountId },
  )) as { enrollment: unknown } | null;
  if (!r || !enrollment(r.enrollment)) throw new UiError('error.unconfirmed');
  return r.enrollment;
}
export async function inviteStudentsBatch(
  rows: { name: string; email: string }[],
  dryRun: boolean,
) {
  return rosterResponse(await request('accounts/batch', 'POST', { rows, dryRun }), account);
}
export type EnrollmentOutcome = 'enrolled' | 'reactivated' | 'already' | 'notFound' | 'inactive';
export interface BulkEnrollmentResult {
  key: string;
  outcome: EnrollmentOutcome;
  account: StudentAccount | null;
}
export async function enrollMany(
  courseId: string,
  targets: { accountIds: string[]; emails: string[] },
  dryRun: boolean,
) {
  const r = (await request('enrollments/batch', 'POST', { courseId, ...targets, dryRun })) as {
    dryRun?: unknown;
    results?: unknown;
  } | null;
  if (
    !r ||
    typeof r.dryRun !== 'boolean' ||
    !Array.isArray(r.results) ||
    !r.results.every(
      (x: BulkEnrollmentResult) =>
        x &&
        typeof x.key === 'string' &&
        ['enrolled', 'reactivated', 'already', 'notFound', 'inactive'].includes(x.outcome) &&
        (x.account === null || account(x.account)),
    )
  )
    throw new UiError('error.unexpected');
  return r.results as BulkEnrollmentResult[];
}
