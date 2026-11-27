import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults } from '@auluniva/appearance';
import { studioSettingsOf } from '@auluniva/appearance/studio-document';
import { serializeStudioDesign, parseStudioDesign } from '@auluniva/appearance/studio-transfer';
import {
  createStudioEditHistory,
  readStudioEdit,
  recordStudioEdit,
  undoStudioEdit,
  redoStudioEdit,
  acceptStudioSave,
  studioUndoLimit,
  studioHistoryShortcut,
} from '../src/lib/studio-edit-history.ts';

const original = () => studioSettingsOf(defaults);
const update = (history, mutate, options) => {
  const value = readStudioEdit(history);
  mutate(value);
  return recordStudioEdit(history, value, options);
};

test('cada paso conserva tema, composición y textos sin alias mutables', () => {
  const initial = original();
  let history = createStudioEditHistory(initial);
  initial.accessPage.welcome.title.es = 'No debe cambiar la historia';
  history = update(history, (v) => (v.brandColor = '#155344'));
  const first = history;
  history = update(history, (v) => {
    v.accessPage.composition.order.reverse();
    v.accessPage.welcome.title = { es: 'Nuestro lugar', en: 'Our place' };
  });
  const second = history;
  assert.deepEqual(readStudioEdit(undoStudioEdit(history)), readStudioEdit(first));
  assert.deepEqual(readStudioEdit(undoStudioEdit(undoStudioEdit(history))), original());
  assert.deepEqual(readStudioEdit(redoStudioEdit(undoStudioEdit(history))), readStudioEdit(second));
  readStudioEdit(history).accessPage.composition.order.reverse();
  assert.deepEqual(readStudioEdit(history).accessPage.composition.order, ['login', 'welcome']);
});

test('escritura consecutiva del mismo campo se agrupa; pausas y otros idiomas abren otro paso', () => {
  let history = createStudioEditHistory(original());
  history = update(history, (v) => (v.accessPage.welcome.title.es = 'H'), {
    typing: true,
    at: 1000,
  });
  history = update(history, (v) => (v.accessPage.welcome.title.es = 'Hola'), {
    typing: true,
    at: 1500,
  });
  assert.equal(history.past.length, 1);
  assert.equal(readStudioEdit(undoStudioEdit(history)).accessPage.welcome.title.es, null);
  history = update(history, (v) => (v.accessPage.welcome.title.en = 'Hello'), {
    typing: true,
    at: 1600,
  });
  assert.equal(history.past.length, 2);
  history = update(history, (v) => (v.accessPage.welcome.title.en = 'Hello again'), {
    typing: true,
    at: 2400,
  });
  assert.equal(history.past.length, 3);
});

test('importar o restablecer es un paso completo y un cambio tras deshacer descarta rehacer', () => {
  let history = update(createStudioEditHistory(original()), (v) => (v.brandColor = '#155344'), {
    typing: true,
    at: 100,
  });
  const imported = original();
  imported.accessPage.composition.order.reverse();
  imported.accessPage.surface.material = 'glass';
  history = recordStudioEdit(history, parseStudioDesign(serializeStudioDesign(imported)), {
    at: 110,
  });
  const beforeImport = undoStudioEdit(history);
  assert.equal(readStudioEdit(beforeImport).brandColor, '#155344');
  assert.deepEqual(readStudioEdit(redoStudioEdit(beforeImport)), imported);
  const branch = update(beforeImport, (v) => (v.spacing = 'compact'));
  assert.equal(branch.future.length, 0);
  assert.equal(redoStudioEdit(branch), branch);
  assert.equal(recordStudioEdit(branch, readStudioEdit(branch)), branch);
});

test('un color temporalmente inválido también puede deshacerse sin normalizarlo en silencio', () => {
  let history = createStudioEditHistory(original());
  history = update(history, (v) => (v.brandColor = '#1'), { typing: true, at: 10 });
  assert.equal(readStudioEdit(history).brandColor, '#1');
  assert.equal(readStudioEdit(undoStudioEdit(history)).brandColor, defaults.brandColor);
  assert.equal(readStudioEdit(redoStudioEdit(undoStudioEdit(history))).brandColor, '#1');
});

test('cincuenta pasos acotan memoria y rehacer respeta ese mismo límite', () => {
  let history = createStudioEditHistory(original());
  for (let n = 0; n < 70; n++)
    history = update(history, (v) => (v.accessPage.welcome.title.es = 'Paso ' + n));
  assert.equal(history.past.length, studioUndoLimit);
  for (let n = 0; n < 70; n++) history = undoStudioEdit(history);
  assert.equal(history.future.length, studioUndoLimit);
  assert.equal(readStudioEdit(history).accessPage.welcome.title.es, 'Paso 19');
  for (let n = 0; n < 70; n++) history = redoStudioEdit(history);
  assert.equal(readStudioEdit(history).accessPage.welcome.title.es, 'Paso 69');
  assert.equal(history.past.length, studioUndoLimit);
});

test('guardar conserva los pasos; cargar/publicar/descartar crean una base limpia', () => {
  let history = update(
    createStudioEditHistory(original()),
    (v) => (v.accessPage.welcome.title.es = 'Guardado'),
    { typing: true, at: 100 },
  );
  history = acceptStudioSave(history, readStudioEdit(history));
  assert.equal(history.past.length, 1);
  assert.equal(history.group, null);
  assert.deepEqual(readStudioEdit(undoStudioEdit(history)), original());
  const undone = undoStudioEdit(history);
  assert.equal(acceptStudioSave(undone, readStudioEdit(undone)).future.length, 1);
  const loaded = createStudioEditHistory(readStudioEdit(history));
  assert.equal(loaded.past.length, 0);
  assert.equal(loaded.future.length, 0);
});

test('cambios múltiples, acciones y relojes regresivos no se unen a una escritura', () => {
  let history = update(createStudioEditHistory(original()), (v) => (v.brandColor = '#155344'), {
    typing: true,
    at: 1000,
  });
  history = update(history, (v) => (v.brandColor = '#003d31'), { typing: true, at: 900 });
  assert.equal(history.past.length, 2);
  history = update(
    history,
    (v) => {
      v.brandColor = '#ce3225';
      v.accessPage.welcome.title.es = 'Dos cambios';
    },
    { typing: true, at: 1000 },
  );
  assert.equal(history.group, null);
  history = update(history, (v) => (v.accessPage.welcome.title.es = 'Una acción'), { at: 1010 });
  assert.equal(history.past.length, 4);
  const typed = update(createStudioEditHistory(original()), (v) => (v.brandColor = '#155344'), {
    typing: true,
    at: 1000,
  });
  const action = recordStudioEdit(typed, readStudioEdit(typed));
  assert.equal(action.past.length, 1);
  assert.equal(action.group, null);
  assert.equal(
    update(action, (v) => (v.brandColor = '#003d31'), { typing: true, at: 1100 }).past.length,
    2,
  );
});

test('atajos Ctrl/Meta y Rehacer respetan escritura nativa, composición y eventos ya atendidos', () => {
  const key = {
    key: 'z',
    ctrlKey: true,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    isComposing: false,
    defaultPrevented: false,
  };
  assert.equal(studioHistoryShortcut(key, false), 'undo');
  assert.equal(
    studioHistoryShortcut({ ...key, ctrlKey: false, metaKey: true, shiftKey: true }, false),
    'redo',
  );
  assert.equal(studioHistoryShortcut({ ...key, key: 'y' }, false), 'redo');
  assert.equal(studioHistoryShortcut(key, true), null);
  for (const patch of [
    { ctrlKey: false },
    { altKey: true },
    { isComposing: true },
    { defaultPrevented: true },
    { key: 'a' },
  ])
    assert.equal(studioHistoryShortcut({ ...key, ...patch }, false), null);
});
