import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogs, resolveLocale, translate, formatDate } from '../src/i18n/catalog.ts';

test('la preferencia válida prevalece; valores no confiables vuelven a un idioma admitido', () => {
  assert.equal(resolveLocale('es', 'en-US,en;q=0.9'), 'es');
  assert.equal(resolveLocale('en', 'es'), 'en');
  assert.equal(resolveLocale('<script>', 'en-GB'), 'en');
  assert.equal(resolveLocale('../../en'), 'es');
});
test('negociación respeta regiones, prioridades y q=0 sin inventar idiomas', () => {
  assert.equal(resolveLocale(undefined, 'fr, en-GB;q=0.8, es;q=0.4'), 'en');
  assert.equal(resolveLocale(undefined, 'en;q=0.2, es-ES;q=0.9'), 'es');
  assert.equal(resolveLocale(undefined, 'es;q=0, en;q=0.5'), 'en');
  assert.equal(resolveLocale(undefined, 'fr, ar;q=0.8'), 'es');
  assert.equal(resolveLocale(undefined, 'en;q=NaN, en;q=2, es;q=0.5'), 'es');
});
test('cada traducción conserva los parámetros de mensajes de contexto y confirmación', () => {
  const tokens = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const key of Object.keys(catalogs.es)) {
    assert.deepEqual(tokens(catalogs.en[key]), tokens(catalogs.es[key]), key);
    assert.ok(catalogs.en[key].trim(), key);
  }
  assert.equal(
    translate('en', 'organization.updated', { name: '北 · المركز <b>literal</b>' }),
    'Changes to 北 · المركز <b>literal</b> were saved.',
  );
  assert.equal(
    translate('es', 'organization.updated', { name: 'École' }),
    'Se guardaron los cambios de École.',
  );
});
test('las fechas cambian de formato por idioma sin concatenar meses manualmente', () => {
  const value = '2026-10-10T12:00:00.000Z';
  assert.match(formatDate('es', value), /octubre/);
  assert.match(formatDate('en', value), /October/);
});
