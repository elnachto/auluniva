import { validSettings, settingsOf } from './index.js';
import { validAccessPage, accessPageOf } from './access-page.js';
export {
  defaultAccessPage,
  validAccessPage,
  accessPageOf,
  accessElements,
  defaultAccessComposition,
  accessCompositionOf,
  validAccessComposition,
  welcomePieces,
} from './access-page.js';
export {
  defaultAccessSurface,
  accessSurfaceOf,
  validAccessSurface,
  glassSurfaceOpacity,
  glassContrastFloor,
} from './access-surface.js';
export function studioSettingsOf(value) {
  return { ...settingsOf(value), accessPage: accessPageOf(value.accessPage) };
}
export function validStudioSettings(value) {
  return validSettings(value) && validAccessPage(value.accessPage ?? undefined, value.canvas);
}
