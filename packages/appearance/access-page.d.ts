export type AccessElement = 'welcome' | 'login';
import type { AccessComposition } from './access-composition.js';
import type { AccessSurface } from './access-surface.js';
export * from './access-surface.js';
export * from './access-composition.js';
export interface LocalizedAccessText {
  es: string | null;
  en: string | null;
}
export interface AccessHeading {
  size: 'compact' | 'default' | 'large';
  font: 'inherit' | 'expressive' | 'humanist';
  color: string | null;
  align?: 'start' | 'center' | 'end';
}
export interface AccessBlock {
  title: LocalizedAccessText;
  description: LocalizedAccessText;
  heading: AccessHeading;
}
export interface AccessPage {
  schemaVersion: 1;
  welcome: AccessBlock & { note: LocalizedAccessText };
  login: AccessBlock;
  composition?: AccessComposition;
  surface?: AccessSurface;
}
export const defaultAccessPage: Readonly<AccessPage>;
export const accessElements: readonly AccessElement[];
export function validAccessPage(
  value: unknown,
  canvas?: 'white' | 'warm' | 'mist',
): value is AccessPage;
export function accessPageOf(value?: AccessPage | null): AccessPage;
