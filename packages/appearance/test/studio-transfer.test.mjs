import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults } from '../index.js';
import { studioSettingsOf } from '../studio-document.js';
import {
  parseStudioDesign,
  serializeStudioDesign,
  StudioDesignError,
  studioDesignByteLimit,
} from '../studio-transfer.js';

const rejects = (value, code = 'format') =>
  assert.throws(
    () => parseStudioDesign(typeof value === 'string' ? value : JSON.stringify(value)),
    (error) => error instanceof StudioDesignError && error.code === code,
  );
const envelope = () => JSON.parse(serializeStudioDesign(defaults));

test('el archivo conserva textos es/en, composición y superficies sin metadatos de instalación', () => {
  const settings = studioSettingsOf(defaults);
  settings.accessPage.welcome.title = {
    es: 'Aprender juntos · 世界',
    en: 'Learn together · مرحبا',
  };
  settings.accessPage.login.description.es = '<b>Texto literal</b>';
  settings.accessPage.composition.order.reverse();
  settings.accessPage.composition.welcome.push({
    id: 'text-12345678-1234-4000-8000-123456789abc',
    visible: true,
    text: { es: 'Nuestro lugar', en: null },
  });
  settings.accessPage.surface = {
    material: 'glass',
    shape: 'square',
    padding: 'generous',
    gap: 'compact',
  };
  const original = JSON.stringify(settings);
  const text = serializeStudioDesign({
    ...settings,
    institutionId: 'private-id',
    password: 'private-password',
    version: 42,
    updatedAt: 'private-date',
    session: 'private-session',
  });
  assert.deepEqual(Object.keys(JSON.parse(text)), ['format', 'version', 'settings']);
  assert.doesNotMatch(text, /private-|institutionId|password|session|updatedAt/);
  assert.equal(JSON.stringify(settings), original);
  const restored = parseStudioDesign(text);
  assert.deepEqual(restored, settings);
  restored.accessPage.welcome.title.en = 'Independent';
  assert.equal(JSON.stringify(settings), original);
});

test('rechaza formatos, versiones y campos desconocidos en vez de importarlos parcialmente', () => {
  for (const value of ['', 'not JSON', '{}', '[]', 'null', '42', JSON.stringify(defaults)])
    rejects(value);
  for (const change of [
    (v) => (v.version = 2),
    (v) => (v.format = 'another-app'),
    (v) => (v.institutionId = 'foreign'),
    (v) => delete v.settings,
    (v) => (v.settings = null),
    (v) => (v.settings.css = 'display:none'),
    (v) => (v.settings.userId = 'foreign'),
    (v) => Object.defineProperty(v.settings, '__proto__', { enumerable: true, value: {} }),
    (v) => (v.settings.accessPage = null),
    (v) => delete v.settings.canvas,
  ]) {
    const value = envelope();
    change(value);
    rejects(value);
  }
});

test('la importación revalida contraste, límites y contenido registrado antes de normalizar', () => {
  for (const change of [
    (s) => (s.brandColor = '#ffffff'),
    (s) => (s.headingFont = 'https://example.test/font'),
    (s) => (s.accessPage.login.heading.color = '#aaaaaa'),
    (s) => (s.accessPage.surface.material = 'custom-css'),
    (s) => (s.accessPage.composition.order = ['welcome']),
    (s) => (s.accessPage.welcome.title.es = 'x'.repeat(161)),
  ]) {
    const value = envelope();
    change(value.settings);
    rejects(value);
    assert.throws(() => serializeStudioDesign(value.settings), StudioDesignError);
  }
  const value = envelope();
  value.settings.accessPage.surface.material = 'glass';
  value.settings.accessPage.login.heading.color = '#767676';
  rejects(value);
});

test('límite por bytes UTF-8, JSON con BOM y documentos anteriores con herencia', () => {
  rejects(' '.repeat(studioDesignByteLimit + 1), 'size');
  rejects('世'.repeat(Math.floor(studioDesignByteLimit / 3) + 1), 'size');
  const text = serializeStudioDesign(defaults);
  assert.deepEqual(
    parseStudioDesign(text.padEnd(studioDesignByteLimit, ' ')),
    studioSettingsOf(defaults),
  );
  const old = envelope();
  delete old.settings.accessPage;
  assert.deepEqual(parseStudioDesign('\uFEFF' + JSON.stringify(old)), studioSettingsOf(defaults));
  const previous = envelope();
  delete previous.settings.accessPage.surface;
  delete previous.settings.accessPage.composition;
  delete previous.settings.accessPage.login.heading.align;
  const snapshot = JSON.stringify(previous);
  assert.deepEqual(parseStudioDesign(snapshot), studioSettingsOf(defaults));
  assert.equal(JSON.stringify(previous), snapshot);
});

test('todos los campos al máximo siguen siendo exportables aunque JSON deba escaparlos', () => {
  const value = studioSettingsOf(defaults);
  const localized = (limit) => ({ es: '\ud800'.repeat(limit), en: '\ud800'.repeat(limit) });
  for (const block of [value.accessPage.welcome, value.accessPage.login]) {
    block.title = localized(160);
    block.description = localized(1200);
  }
  value.accessPage.welcome.note = localized(400);
  for (let n = 0; n < 4; n++)
    value.accessPage.composition.welcome.push({
      id: `text-00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      visible: true,
      text: localized(1200),
    });
  const text = serializeStudioDesign(value);
  assert.ok(new TextEncoder().encode(text).byteLength <= studioDesignByteLimit);
  assert.deepEqual(parseStudioDesign(text), value);
});
