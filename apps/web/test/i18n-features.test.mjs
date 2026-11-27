import assert from 'node:assert/strict';
import test from 'node:test';
import { readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { es } from '../src/i18n/es.ts';
import { en } from '../src/i18n/en.ts';

test('la separación conserva las 1029 claves y todos los textos originales', async () => {
  const expected = {
    es: '5571555914004283d85bae1190f0a8a02d82b908db881b5cebdd6f4ecbf28c05',
    en: '5028b021fe327e079c4fee21c9ba75ad0d47b51ecd991cf83859451a510eb5bc',
  };
  for (const locale of ['es', 'en']) {
    const catalog = {};
    for (const zone of ['academico', 'gestion', 'estudiantes', 'inicio', 'notas', 'comun']) {
      const feature = await import(
        new URL(`../src/i18n/features/${zone}.${locale}.ts`, import.meta.url)
      );
      Object.assign(catalog, feature[zone]);
    }
    assert.equal(Object.keys(catalog).length, 1029);
    const entries = Object.entries(catalog).sort(([a], [b]) => a.localeCompare(b, 'en'));
    assert.equal(
      createHash('sha256').update(JSON.stringify(entries)).digest('hex'),
      expected[locale],
    );
  }
});

test('las zonas se componen sin claves duplicadas y conservan los dos idiomas', async () => {
  const directory = new URL('../src/i18n/features/', import.meta.url);
  const files = await readdir(directory);
  for (const locale of ['es', 'en']) {
    const keys = [];
    for (const file of files.filter((name) => name.endsWith(`.${locale}.ts`))) {
      const feature = await import(new URL(file, directory));
      for (const messages of Object.values(feature)) keys.push(...Object.keys(messages));
    }
    assert.equal(new Set(keys).size, keys.length);
    assert.deepEqual(keys.sort(), Object.keys(locale === 'es' ? es : en).sort());
  }
  assert.deepEqual(Object.keys(es).sort(), Object.keys(en).sort());
});

test('las ocho zonas nuevas se exportan con las mismas claves en ambos idiomas', async () => {
  for (const zone of [
    'aula',
    'estudiante',
    'admin',
    'archivos',
    'cuestionarios',
    'calificaciones',
    'foros',
    'calendario',
  ]) {
    const keys = [];
    for (const locale of ['es', 'en']) {
      const feature = await import(
        new URL(`../src/i18n/features/${zone}.${locale}.ts`, import.meta.url)
      );
      assert.equal(typeof feature[zone], 'object');
      assert.ok(Object.values(feature[zone]).every((message) => typeof message === 'string'));
      keys.push(Object.keys(feature[zone]).sort());
    }
    assert.deepEqual(keys[0], keys[1]);
  }
});
