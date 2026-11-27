import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { es } from '../src/i18n/es.ts';
import { en } from '../src/i18n/en.ts';

const source = (name) =>
  readFileSync(new URL(`../src/components/${name}.tsx`, import.meta.url), 'utf8');

test('el menú ofrece Docentes después de Estudiantes y solo con teaching:manage', () => {
  const shell = source('institutional-shell');
  const students = shell.indexOf('href="/administracion/estudiantes"');
  const teachers = shell.indexOf('href="/administracion/docentes"');
  const organization = shell.indexOf('href="/administracion/organizacion"');
  assert.ok(students > 0 && students < teachers && teachers < organization);
  assert.match(shell.slice(students, teachers), /can\(session, 'teaching:manage'\) && \(/);
  assert.equal(es['admin.teachers.metaTitle'], 'Docentes');
  assert.equal(en['admin.teachers.metaTitle'], 'Teachers');
});
