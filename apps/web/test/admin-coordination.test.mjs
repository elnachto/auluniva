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

test('la pestaña del navegador se titula Docentes al navegar a esa ruta', () => {
  assert.match(
    source('institutional-shell'),
    /pathname === '\/administracion\/docentes'\s*\?\s*'admin\.teachers\.metaTitle'/,
  );
});

test('el estudiante lee unidades, tareas y anuncios con el lector sanitizado, sin etiquetas', () => {
  const journey = source('student-course-journey');
  assert.match(journey, /<RichContent value=\{unit\.content\} format=\{unit\.format\} \/>/);
  assert.doesNotMatch(journey, />\{unit\.content\}</);
  assert.match(source('course-assignments'), /<RichContent value=\{a\.instructions\}/);
  assert.match(source('course-announcements'), /<RichContent value=\{a\.body\}/);
  assert.doesNotMatch(journey, /dangerouslySetInnerHTML/);
});

test('las listas del aula usan paginación genérica y no hablan de sedes y áreas', () => {
  for (const name of [
    'course-announcements',
    'course-assignments',
    'course-units',
    'assignment-unit-picker',
    'teacher-assignment-review',
  ]) {
    const text = source(name);
    assert.doesNotMatch(text, /organization\.(next|first)Page/, name);
    assert.match(text, /t\('admin\.pages\.first'\)/, name);
    assert.match(text, /t\('admin\.pages\.next'\)/, name);
  }
  assert.equal(es['admin.pages.next'], 'Página siguiente');
  assert.equal(en['admin.pages.next'], 'Next page');
});
