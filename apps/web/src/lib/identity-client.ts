import { UiError } from './ui-error';
import { createSessionStore } from './session-store.ts';

export interface SetupStatus {
  institutionConfigured: boolean;
  administratorConfigured: boolean;
  setupEnabled: boolean;
}
export interface AccountSession {
  user: { id: string; name: string; email: string };
  institution: { id: string; name: string; code: string };
  role: 'administrator' | 'staff' | 'student';
  expiresAt: string;
  permissions: string[];
  responsibilities: {
    id: string;
    unit: { id: string; name: string };
    title: string;
    capabilities: string[];
    includeDescendants: boolean;
  }[];
}

async function request(
  path: string,
  body?: Record<string, string>,
  token?: string,
  signal?: AbortSignal,
): Promise<Response> {
  try {
    return await fetch(`/api/v1/identity/${path}`, {
      method: body ? 'POST' : 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
      headers: body
        ? {
            'Content-Type': 'application/json',
            'X-Auluniva-Client': 'web',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          }
        : {},
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new UiError('error.unconfirmed');
  }
}

async function requireSuccess(response: Response) {
  if (response.ok) return;
  throw new UiError(
    response.status === 401
      ? 'error.credentials'
      : response.status === 429
        ? 'error.rateLimit'
        : response.status === 403
          ? 'error.forbidden'
          : response.status === 400
            ? 'error.invalidInput'
            : response.status === 409
              ? 'error.conflict'
              : 'error.operation',
  );
}

export async function readSetupStatus(signal?: AbortSignal): Promise<SetupStatus> {
  const response = await request('setup', undefined, undefined, signal);
  await requireSuccess(response);
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== 'object' ||
    !('institutionConfigured' in data) ||
    !('administratorConfigured' in data) ||
    !('setupEnabled' in data) ||
    typeof data.institutionConfigured !== 'boolean' ||
    typeof data.administratorConfigured !== 'boolean' ||
    typeof data.setupEnabled !== 'boolean'
  ) {
    throw new UiError('error.unexpected');
  }
  return data as SetupStatus;
}

export async function createAdministrator(
  name: string,
  email: string,
  password: string,
  token: string,
) {
  const response = await request('administrator', { name, email, password }, token);
  await requireSuccess(response);
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== 'object' ||
    !('administratorCreated' in data) ||
    data.administratorCreated !== true
  )
    throw new UiError('error.unconfirmed');
}

export async function signIn(email: string, password: string) {
  await requireSuccess(await request('login', { email, password }));
  accountSessionStore.reset();
}

async function fetchAccountSession(signal?: AbortSignal): Promise<AccountSession | null> {
  const response = await request('session', undefined, undefined, signal);
  if (response.status === 401) return null;
  await requireSuccess(response);
  const data = (await response.json()) as Partial<AccountSession> | null;
  if (
    !data ||
    !['administrator', 'staff', 'student'].includes(data.role ?? '') ||
    !data.user ||
    !data.institution ||
    [
      data.user.id,
      data.user.name,
      data.user.email,
      data.institution.id,
      data.institution.name,
      data.institution.code,
    ].some((field) => typeof field !== 'string') ||
    typeof data.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(data.expiresAt)) ||
    !Array.isArray(data.permissions) ||
    !data.permissions.every((p) => typeof p === 'string') ||
    !Array.isArray(data.responsibilities) ||
    !data.responsibilities.every(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        r.unit &&
        typeof r.unit.id === 'string' &&
        typeof r.unit.name === 'string' &&
        typeof r.title === 'string' &&
        typeof r.includeDescendants === 'boolean' &&
        Array.isArray(r.capabilities) &&
        r.capabilities.every((p) => typeof p === 'string'),
    )
  )
    throw new UiError('error.unexpected');
  return data as AccountSession;
}

export const accountSessionStore = createSessionStore(fetchAccountSession);

export async function readAccountSession(signal?: AbortSignal): Promise<AccountSession | null> {
  signal?.throwIfAborted();
  const session = await accountSessionStore.read();
  signal?.throwIfAborted();
  return session;
}

export async function signOut() {
  await requireSuccess(await request('logout', {}));
  accountSessionStore.clear();
}

export const can = (session: AccountSession | null, permission: string) =>
  !!session?.permissions.includes(permission);
export function canAt(session: AccountSession | null, path: string[], permission: string) {
  return (
    can(session, permission) &&
    (session!.role === 'administrator' ||
      session!.responsibilities.some(
        (r) =>
          r.capabilities.includes(permission) &&
          (r.unit.id === path.at(-1) || (r.includeDescendants && path.includes(r.unit.id))),
      ))
  );
}
