import { reportSessionResponse } from './session-navigation';
import {
  initialAppearance,
  validAppearance,
  type Appearance,
  type AppearanceSettings,
} from '@auluniva/appearance';
import { UiError } from './ui-error';
export { initialAppearance };
export class AppearanceAccessError extends UiError {
  constructor() {
    super('error.access');
  }
}
export async function readAppearance(signal?: AbortSignal): Promise<Appearance> {
  return request('manage', undefined, signal);
}
export async function saveAppearance(
  settings: AppearanceSettings,
  version: number,
): Promise<Appearance> {
  return request('', { ...settings, version });
}
async function request(
  path: string,
  body?: AppearanceSettings & { version: number },
  signal?: AbortSignal,
): Promise<Appearance> {
  let response: Response;
  try {
    response = await fetch('/api/v1/appearance' + (path ? '/' + path : ''), {
      method: body ? 'PATCH' : 'GET',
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
  if ([401, 403].includes(response.status)) throw new AppearanceAccessError();
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'VERSION_CONFLICT'
        ? 'appearance.conflict'
        : code === 'LOW_CONTRAST'
          ? 'appearance.lowContrast'
          : response.status === 400
            ? 'error.invalidInput'
            : 'error.unconfirmed',
    );
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('appearance' in data) ||
    !validAppearance(data.appearance)
  )
    throw new UiError('error.unconfirmed');
  return data.appearance;
}
