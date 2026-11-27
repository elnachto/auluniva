import { validAppearance, type Appearance } from '@auluniva/appearance';
import {
  studioSettingsOf,
  validStudioSettings,
  type StudioSettings,
} from '@auluniva/appearance/studio-document';
import { AppearanceAccessError } from './appearance-client';
import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';

export interface StudioDraft {
  settings: StudioSettings | null;
  version: number;
  baseVersion: number;
  updatedAt: string | null;
}
export interface StudioState {
  appearance: Appearance;
  draft: StudioDraft;
}
export interface StudioHistory {
  revisions: Appearance[];
  nextBefore: number | null;
}
function validDraft(value: unknown): value is StudioDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as StudioDraft;
  return (
    (draft.settings === null || validStudioSettings(draft.settings)) &&
    Number.isSafeInteger(draft.version) &&
    draft.version >= 0 &&
    Number.isSafeInteger(draft.baseVersion) &&
    draft.baseVersion >= 0 &&
    (draft.version === 0
      ? draft.updatedAt === null
      : typeof draft.updatedAt === 'string' && Number.isFinite(Date.parse(draft.updatedAt)))
  );
}
async function request(
  path: string,
  method: 'GET' | 'POST' | 'PATCH',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/v1/appearance/' + path, {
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
  if ([401, 403].includes(response.status)) throw new AppearanceAccessError();
  const value: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code =
      value && typeof value === 'object' && 'errorCode' in value ? value.errorCode : null;
    throw new UiError(
      code === 'VERSION_CONFLICT'
        ? 'studio.conflict'
        : code === 'LOW_CONTRAST'
          ? 'appearance.lowContrast'
          : code === 'INVALID_ACCESS_PAGE'
            ? 'studio.invalidPage'
            : response.status === 400
              ? 'error.invalidInput'
              : 'error.unconfirmed',
    );
  }
  return value;
}
function state(value: unknown): StudioState {
  if (
    !value ||
    typeof value !== 'object' ||
    !('appearance' in value) ||
    !('draft' in value) ||
    !validAppearance(value.appearance) ||
    !validDraft(value.draft)
  )
    throw new UiError('error.unconfirmed');
  return { appearance: value.appearance, draft: value.draft };
}
export async function readStudio(signal?: AbortSignal) {
  return state(await request('studio', 'GET', undefined, signal));
}
export async function saveStudioDraft(
  settings: StudioSettings,
  version: number,
  draftVersion: number,
) {
  return state(
    await request('draft', 'PATCH', { ...studioSettingsOf(settings), version, draftVersion }),
  );
}
export async function publishStudioDraft(version: number, draftVersion: number) {
  return state(await request('draft/publish', 'POST', { version, draftVersion }));
}
export async function discardStudioDraft(version: number, draftVersion: number) {
  return state(await request('draft/discard', 'POST', { version, draftVersion }));
}
export async function readStudioHistory(
  before?: number,
  signal?: AbortSignal,
): Promise<StudioHistory> {
  const value = await request(
    'revisions' + (before ? '?before=' + before : ''),
    'GET',
    undefined,
    signal,
  );
  if (
    !value ||
    typeof value !== 'object' ||
    !('revisions' in value) ||
    !Array.isArray(value.revisions) ||
    value.revisions.length > 20 ||
    !value.revisions.every(validAppearance) ||
    !('nextBefore' in value) ||
    !(
      value.nextBefore === null ||
      (Number.isSafeInteger(value.nextBefore) && (value.nextBefore as number) > 0)
    )
  )
    throw new UiError('error.unconfirmed');
  return value as StudioHistory;
}
