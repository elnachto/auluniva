import { BadRequestException } from '@nestjs/common';
import {
  contrastOnWhite,
  validSettings,
  settingsOf,
  defaults,
  type AppearanceSettings,
} from '@auluniva/appearance';
import {
  validAccessPage,
  accessPageOf,
  type AccessPage,
} from '@auluniva/appearance/studio-document';
export type AppearanceInput = Pick<AppearanceSettings, 'brandColor' | 'headingFont' | 'corners'> &
  Partial<Pick<AppearanceSettings, 'canvas' | 'spacing'>> & { version: number };
export function parseAppearance(body: unknown): AppearanceInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException();
  const input = body as Record<string, unknown>;
  if (
    !['brandColor', 'headingFont', 'corners', 'version'].every((key) =>
      Object.hasOwn(input, key),
    ) ||
    Object.keys(input).some(
      (key) =>
        !['brandColor', 'headingFont', 'corners', 'canvas', 'spacing', 'version'].includes(key),
    ) ||
    !Number.isSafeInteger(input.version) ||
    (input.version as number) < 0 ||
    (input.version as number) >= 2147483646
  )
    throw new BadRequestException();
  if (
    typeof input.brandColor === 'string' &&
    /^#[0-9a-f]{6}$/i.test(input.brandColor) &&
    contrastOnWhite(input.brandColor) < 4.5
  )
    throw new BadRequestException({
      errorCode: 'LOW_CONTRAST',
      message: 'El color no tiene contraste suficiente.',
    });
  const candidate = { ...defaults, ...input };
  if (!validSettings(candidate)) throw new BadRequestException();
  const settings = settingsOf(candidate);
  // Clientes anteriores pueden omitir los nuevos campos, sin restablecerlos.
  return {
    brandColor: settings.brandColor,
    headingFont: settings.headingFont,
    corners: settings.corners,
    ...(Object.hasOwn(input, 'canvas') ? { canvas: settings.canvas } : {}),
    ...(Object.hasOwn(input, 'spacing') ? { spacing: settings.spacing } : {}),
    version: input.version as number,
  };
}
export function requireEmptyQuery(query: Record<string, unknown>) {
  if (Object.keys(query).length) throw new BadRequestException();
}

export function parseStudioVersion(body: unknown): { version: number; draftVersion: number } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException();
  const value = body as Record<string, unknown>;
  if (
    Object.keys(value).length !== 2 ||
    !['version', 'draftVersion'].every(
      (key) =>
        Number.isSafeInteger(value[key]) &&
        (value[key] as number) >= 0 &&
        (value[key] as number) < 2147483646,
    )
  )
    throw new BadRequestException();
  return value as { version: number; draftVersion: number };
}
export function parseStudioDraft(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException();
  const { draftVersion, accessPage, ...rest } = body as Record<string, unknown>;
  const versions = parseStudioVersion({ version: rest.version, draftVersion });
  if (!Object.hasOwn(rest, 'canvas') || !Object.hasOwn(rest, 'spacing'))
    throw new BadRequestException();
  if (
    Object.hasOwn(body, 'accessPage') &&
    !validAccessPage(accessPage, rest.canvas as AppearanceSettings['canvas'])
  )
    throw new BadRequestException({ errorCode: 'INVALID_ACCESS_PAGE' });
  return {
    ...parseAppearance(rest),
    ...versions,
    ...(Object.hasOwn(body, 'accessPage')
      ? { accessPage: accessPageOf(accessPage as AccessPage) }
      : {}),
  };
}
export function parseRevisionQuery(query: Record<string, unknown>): number | undefined {
  if (!Object.keys(query).length) return undefined;
  if (
    Object.keys(query).length !== 1 ||
    typeof query.before !== 'string' ||
    !/^[1-9]\d{0,9}$/.test(query.before) ||
    Number(query.before) > 2147483646
  )
    throw new BadRequestException();
  return Number(query.before);
}
