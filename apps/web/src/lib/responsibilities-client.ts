import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export interface Responsibility {
  id: string;
  user: { id: string; name: string; email: string };
  unitId: string;
  title: string;
  capabilities: string[];
  includeDescendants: boolean;
  active: boolean;
  version: number;
  updatedAt: string;
  activated: boolean;
  invitationExpiresAt: string | null;
}
export interface Assignment {
  unitId: string;
  title: string;
  capabilities: string[];
  includeDescendants: boolean;
}
export interface ResponsibilityPage {
  responsibilities: Responsibility[];
  nextCursor: string | null;
}
export interface InvitationResult {
  responsibility: Responsibility;
  invitation: { token: string; expiresAt: string };
}
export class ResponsibilityAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}
async function request(
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/responsibilities' + path, {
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
  if (response.status === 401 || response.status === 403) throw new ResponsibilityAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'RESPONSIBILITY_CONFLICT'
        ? 'responsibility.conflict'
        : code === 'ACCOUNT_UNAVAILABLE'
          ? 'responsibility.accountUnavailable'
          : code === 'INVITATION_UNAVAILABLE'
            ? 'activation.unavailable'
            : response.status === 429
              ? 'error.rateLimit'
              : response.status === 400
                ? 'error.invalidInput'
                : response.status === 404
                  ? 'error.notFound'
                  : 'error.unconfirmed',
    );
  }
  return data;
}
const validDate = (v: unknown): v is string =>
  typeof v === 'string' && Number.isFinite(Date.parse(v));
function valid(value: unknown): value is Responsibility {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<Responsibility>;
  return (
    typeof r.id === 'string' &&
    typeof r.unitId === 'string' &&
    typeof r.title === 'string' &&
    !!r.user &&
    [r.user.id, r.user.name, r.user.email].every((v) => typeof v === 'string') &&
    Array.isArray(r.capabilities) &&
    r.capabilities.every((p) =>
      [
        'organization:read',
        'organization:update',
        'organization:create',
        'teacher:read',
        'teacher:manage',
      ].includes(p),
    ) &&
    typeof r.includeDescendants === 'boolean' &&
    typeof r.active === 'boolean' &&
    typeof r.activated === 'boolean' &&
    Number.isSafeInteger(r.version) &&
    r.version! > 0 &&
    validDate(r.updatedAt) &&
    (r.invitationExpiresAt === null || validDate(r.invitationExpiresAt))
  );
}
function invitation(value: unknown): InvitationResult {
  const data = value as Partial<InvitationResult> | null;
  if (
    !data ||
    !valid(data.responsibility) ||
    !data.invitation ||
    !/^[A-Za-z0-9_-]{43}$/.test(data.invitation.token) ||
    !validDate(data.invitation.expiresAt)
  )
    throw new UiError('error.unconfirmed');
  return data as InvitationResult;
}
export async function readResponsibilities(
  unitId: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<ResponsibilityPage> {
  const data = (await request(
    '?unitId=' + encodeURIComponent(unitId) + (after ? '&after=' + encodeURIComponent(after) : ''),
    'GET',
    undefined,
    signal,
  )) as Partial<ResponsibilityPage> | null;
  if (
    !data ||
    !Array.isArray(data.responsibilities) ||
    data.responsibilities.length > 20 ||
    !data.responsibilities.every(valid) ||
    !(data.nextCursor === null || typeof data.nextCursor === 'string')
  )
    throw new UiError('error.unexpected');
  return data as ResponsibilityPage;
}
export async function inviteResponsible(input: Assignment & { name: string; email: string }) {
  return invitation(await request('', 'POST', input));
}
export async function reissueInvitation(r: Responsibility) {
  return invitation(
    await request('/' + encodeURIComponent(r.id) + '/invitation', 'POST', { version: r.version }),
  );
}
export async function updateResponsibility(
  r: Responsibility,
  input: Assignment & { active: boolean },
): Promise<Responsibility> {
  const data = await request('/' + encodeURIComponent(r.id), 'PATCH', {
    ...input,
    version: r.version,
  });
  if (
    !data ||
    typeof data !== 'object' ||
    !('responsibility' in data) ||
    !valid(data.responsibility)
  )
    throw new UiError('error.unconfirmed');
  return data.responsibility;
}
export async function activateAccount(token: string, password: string) {
  const data = await request('/activate', 'POST', { token, password });
  if (!data || typeof data !== 'object' || !('activated' in data) || data.activated !== true)
    throw new UiError('error.unconfirmed');
}
