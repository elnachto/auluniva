import { contrastOnWhite } from './contrast.js';
import {
  defaultAccessComposition,
  accessCompositionOf,
  validAccessComposition,
} from './access-composition.js';
import {
  defaultAccessSurface,
  accessSurfaceOf,
  validAccessSurface,
  glassContrastFloor,
} from './access-surface.js';
export { defaultAccessSurface, accessSurfaceOf, validAccessSurface } from './access-surface.js';
export {
  defaultAccessComposition,
  accessCompositionOf,
  validAccessComposition,
  welcomePieces,
} from './access-composition.js';

const text = () => Object.freeze({ es: null, en: null });
const heading = () =>
  Object.freeze({ size: 'default', font: 'inherit', color: null, align: 'start' });
export const defaultAccessPage = Object.freeze({
  schemaVersion: 1,
  composition: defaultAccessComposition,
  surface: defaultAccessSurface,
  welcome: Object.freeze({ title: text(), description: text(), note: text(), heading: heading() }),
  login: Object.freeze({ title: text(), description: text(), heading: heading() }),
});
export const accessElements = Object.freeze(['welcome', 'login']);
const exact = (value, keys) =>
  !!value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key));
const localized = (value, limit, multiline) =>
  exact(value, ['es', 'en']) &&
  ['es', 'en'].every(
    (locale) =>
      value[locale] === null ||
      (typeof value[locale] === 'string' &&
        value[locale].trim().length > 0 &&
        value[locale].length <= limit &&
        !(multiline ? /[\u0000-\u0008\u000b-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/).test(
          value[locale],
        )),
  );
export function validAccessPage(value, canvas = 'mist') {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !['schemaVersion', 'welcome', 'login'].every((key) => Object.hasOwn(value, key)) ||
    Object.keys(value).some(
      (key) => !['schemaVersion', 'welcome', 'login', 'composition', 'surface'].includes(key),
    ) ||
    value.schemaVersion !== 1 ||
    !['white', 'warm', 'mist'].includes(canvas) ||
    (Object.hasOwn(value, 'composition') && !validAccessComposition(value.composition)) ||
    (Object.hasOwn(value, 'surface') && !validAccessSurface(value.surface))
  )
    return false;
  return accessElements.every((element) => {
    const block = value[element];
    if (
      !exact(
        block,
        element === 'welcome'
          ? ['title', 'description', 'note', 'heading']
          : ['title', 'description', 'heading'],
      ) ||
      !localized(block.title, 160, false) ||
      !localized(block.description, 1200, true) ||
      (element === 'welcome' && !localized(block.note, 400, true))
    )
      return false;
    const style = block.heading;
    // Older snapshots omit align; their original start alignment remains valid.
    if (
      !(
        exact(style, ['size', 'font', 'color']) || exact(style, ['size', 'font', 'color', 'align'])
      ) ||
      !['compact', 'default', 'large'].includes(style.size) ||
      !['inherit', 'expressive', 'humanist'].includes(style.font) ||
      (Object.hasOwn(style, 'align') && !['start', 'center', 'end'].includes(style.align))
    )
      return false;
    if (style.color === null) return true;
    const ratio = contrastOnWhite(style.color);
    // Glass uses bounded light substrates. Validate their conservative darkest floor.
    const background =
      element === 'login'
        ? value.surface?.material === 'glass'
          ? glassContrastFloor
          : '#ffffff'
        : { white: '#ffffff', warm: '#f8f5ef', mist: '#f3f3f3' }[canvas];
    return ratio > 0 && ratio / contrastOnWhite(background) >= 4.5;
  });
}
export function accessPageOf(value) {
  const page = value ?? defaultAccessPage;
  return {
    schemaVersion: 1,
    composition: accessCompositionOf(page.composition),
    surface: accessSurfaceOf(page.surface),
    welcome: {
      title: { ...page.welcome.title },
      description: { ...page.welcome.description },
      note: { ...page.welcome.note },
      heading: {
        ...page.welcome.heading,
        color: page.welcome.heading.color?.toLowerCase() ?? null,
        align: page.welcome.heading.align ?? 'start',
      },
    },
    login: {
      title: { ...page.login.title },
      description: { ...page.login.description },
      heading: {
        ...page.login.heading,
        color: page.login.heading.color?.toLowerCase() ?? null,
        align: page.login.heading.align ?? 'start',
      },
    },
  };
}
