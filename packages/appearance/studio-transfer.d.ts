import type { AppearanceSettings } from './index.js';
import type { AccessPage, StudioSettings } from './studio-document.js';
export const studioDesignByteLimit: number;
export class StudioDesignError extends Error {
  readonly code: 'size' | 'format';
  constructor(code: 'size' | 'format');
}
export function serializeStudioDesign(
  settings: AppearanceSettings & { accessPage?: AccessPage },
): string;
export function parseStudioDesign(text: string): StudioSettings;
