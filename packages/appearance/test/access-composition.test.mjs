import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults } from '../index.js';
import {
  accessPageOf,
  defaultAccessComposition,
  accessCompositionOf,
  validAccessComposition,
  validAccessPage,
  studioSettingsOf,
} from '../studio-document.js';

const textBlock = (n) => ({
  id: `text-00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  visible: true,
  text: { es: 'Ideas compartidas', en: null },
});

test('documentos previos conservan contenido y reciben composición en copias independientes', () => {
  const old = accessPageOf();
  delete old.composition;
  old.welcome.title.es = 'Nuestro lugar';
  const snapshot = JSON.stringify(old);
  assert.ok(validAccessPage(old));
  const adapted = studioSettingsOf({ ...defaults, accessPage: old });
  assert.deepEqual(adapted.accessPage.composition, defaultAccessComposition);
  adapted.accessPage.composition.order.reverse();
  adapted.accessPage.composition.welcome[0].visible = false;
  assert.equal(JSON.stringify(old), snapshot);
  assert.equal(defaultAccessComposition.order[0], 'welcome');
  assert.equal(defaultAccessComposition.welcome[0].visible, true);
});

test('ordena bloques completos y partes sin eliminar acceso ni duplicar identidades', () => {
  const value = accessCompositionOf();
  value.order.reverse();
  value.welcome.reverse();
  value.layout = 'stacked';
  assert.ok(validAccessComposition(value));
  for (const mutate of [
    (c) => (c.order = ['welcome']),
    (c) => (c.order = ['login', 'login']),
    (c) => c.order.push('script'),
    (c) => c.welcome.pop(),
    (c) => (c.welcome[1] = c.welcome[0]),
    (c) => (c.layout = 'absolute'),
  ]) {
    const candidate = accessCompositionOf();
    mutate(candidate);
    assert.equal(validAccessComposition(candidate), false);
  }
});

test('solo los elementos opcionales pueden ocultarse; título y formulario son obligatorios', () => {
  const value = accessCompositionOf();
  value.welcome.filter((piece) => piece.id !== 'title').forEach((piece) => (piece.visible = false));
  value.loginDescription = false;
  value.compactMobile = false;
  assert.ok(validAccessComposition(value));
  value.welcome.find((piece) => piece.id === 'title').visible = false;
  assert.equal(validAccessComposition(value), false);
  for (const mutate of [
    (c) => (c.loginVisible = false),
    (c) => (c.welcome[0].visible = 'true'),
    (c) => (c.compactMobile = 'off'),
    (c) => (c.loginDescription = null),
  ]) {
    const candidate = accessCompositionOf();
    mutate(candidate);
    assert.equal(validAccessComposition(candidate), false);
  }
});

test('textos adicionales tienen identidad estable, máximo cuatro y copia profunda por idioma', () => {
  const value = accessCompositionOf();
  value.welcome.push(...[1, 2, 3, 4].map(textBlock));
  assert.ok(validAccessComposition(value));
  const copy = accessCompositionOf(value);
  copy.welcome[4].text.en = 'New ideas';
  assert.equal(value.welcome[4].text.en, null);
  value.welcome.push(textBlock(5));
  assert.equal(validAccessComposition(value), false);
  for (const mutate of [
    (b) => (b.id = 'text-<script>'),
    (b) => (b.text.fr = 'Bonjour'),
    (b) => (b.text.es = ' '),
    (b) => (b.text.es = 'x'.repeat(1201)),
    (b) => (b.css = 'display:none'),
    (b) => (b.text.es = 'a\u0000b'),
  ]) {
    const candidate = accessCompositionOf();
    const block = textBlock(1);
    mutate(block);
    candidate.welcome.push(block);
    assert.equal(validAccessComposition(candidate), false);
  }
});

test('contenido Unicode o HTML literal no cambia el registro ni traduce idiomas vacíos', () => {
  const page = accessPageOf();
  const block = textBlock(1);
  block.text.es = '<img src=x onerror="alert(1)">\n学び مرحبا';
  page.composition.welcome.push(block);
  assert.ok(validAccessPage(page));
  assert.equal(accessPageOf(page).composition.welcome[4].text.en, null);
  page.composition.welcome[4].text = { es: null, en: null };
  assert.ok(validAccessPage(page));
});

test('configuraciones desconocidas o incompletas no se normalizan como válidas', () => {
  for (const value of [
    null,
    [],
    {},
    { ...defaultAccessComposition, css: '' },
    { ...defaultAccessComposition, welcome: [null, null, null, null] },
  ])
    assert.equal(validAccessComposition(value), false);
  for (const composition of [
    null,
    undefined,
    {},
    { ...defaultAccessComposition, order: ['welcome', 'login', 'password'] },
  ]) {
    assert.equal(validAccessPage({ ...accessPageOf(), composition }), false);
  }
});
