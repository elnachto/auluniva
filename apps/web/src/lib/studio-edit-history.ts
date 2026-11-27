import type { StudioSettings } from '@auluniva/appearance/studio-document';

export const studioUndoLimit = 50;
const typingWindow = 750;
export interface StudioEditHistory {
  past: readonly string[];
  present: string;
  future: readonly string[];
  group: string | null;
  lastEditAt: number;
}

export function createStudioEditHistory(settings: StudioSettings): StudioEditHistory {
  return { past: [], present: JSON.stringify(settings), future: [], group: null, lastEditAt: 0 };
}
export function readStudioEdit(history: StudioEditHistory): StudioSettings {
  return JSON.parse(history.present) as StudioSettings;
}

// Only a single text/color leaf can join a typing burst; buttons/imports stay atomic.
function textChangePath(before: unknown, after: unknown): string | null {
  const changes: { path: string; editable: boolean }[] = [];
  function visit(left: unknown, right: unknown, path: string[]) {
    if (Object.is(left, right) || changes.length > 1) return;
    if (left && right && typeof left === 'object' && typeof right === 'object') {
      const a = left as Record<string, unknown>,
        b = right as Record<string, unknown>;
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
        visit(a[key], b[key], [...path, key]);
    } else
      changes.push({
        path: path.join('.'),
        editable:
          typeof right === 'string' &&
          ['es', 'en', 'brandColor', 'color'].includes(path.at(-1) ?? ''),
      });
  }
  visit(before, after, []);
  return changes.length === 1 && changes[0].editable ? changes[0].path : null;
}

export function recordStudioEdit(
  history: StudioEditHistory,
  settings: StudioSettings,
  options: { typing?: boolean; at?: number } = {},
): StudioEditHistory {
  const present = JSON.stringify(settings);
  if (present === history.present)
    return !options.typing && history.group !== null
      ? { ...history, group: null, lastEditAt: 0 }
      : history;
  const at = options.at ?? Date.now();
  const group = options.typing ? textChangePath(readStudioEdit(history), settings) : null;
  const joined =
    group !== null &&
    group === history.group &&
    !history.future.length &&
    at >= history.lastEditAt &&
    at - history.lastEditAt <= typingWindow;
  return {
    past: joined ? history.past : [...history.past, history.present].slice(-studioUndoLimit),
    present,
    future: [],
    group,
    lastEditAt: at,
  };
}

export function undoStudioEdit(history: StudioEditHistory): StudioEditHistory {
  if (!history.past.length) return history;
  return {
    past: history.past.slice(0, -1),
    present: history.past.at(-1)!,
    future: [history.present, ...history.future],
    group: null,
    lastEditAt: 0,
  };
}
export function redoStudioEdit(history: StudioEditHistory): StudioEditHistory {
  if (!history.future.length) return history;
  return {
    past: [...history.past, history.present].slice(-studioUndoLimit),
    present: history.future[0],
    future: history.future.slice(1),
    group: null,
    lastEditAt: 0,
  };
}
export function acceptStudioSave(
  history: StudioEditHistory,
  settings: StudioSettings,
): StudioEditHistory {
  return { ...history, present: JSON.stringify(settings), group: null, lastEditAt: 0 };
}

type HistoryKey = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'isComposing' | 'defaultPrevented'
>;
export function studioHistoryShortcut(
  event: HistoryKey,
  textEditing: boolean,
): 'undo' | 'redo' | null {
  if (
    textEditing ||
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    !(event.ctrlKey || event.metaKey)
  )
    return null;
  const key = event.key.toLowerCase();
  if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
  return key === 'y' && !event.shiftKey ? 'redo' : null;
}
