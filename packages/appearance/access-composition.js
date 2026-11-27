const exact = (value, keys) =>
  !!value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key));
export const welcomePieces = Object.freeze(['title', 'description', 'artwork', 'note']);
export const defaultAccessComposition = Object.freeze({
  layout: 'columns',
  order: Object.freeze(['welcome', 'login']),
  welcome: Object.freeze(welcomePieces.map((id) => Object.freeze({ id, visible: true }))),
  loginDescription: true,
  compactMobile: true,
});
const localized = (value) =>
  exact(value, ['es', 'en']) &&
  ['es', 'en'].every(
    (locale) =>
      value[locale] === null ||
      (typeof value[locale] === 'string' &&
        value[locale].trim().length > 0 &&
        value[locale].length <= 1200 &&
        !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(value[locale])),
  );
export function validAccessComposition(value) {
  if (
    !exact(value, ['layout', 'order', 'welcome', 'loginDescription', 'compactMobile']) ||
    !['columns', 'stacked'].includes(value.layout) ||
    typeof value.loginDescription !== 'boolean' ||
    typeof value.compactMobile !== 'boolean'
  )
    return false;
  if (
    !Array.isArray(value.order) ||
    value.order.length !== 2 ||
    new Set(value.order).size !== 2 ||
    !value.order.every((id) => ['welcome', 'login'].includes(id))
  )
    return false;
  if (
    !Array.isArray(value.welcome) ||
    value.welcome.length < 4 ||
    value.welcome.length > 8 ||
    new Set(value.welcome.map((piece) => piece?.id)).size !== value.welcome.length
  )
    return false;
  if (!welcomePieces.every((id) => value.welcome.some((piece) => piece?.id === id))) return false;
  return value.welcome.every((piece) => {
    if (!piece || typeof piece.visible !== 'boolean') return false;
    if (welcomePieces.includes(piece.id))
      return exact(piece, ['id', 'visible']) && (piece.id !== 'title' || piece.visible);
    return (
      exact(piece, ['id', 'visible', 'text']) &&
      typeof piece.id === 'string' &&
      /^text-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(piece.id) &&
      localized(piece.text)
    );
  });
}
export function accessCompositionOf(value) {
  const composition = value ?? defaultAccessComposition;
  return {
    layout: composition.layout,
    order: [...composition.order],
    welcome: composition.welcome.map((piece) => ({
      ...piece,
      ...('text' in piece ? { text: { ...piece.text } } : {}),
    })),
    loginDescription: composition.loginDescription,
    compactMobile: composition.compactMobile,
  };
}
