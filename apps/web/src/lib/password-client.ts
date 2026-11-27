import type { MessageKey } from '../i18n/catalog';
import { reportSessionResponse } from './session-navigation.ts';

export class PasswordError extends Error {
  readonly key: MessageKey;
  constructor(key: MessageKey) {
    super(key);
    this.key = key;
  }
}

export function passwordErrorKey(status: number, code: unknown): MessageKey {
  if (code === 'CURRENT_PASSWORD_INVALID') return 'admin.password.wrongCurrent';
  if (code === 'RESET_UNAVAILABLE') return 'admin.reset.unavailable';
  if (status === 429) return 'error.rateLimit';
  if (status === 400) return 'error.invalidInput';
  if (status === 401 || status === 403) return 'error.access';
  if (status === 404 || status === 409) return 'admin.reset.notAvailable';
  return 'error.unconfirmed';
}

async function post(path: string, body: object, authenticated: boolean): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/' + path, {
      method: 'POST',
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new PasswordError('error.unconfirmed');
  }
  if (authenticated) reportSessionResponse(response.status);
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok)
    throw new PasswordError(
      passwordErrorKey(
        response.status,
        data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null,
      ),
    );
  return data;
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmation: string;
}) {
  const data = (await post('identity/password', input, true)) as { changed?: unknown } | null;
  if (data?.changed !== true) throw new PasswordError('error.unconfirmed');
}

export async function resetPassword(input: {
  token: string;
  password: string;
  confirmation: string;
}) {
  const data = (await post('identity/password-reset', input, false)) as { reset?: unknown } | null;
  if (data?.reset !== true) throw new PasswordError('error.unconfirmed');
}

export async function createAccessReset(kind: 'student' | 'teacher', accountId: string) {
  const area = kind === 'student' ? 'students' : 'teaching';
  const data = (await post(
    `${area}/accounts/${encodeURIComponent(accountId)}/password-reset`,
    {},
    true,
  )) as { reset?: { token?: unknown; expiresAt?: unknown } } | null;
  const reset = data?.reset;
  if (
    typeof reset?.token !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(reset.token) ||
    typeof reset.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(reset.expiresAt))
  )
    throw new PasswordError('error.unconfirmed');
  return { token: reset.token, expiresAt: reset.expiresAt };
}
