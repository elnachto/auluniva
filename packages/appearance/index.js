// Contrato compartido: ningún CSS, URL o fuente arbitraria entra al tema.
import { contrastOnWhite } from './contrast.js';
import { validAccessPage } from './access-page.js';
export { contrastOnWhite } from './contrast.js';
export const defaults = Object.freeze({
  brandColor: '#ce3225',
  headingFont: 'expressive',
  corners: 'rounded',
  canvas: 'mist',
  spacing: 'comfortable',
});
export const initialAppearance = Object.freeze({
  ...defaults,
  schemaVersion: 2,
  version: 0,
  updatedAt: null,
});
export function validSettings(value) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    contrastOnWhite(value.brandColor) >= 4.5 &&
    ['expressive', 'humanist'].includes(value.headingFont) &&
    ['rounded', 'soft'].includes(value.corners) &&
    ['white', 'warm', 'mist'].includes(value.canvas) &&
    ['comfortable', 'compact'].includes(value.spacing)
  );
}
export function validAppearance(value) {
  return (
    validSettings(value) &&
    (value.accessPage === undefined || validAccessPage(value.accessPage, value.canvas)) &&
    value.schemaVersion === 2 &&
    Number.isSafeInteger(value.version) &&
    value.version >= 0 &&
    value.version < 2147483647 &&
    (value.version === 0
      ? value.updatedAt === null
      : typeof value.updatedAt === 'string' && Number.isFinite(Date.parse(value.updatedAt)))
  );
}
export function settingsOf(value) {
  return {
    brandColor: value.brandColor.toLowerCase(),
    headingFont: value.headingFont,
    corners: value.corners,
    canvas: value.canvas,
    spacing: value.spacing,
  };
}
export function themeTokens(value) {
  // Se proyectan solo los campos validados; no se propagan propiedades recibidas.
  const settings = validSettings(value) ? settingsOf(value) : defaults;
  const rgb = [1, 3, 5].map((offset) =>
    parseInt(settings.brandColor.slice(offset, offset + 2), 16),
  );
  const mix = (amount) =>
    '#' +
    rgb
      .map((v) =>
        Math.round(v * (1 - amount) + 255 * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const dark =
    '#' +
    rgb
      .map((v) =>
        Math.floor(v * 0.78)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  return {
    '--color-brand': settings.brandColor,
    '--color-brand-hover': dark,
    '--color-accent': settings.brandColor,
    '--color-deep': dark,
    '--color-tint': mix(0.94),
    '--font-heading':
      settings.headingFont === 'expressive'
        ? '"Bricolage Grotesque Variable", "Hanken Grotesk Variable", sans-serif'
        : '"Hanken Grotesk Variable", "Segoe UI", sans-serif',
    '--radius-panel': settings.corners === 'rounded' ? '1.75rem' : '1rem',
    '--radius-control': settings.corners === 'rounded' ? '0.875rem' : '0.5rem',
    '--workspace-canvas': { white: '#ffffff', warm: '#f8f5ef', mist: '#f3f3f3' }[settings.canvas],
    '--workspace-panel-padding':
      settings.spacing === 'comfortable' ? 'clamp(1.25rem, 3vw, 2rem)' : 'clamp(1rem, 2vw, 1.5rem)',
    '--workspace-layout-gap': settings.spacing === 'comfortable' ? '1.5rem' : '1rem',
    '--workspace-row-padding': settings.spacing === 'comfortable' ? '1.25rem' : '0.875rem',
    '--workspace-field-gap': settings.spacing === 'comfortable' ? '1.5rem' : '1rem',
  };
}
