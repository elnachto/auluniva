import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults } from '../index.js';
import {
  accessPageOf,
  defaultAccessSurface,
  accessSurfaceOf,
  validAccessSurface,
  validAccessPage,
  studioSettingsOf,
} from '../studio-document.js';

test('documentos anteriores heredan el estilo original sin reescribir composición o texto', () => {
  const old = accessPageOf();
  delete old.surface;
  old.composition.order.reverse();
  old.welcome.title.es = 'Nuestro espacio';
  const snapshot = JSON.stringify(old);
  assert.ok(validAccessPage(old));
  const current = studioSettingsOf({ ...defaults, accessPage: old });
  assert.deepEqual(current.accessPage.surface, defaultAccessSurface);
  current.accessPage.surface.shape = 'square';
  assert.equal(JSON.stringify(old), snapshot);
  assert.equal(defaultAccessSurface.shape, 'inherit');
  assert.deepEqual(current.accessPage.composition, old.composition);
  assert.equal(current.accessPage.welcome.title.es, 'Nuestro espacio');
});

test('solo estilos registrados; ninguna propiedad ejecutable o valor libre llega al render', () => {
  for (const material of ['solid', 'glass'])
    for (const shape of ['inherit', 'square', 'rounded'])
      for (const padding of ['inherit', 'compact', 'generous'])
        for (const gap of ['inherit', 'compact', 'generous'])
          assert.ok(validAccessSurface({ material, shape, padding, gap }));
  for (const mutate of [
    (s) => (s.material = 'url(https://invalid.test)'),
    (s) => (s.shape = '999px'),
    (s) => (s.padding = -1),
    (s) => (s.gap = '100vw'),
    (s) => (s.css = 'display:none'),
    (s) => delete s.gap,
  ]) {
    const surface = accessSurfaceOf();
    mutate(surface);
    assert.equal(validAccessSurface(surface), false);
    assert.equal(validAccessPage({ ...accessPageOf(), surface }), false);
  }
  for (const surface of [null, undefined, {}, [], { ...defaultAccessSurface, material: null }])
    assert.equal(validAccessPage({ ...accessPageOf(), surface }), false);
});

test('cristal revalida el título del formulario con un fondo conservador más oscuro', () => {
  const page = accessPageOf();
  page.login.heading.color = '#767676';
  for (const canvas of ['white', 'warm', 'mist']) assert.ok(validAccessPage(page, canvas));
  page.surface.material = 'glass';
  for (const canvas of ['white', 'warm', 'mist'])
    assert.equal(validAccessPage(page, canvas), false);
  page.login.heading.color = '#155344';
  assert.ok(validAccessPage(page));
  page.login.heading.color = null;
  assert.ok(validAccessPage(page));
});

test('normalización conserva exactamente las opciones sin modificar el tema general', () => {
  const surface = { material: 'glass', shape: 'rounded', padding: 'generous', gap: 'compact' };
  const current = studioSettingsOf({
    ...defaults,
    corners: 'soft',
    accessPage: { ...accessPageOf(), surface },
  });
  assert.deepEqual(current.accessPage.surface, surface);
  assert.equal(current.corners, 'soft');
  current.accessPage.surface.material = 'solid';
  assert.equal(surface.material, 'glass');
});
