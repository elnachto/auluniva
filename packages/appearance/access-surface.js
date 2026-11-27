export const defaultAccessSurface = Object.freeze({
  material: 'solid',
  shape: 'inherit',
  padding: 'inherit',
  gap: 'inherit',
});
// A white substrate guarantees this floor even if future content behind it is black.
export const glassSurfaceOpacity = 0.94;
export const glassContrastFloor =
  '#' +
  Math.floor(255 * glassSurfaceOpacity)
    .toString(16)
    .repeat(3);
export function validAccessSurface(value) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === 4 &&
    ['material', 'shape', 'padding', 'gap'].every((key) => Object.hasOwn(value, key)) &&
    ['solid', 'glass'].includes(value.material) &&
    ['inherit', 'square', 'rounded'].includes(value.shape) &&
    ['inherit', 'compact', 'generous'].includes(value.padding) &&
    ['inherit', 'compact', 'generous'].includes(value.gap)
  );
}
export function accessSurfaceOf(value) {
  const surface = value ?? defaultAccessSurface;
  return {
    material: surface.material,
    shape: surface.shape,
    padding: surface.padding,
    gap: surface.gap,
  };
}
