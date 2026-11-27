export interface AccessSurface {
  material: 'solid' | 'glass';
  shape: 'inherit' | 'square' | 'rounded';
  padding: 'inherit' | 'compact' | 'generous';
  gap: 'inherit' | 'compact' | 'generous';
}
export const defaultAccessSurface: Readonly<AccessSurface>;
export const glassSurfaceOpacity: number;
export const glassContrastFloor: string;
export function validAccessSurface(value: unknown): value is AccessSurface;
export function accessSurfaceOf(value?: AccessSurface | null): AccessSurface;
