import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults, validAppearance, initialAppearance, themeTokens } from '../index.js';
import {
  defaultAccessPage,
  accessPageOf,
  validAccessPage,
  studioSettingsOf,
  validStudioSettings,
} from '../studio-document.js';

test('registros previos heredan textos y estilos sin perder el tema ni mutar defaults', () => {
  const value = studioSettingsOf({ ...defaults, headingFont: 'humanist' });
  assert.equal(value.accessPage.schemaVersion, 1);
  assert.equal(value.headingFont, 'humanist');
  assert.equal(value.accessPage.welcome.title.es, null);
  assert.ok(validStudioSettings(value));
  value.accessPage.welcome.title.es = 'Bienvenidos a aprender';
  assert.equal(defaultAccessPage.welcome.title.es, null);
  assert.deepEqual(themeTokens(value), themeTokens({ ...defaults, headingFont: 'humanist' }));
});
test('admite textos literales de cada idioma y formatos registrados, sin traducción automática', () => {
  const page = accessPageOf();
  page.welcome.title.es = 'Aprender juntos';
  page.welcome.description.en = 'Learn together.\nExplore ideas.';
  page.login.title.es = '<script>alert("literal")</script>';
  page.welcome.heading = { font: 'humanist', size: 'large', color: '#155344' };
  assert.ok(validAccessPage(page));
  assert.equal(page.welcome.title.en, null);
  assert.ok(validAppearance({ ...initialAppearance, accessPage: page }));
  assert.deepEqual(accessPageOf(page).login.title, page.login.title);
});
test('rechaza elementos, idiomas, versiones, campos y estilos no registrados', () => {
  for (const edit of [
    (p) => (p.schemaVersion = 2),
    (p) => (p.course = {}),
    (p) => (p.login.title.fr = 'Bonjour'),
    (p) => (p.login.heading.font = 'url(https://font.test)'),
    (p) => (p.welcome.heading.size = '200vh'),
    (p) => (p.login.heading.color = 'red'),
    (p) => (p.welcome.css = 'display:none'),
    (p) => (p.login.title = {}),
    (p) => (p.login.heading.font = null),
  ]) {
    const page = accessPageOf();
    edit(page);
    assert.equal(validAccessPage(page), false);
  }
  for (const value of [null, [], {}, { ...defaultAccessPage, welcome: null }])
    assert.equal(validAccessPage(value), false);
});
test('limita textos sin impedir Unicode ni saltos de párrafos', () => {
  const page = accessPageOf();
  page.welcome.title.es = 'مرحبا 学び αβ';
  page.welcome.description.es = 'Una idea\nUna pregunta';
  assert.ok(validAccessPage(page));
  for (const title of ['', '   ', 'x'.repeat(161), 'Título\nOtro', 'Texto\u0000']) {
    const value = accessPageOf();
    value.login.title.es = title;
    assert.equal(validAccessPage(value), false);
  }
  const long = accessPageOf();
  long.login.description.en = 'x'.repeat(1201);
  assert.equal(validAccessPage(long), false);
  const note = accessPageOf();
  note.welcome.note.es = 'x'.repeat(401);
  assert.equal(validAccessPage(note), false);
});
test('contraste usa el fondo real de cada título y no depende del color de marca', () => {
  const page = accessPageOf();
  page.welcome.heading.color = '#767676';
  assert.ok(validAccessPage(page, 'white'));
  assert.equal(validAccessPage(page, 'mist'), false);
  const login = accessPageOf();
  login.login.heading.color = '#767676';
  assert.ok(validAccessPage(login, 'mist'));
  for (const color of ['#ffffff', '#000000;display:none', '#fff']) {
    const bad = accessPageOf();
    bad.login.heading.color = color;
    assert.equal(validAccessPage(bad), false);
  }
  page.welcome.heading.color = null;
  assert.ok(validAccessPage(page));
});

test('borradores anteriores sin alineación se adaptan sin reescribir su contenido', () => {
  const old = accessPageOf();
  old.login.title.es = 'Mi comunidad';
  delete old.welcome.heading.align;
  delete old.login.heading.align;
  const snapshot = JSON.stringify(old);
  assert.ok(validAccessPage(old));
  const restored = studioSettingsOf({ ...defaults, accessPage: old });
  assert.equal(restored.accessPage.welcome.heading.align, 'start');
  assert.equal(restored.accessPage.login.heading.align, 'start');
  assert.equal(restored.accessPage.login.title.es, 'Mi comunidad');
  assert.equal(JSON.stringify(old), snapshot);
});

test('alineación independiente acepta solo valores lógicos registrados', () => {
  const page = accessPageOf();
  page.login.heading.align = 'center';
  for (const align of ['start', 'center', 'end']) {
    page.welcome.heading.align = align;
    assert.ok(validAccessPage(page));
    assert.equal(accessPageOf(page).welcome.heading.align, align);
    assert.equal(page.login.heading.align, 'center');
  }
  for (const align of [null, undefined, 'left', 'right', 'justify', 'center;display:none', {}, 1]) {
    page.welcome.heading.align = align;
    assert.equal(validAccessPage(page), false);
  }
  assert.equal(defaultAccessPage.welcome.heading.align, 'start');
});
