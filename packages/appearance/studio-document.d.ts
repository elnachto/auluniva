import type { AppearanceSettings } from './index.js';
import type { AccessPage } from './access-page.js';
export * from './access-page.js';
export interface StudioSettings extends AppearanceSettings {
  accessPage: AccessPage;
}
export function studioSettingsOf(
  value: AppearanceSettings & { accessPage?: AccessPage | null },
): StudioSettings;
export function validStudioSettings(value: unknown): value is StudioSettings;
