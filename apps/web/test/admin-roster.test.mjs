import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRosterCsv, parseEmailList, splitCsvLine } from '../src/lib/csv-roster.ts';
import {
  normalizeCapabilities,
  templateOf,
  toggleCapability,
  TEACHING_TEMPLATES,
} from '../src/lib/teaching-templates.ts';

test('CSV con cabeceras en español, punto y coma, BOM y comillas', () => {
  const r = parseRosterCsv(
    '﻿Nombre;Correo\r\n"Quispe; Ana";ana@demo.test\r\n\r\nMateo "M" Vargas;MATEO@demo.test\n',
  );
  assert.equal(r.error, null);
  assert.deepEqual(r.rows, [
    { line: 2, name: 'Quispe; Ana', email: 'ana@demo.test' },
    { line: 4, name: 'Mateo "M" Vargas', email: 'MATEO@demo.test' },
  ]);
});
test('CSV sin cabecera detecta la columna de correo y conserva el número de línea', () => {
  const r = parseRosterCsv('ana@demo.test,Ana Quispe\nsofia@demo.test,Sofía Rojas');
  assert.deepEqual(
    r.rows.map((x) => [x.line, x.name, x.email]),
    [
      [1, 'Ana Quispe', 'ana@demo.test'],
      [2, 'Sofía Rojas', 'sofia@demo.test'],
    ],
  );
});
test('CSV vacío, sin columnas reconocibles o demasiado largo se rechaza sin filas', () => {
  assert.equal(parseRosterCsv('  \n').error, 'empty');
  assert.equal(parseRosterCsv('Nombre,Correo\n').error, 'empty');
  assert.equal(parseRosterCsv('solo una columna\notra').error, 'columns');
  const many = 'name,email\n' + Array.from({ length: 201 }, (_, i) => `P${i},p${i}@x.test`).join('\n');
  assert.equal(parseRosterCsv(many).error, 'tooMany');
  assert.deepEqual(splitCsvLine('"a ""b""",c', ','), ['a "b"', 'c']);
});
test('lista pegada de correos admite saltos, comas y duplicados', () => {
  assert.deepEqual(parseEmailList('a@x.test, B@x.test\n a@x.test;c@x.test'), [
    'a@x.test',
    'b@x.test',
    'c@x.test',
  ]);
});
test('plantillas de permisos: titular, auxiliar y solo lectura con dependencias coherentes', () => {
  assert.equal(templateOf([...TEACHING_TEMPLATES.holder]), 'holder');
  assert.equal(templateOf(['course:read']), 'reader');
  assert.equal(templateOf([...TEACHING_TEMPLATES.assistant].reverse()), 'assistant');
  assert.equal(templateOf(['course:read', 'course:update']), null);
  assert.deepEqual(normalizeCapabilities(['submission:grade', 'evil']), ['course:read']);
  assert.deepEqual(toggleCapability(['course:read'], 'submission:grade', true), [
    'course:read',
    'submission:review',
    'submission:grade',
  ]);
  assert.deepEqual(
    toggleCapability([...TEACHING_TEMPLATES.assistant], 'submission:review', false),
    ['course:read', 'announcement:manage', 'quiz:grade'],
  );
  assert.deepEqual(toggleCapability(['course:read'], 'course:read', false), ['course:read']);
});
