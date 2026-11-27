export interface AppearanceSettings {
  brandColor: string;
  headingFont: 'expressive' | 'humanist';
  corners: 'rounded' | 'soft';
  canvas: 'white' | 'warm' | 'mist';
  spacing: 'comfortable' | 'compact';
}
export interface Appearance extends AppearanceSettings {
  schemaVersion: 2;
  version: number;
  updatedAt: string | null;
  accessPage?: import('./access-page.js').AccessPage;
}
export const defaults: Readonly<AppearanceSettings>;
export const initialAppearance: Readonly<Appearance>;
export function contrastOnWhite(color: unknown): number;
export function validSettings(value: unknown): value is AppearanceSettings;
export function validAppearance(value: unknown): value is Appearance;
export function settingsOf(value: AppearanceSettings): AppearanceSettings;
export function themeTokens(value: unknown): Record<string, string>;
