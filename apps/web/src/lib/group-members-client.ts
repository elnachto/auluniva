import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export type CourseAccess =
  | 'available'
  | 'no-course'
  | 'not-enrolled'
  | 'account-inactive'
  | 'activation-pending'
  | 'enrollment-inactive';
export interface GroupMember {
  id: string;
  accountId: string;
  name: string;
  email: string;
  active: boolean;
  version: number;
  accountActive: boolean;
  enrollment: { id: string; active: boolean; version: number } | null;
  courseAccess: CourseAccess;
}
export interface GroupMembersPage {
  group: {
    id: string;
    name: string;
    code: string;
    active: boolean;
    version: number;
    course: { id: string; name: string } | null;
  };
  members: GroupMember[];
  nextCursor: string | null;
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function valid(v: unknown): v is GroupMember {
  if (!v || typeof v !== 'object') return false;
  const m = v as GroupMember;
  const e = m.enrollment;
  return (
    uuid(m.id) &&
    uuid(m.accountId) &&
    typeof m.name === 'string' &&
    typeof m.email === 'string' &&
    typeof m.active === 'boolean' &&
    Number.isSafeInteger(m.version) &&
    m.version > 0 &&
    typeof m.accountActive === 'boolean' &&
    (e === null ||
      (!!e &&
        uuid(e.id) &&
        typeof e.active === 'boolean' &&
        Number.isSafeInteger(e.version) &&
        e.version > 0)) &&
    [
      'available',
      'no-course',
      'not-enrolled',
      'account-inactive',
      'activation-pending',
      'enrollment-inactive',
    ].includes(m.courseAccess)
  );
}
async function request(
  groupId: string,
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch('/api/v1/academics/groups/' + encodeURIComponent(groupId) + '/members' + path, {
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
      code === 'GROUP_ENROLLMENT_CONFLICT'
        ? 'groupEnrollment.conflict'
        : code === 'GROUP_MEMBER_DUPLICATE'
          ? 'groupMembers.duplicate'
          : code === 'GROUP_MEMBER_CONFLICT'
            ? 'groupMembers.conflict'
            : [401, 403].includes(r.status)
              ? 'error.access'
              : r.status === 404
                ? 'academic.unavailable'
                : r.status === 400
                  ? 'error.invalidInput'
                  : 'error.unconfirmed',
    );
  }
  return data;
}
export async function readGroupMembers(
  groupId: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<GroupMembersPage> {
  const p = (await request(
    groupId,
    after ? '?after=' + encodeURIComponent(after) : '',
    'GET',
    undefined,
    signal,
  )) as GroupMembersPage | null;
  const g = p?.group;
  if (
    !p ||
    !g ||
    g.id !== groupId ||
    typeof g.name !== 'string' ||
    typeof g.code !== 'string' ||
    typeof g.active !== 'boolean' ||
    !Number.isSafeInteger(g.version) ||
    g.version < 1 ||
    !(g.course === null || (g.course && uuid(g.course.id) && typeof g.course.name === 'string')) ||
    !Array.isArray(p.members) ||
    p.members.length > 20 ||
    !p.members.every(valid) ||
    !(p.nextCursor === null || uuid(p.nextCursor))
  )
    throw new UiError('error.unexpected');
  return p;
}
export async function saveGroupMember(
  groupId: string,
  accountId: string,
  row: GroupMember | null,
  active: boolean,
) {
  const p = (await request(
    groupId,
    row ? '/' + encodeURIComponent(row.id) : '',
    row ? 'PATCH' : 'POST',
    row ? { active, version: row.version } : { accountId },
  )) as { member: unknown } | null;
  if (!p || !valid(p.member)) throw new UiError('error.unconfirmed');
  return p.member;
}
export interface GroupEnrollmentReview {
  row: GroupMember;
  groupVersion: number;
  course: { id: string; name: string };
}
export async function confirmGroupEnrollment(groupId: string, review: GroupEnrollmentReview) {
  const m = review.row;
  const p = (await request(groupId, '/' + encodeURIComponent(m.id) + '/enrollment', 'POST', {
    courseId: review.course.id,
    groupVersion: review.groupVersion,
    memberVersion: m.version,
    enrollment: m.enrollment ? { id: m.enrollment.id, version: m.enrollment.version } : null,
  })) as { member: unknown } | null;
  if (!p || !valid(p.member) || p.member.id !== m.id || !p.member.enrollment?.active)
    throw new UiError('error.unconfirmed');
  return p.member;
}
