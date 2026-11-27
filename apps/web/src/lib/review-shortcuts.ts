export function reviewShortcut(
  event: {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    defaultPrevented: boolean;
  },
  editing: boolean,
): 'next' | 'previous' | 'grade' | null {
  if (
    editing ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    event.defaultPrevented
  )
    return null;
  return event.key.toLowerCase() === 'j'
    ? 'next'
    : event.key.toLowerCase() === 'k'
      ? 'previous'
      : event.key.toLowerCase() === 'n'
        ? 'grade'
        : null;
}
