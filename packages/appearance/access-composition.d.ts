import type { LocalizedAccessText, AccessElement } from './access-page.js';
export type WelcomePieceId = 'title' | 'description' | 'artwork' | 'note';
export type WelcomePiece =
  | { id: WelcomePieceId; visible: boolean }
  | { id: `text-${string}`; visible: boolean; text: LocalizedAccessText };
export interface AccessComposition {
  layout: 'columns' | 'stacked';
  order: AccessElement[];
  welcome: WelcomePiece[];
  loginDescription: boolean;
  compactMobile: boolean;
}
export const welcomePieces: readonly WelcomePieceId[];
export const defaultAccessComposition: Readonly<AccessComposition>;
export function validAccessComposition(value: unknown): value is AccessComposition;
export function accessCompositionOf(value?: AccessComposition | null): AccessComposition;
