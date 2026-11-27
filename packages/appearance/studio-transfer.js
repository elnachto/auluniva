import { validSettings } from './index.js';
import { studioSettingsOf, validAccessPage } from './studio-document.js';

export const studioDesignByteLimit = 128 * 1024;
const settingKeys = ['brandColor', 'headingFont', 'corners', 'canvas', 'spacing'];
const record = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const bytes = (value) => new TextEncoder().encode(value).byteLength;
const transferable = (settings) =>
  validSettings(settings) &&
  (!Object.hasOwn(settings, 'accessPage') || validAccessPage(settings.accessPage, settings.canvas));

export class StudioDesignError extends Error {
  constructor(code) {
    super(`Invalid Studio design: ${code}`);
    this.name = 'StudioDesignError';
    this.code = code;
  }
}

// Project settings explicitly: account data, IDs and persistence versions never travel.
export function serializeStudioDesign(settings) {
  if (!transferable(settings)) throw new StudioDesignError('format');
  const text =
    JSON.stringify(
      { format: 'auluniva-studio', version: 1, settings: studioSettingsOf(settings) },
      null,
      2,
    ) + '\n';
  if (bytes(text) > studioDesignByteLimit) throw new StudioDesignError('size');
  return text;
}

export function parseStudioDesign(text) {
  if (typeof text !== 'string') throw new StudioDesignError('format');
  if (bytes(text) > studioDesignByteLimit) throw new StudioDesignError('size');
  let value;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new StudioDesignError('format');
  }
  if (
    !record(value) ||
    Object.keys(value).length !== 3 ||
    !['format', 'version', 'settings'].every((key) => Object.hasOwn(value, key)) ||
    value.format !== 'auluniva-studio' ||
    value.version !== 1
  )
    throw new StudioDesignError('format');
  const settings = value.settings;
  if (
    !record(settings) ||
    !settingKeys.every((key) => Object.hasOwn(settings, key)) ||
    Object.keys(settings).some((key) => ![...settingKeys, 'accessPage'].includes(key)) ||
    !transferable(settings)
  )
    throw new StudioDesignError('format');
  return studioSettingsOf(settings);
}
