import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
import { isTeachingCapability } from './teaching-templates';
export interface TeachingAccount {
  id: string;
  teacherId: string;
  name: string;
  unitName: string;
  userId: string;
  email: string;
  active: boolean;
  teacherActive: boolean;
  version: number;
  activated: boolean;
  invitationExpiresAt: string | null;
}
export interface TeachingGrant {
  id: string;
  accountId: string;
  courseId: string;
  name: string;
  email: string;
  capabilities: string[];
  active: boolean;
  version: number;
  effective: boolean;
  pending?: boolean;
}
export interface TeachingInvitation {
  account: TeachingAccount;
  invitation: { token: string; expiresAt: string };
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const date = (v: unknown): v is string => typeof v === 'string' && Number.isFinite(Date.parse(v));
const version = (v: unknown) => Number.isSafeInteger(v) && (v as number) > 0;
function account(v: unknown): v is TeachingAccount {
  if (!v || typeof v !== 'object') return false;
  const r = v as TeachingAccount;
  return (
    [r.id, r.teacherId, r.userId].every(uuid) &&
    [r.name, r.unitName, r.email].every((x) => typeof x === 'string') &&
    [r.active, r.teacherActive, r.activated].every((x) => typeof x === 'boolean') &&
    version(r.version) &&
    (r.invitationExpiresAt === null || date(r.invitationExpiresAt))
  );
}
function grant(v: unknown): v is TeachingGrant {
  if (!v || typeof v !== 'object') return false;
  const r = v as TeachingGrant;
  return (
    [r.id, r.accountId, r.courseId].every(uuid) &&
    [r.name, r.email].every((x) => typeof x === 'string') &&
    [r.active, r.effective].every((x) => typeof x === 'boolean') &&
    version(r.version) &&
    Array.isArray(r.capabilities) &&
    r.capabilities.includes('course:read') &&
    r.capabilities.every(isTeachingCapability)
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
    r = await fetch('/api/v1/teaching/' + path, {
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
  if (path !== 'activate') reportSessionResponse(r.status, signal);
  const data: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'TEACHING_CONFLICT'
        ? 'teaching.conflict'
        : code === 'TEACHING_DUPLICATE'
          ? 'teaching.duplicate'
          : code === 'INVITATION_UNAVAILABLE'
            ? 'activation.unavailable'
            : [401, 403].includes(r.status)
              ? 'error.access'
              : r.status === 404
                ? 'teaching.unavailable'
                : r.status === 429
                  ? 'error.rateLimit'
                  : r.status === 400
                    ? 'error.invalidInput'
                    : 'error.unconfirmed',
    );
  }
  return data;
}
function invitation(v: unknown) {
  const r = v as TeachingInvitation | null;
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
export async function readTeachingAccount(teacherId: string, signal?: AbortSignal) {
  const r = (await request(
    'accounts?teacherId=' + encodeURIComponent(teacherId),
    'GET',
    undefined,
    signal,
  )) as { account: unknown } | null;
  if (!r || (r.account !== null && !account(r.account))) throw new UiError('error.unexpected');
  return r.account as TeachingAccount | null;
}
export async function teachingAccounts(q: string, after: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({ q });
  if (after) params.set('after', after);
  const r = (await request('accounts?' + params, 'GET', undefined, signal)) as {
    accounts: unknown;
    nextCursor: unknown;
  } | null;
  if (
    !r ||
    !Array.isArray(r.accounts) ||
    r.accounts.length > 20 ||
    !r.accounts.every(account) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return { accounts: r.accounts, nextCursor: r.nextCursor };
}
export async function inviteTeacher(teacherId: string, email: string) {
  return invitation(await request('accounts', 'POST', { teacherId, email }));
}
export async function reissueTeacher(a: TeachingAccount) {
  return invitation(
    await request('accounts/' + encodeURIComponent(a.id) + '/invitation', 'POST', {
      version: a.version,
    }),
  );
}
export async function updateTeachingAccount(a: TeachingAccount, active: boolean) {
  const r = (await request('accounts/' + encodeURIComponent(a.id), 'PATCH', {
    active,
    version: a.version,
  })) as { account: unknown } | null;
  if (!r || !account(r.account)) throw new UiError('error.unconfirmed');
  return r.account;
}
export async function teachingGrants(courseId: string, after: string | null, signal?: AbortSignal) {
  const params = new URLSearchParams({ courseId });
  if (after) params.set('after', after);
  const r = (await request('grants?' + params, 'GET', undefined, signal)) as {
    grants: unknown;
    nextCursor: unknown;
  } | null;
  if (
    !r ||
    !Array.isArray(r.grants) ||
    r.grants.length > 20 ||
    !r.grants.every(grant) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return { grants: r.grants, nextCursor: r.nextCursor };
}
export async function saveTeachingGrant(
  courseId: string,
  accountId: string,
  row: TeachingGrant | null,
  capabilities: string[],
  active: boolean,
) {
  const r = (await request(
    'grants' + (row ? '/' + encodeURIComponent(row.id) : ''),
    row ? 'PATCH' : 'POST',
    row ? { capabilities, active, version: row.version } : { accountId, courseId, capabilities },
  )) as { grant: unknown } | null;
  if (!r || !grant(r.grant)) throw new UiError('error.unconfirmed');
  return r.grant;
}
export async function inviteTeacherDirect(input: { name: string; email: string }) {
  return invitation(await request('directory', 'POST', input));
}
export type RosterIssue = 'name' | 'email' | 'duplicate' | 'taken';
export interface RosterResult<A> {
  index: number;
  name: string;
  email: string;
  issue: RosterIssue | null;
  account?: A;
  invitation?: { token: string; expiresAt: string };
}
export function rosterResponse<A>(v: unknown, isAccount: (a: unknown) => a is A) {
  const r = v as { dryRun?: unknown; ready?: unknown; results?: unknown } | null;
  if (
    !r ||
    typeof r.dryRun !== 'boolean' ||
    !Number.isSafeInteger(r.ready) ||
    !Array.isArray(r.results) ||
    !r.results.every(
      (x: RosterResult<A>) =>
        x &&
        Number.isSafeInteger(x.index) &&
        typeof x.name === 'string' &&
        typeof x.email === 'string' &&
        (x.issue === null || ['name', 'email', 'duplicate', 'taken'].includes(x.issue)) &&
        (x.account === undefined || isAccount(x.account)) &&
        (x.invitation === undefined || /^[A-Za-z0-9_-]{43}$/.test(x.invitation.token)),
    )
  )
    throw new UiError('error.unexpected');
  return r as { dryRun: boolean; ready: number; results: RosterResult<A>[] };
}
export async function inviteTeachersBatch(
  rows: { name: string; email: string }[],
  dryRun: boolean,
) {
  return rosterResponse(await request('directory/batch', 'POST', { rows, dryRun }), account);
}
export async function activateTeacher(token: string, password: string) {
  const r = (await request('activate', 'POST', { token, password })) as {
    activated?: unknown;
  } | null;
  if (r?.activated !== true) throw new UiError('error.unconfirmed');
}
