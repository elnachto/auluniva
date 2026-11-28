import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRosterCsv, parseEmailList, splitCsvLine } from '../src/lib/csv-roster.ts';
import {
  normalizeCapabilities,
  templateOf,
  toggleCapability,
  TEACHING_TEMPLATES,
} from '../src/lib/teaching-templates.ts';
import { translate } from '../src/i18n/catalog.ts';

test('CSV con cabeceras en español, punto y coma, BOM y comillas', () => {
  const r = parseRosterCsv(
    '\ufeffNombre;Correo\r\n"Quispe; Ana";ana@demo.test\r\n\r\nMateo "M" Vargas;MATEO@demo.test\n',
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
  const many =
    'name,email\n' + Array.from({ length: 201 }, (_, i) => `P${i},p${i}@x.test`).join('\n');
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
test('plan de estudios: carreras ordenadas, códigos normalizados y materias sin código omitidas', async () => {
  const { parseStudyPlan, planRows } = await import('../src/lib/study-plan.ts');
  const plan = JSON.stringify({
    carreras: [
      {
        carrera: 'Ingeniería de Sistemas',
        courses: [
          { semestre: 2, codigo: 'SIS-112', nombre: 'Programación I' },
          { semestre: 1, codigo: 'MAT-101', nombre: 'Cálculo I' },
          { semestre: 4, codigo: null, nombre: 'Libre' },
          { semestre: 3, codigo: 'con espacio', nombre: 'Mal código' },
        ],
      },
      { carrera: 'Arquitectura', courses: [] },
      { sin: 'forma' },
    ],
  });
  const r = parseStudyPlan(plan);
  assert.deepEqual(
    r.careers.map((c) => [c.name, c.subjects.length, c.skipped]),
    [
      ['Arquitectura', 0, 0],
      ['Ingeniería de Sistemas', 2, 2],
    ],
  );
  assert.deepEqual(
    planRows(r.careers[1], (career, semester) => `${career}/${semester}`),
    [
      { code: 'mat-101', name: 'Cálculo I', description: 'Ingeniería de Sistemas/1' },
      { code: 'sis-112', name: 'Programación I', description: 'Ingeniería de Sistemas/2' },
    ],
  );
  assert.deepEqual(parseStudyPlan('{'), { error: 'json' });
  assert.deepEqual(parseStudyPlan('{"x":1}'), { error: 'shape' });
  assert.deepEqual(parseStudyPlan('{"carreras":[]}'), { error: 'empty' });
});
test('el plan real ucb-planes-2026.json se lee completo sin perder materias con código', async () => {
  const { readFileSync } = await import('node:fs');
  const { parseStudyPlan } = await import('../src/lib/study-plan.ts');
  const r = parseStudyPlan(
    readFileSync(new URL('../../../ucb-planes-2026.json', import.meta.url), 'utf8'),
  );
  assert.equal(r.careers.length, 27);
  const total = r.careers.reduce((n, c) => n + c.subjects.length + c.skipped, 0);
  assert.equal(total, 1302);
  assert.equal(
    r.careers.reduce((n, c) => n + c.skipped, 0),
    58,
  );
});

test('el resumen de la importación se lee bien con una sola fila en ambos idiomas', () => {
  const values = { ready: 1, issues: 1 };
  assert.equal(
    translate('es', 'admin.roster.summary', values),
    'Filas listas para invitar: 1 · Con errores: 1.',
  );
  assert.equal(
    translate('es', 'admin.roster.summaryCreated', values),
    'Invitaciones creadas: 1 · Filas sin crear: 1.',
  );
  assert.equal(
    translate('en', 'admin.roster.summary', values),
    'Rows ready to invite: 1 · With errors: 1.',
  );
  assert.equal(
    translate('en', 'admin.roster.summaryCreated', values),
    'Invitations created: 1 · Rows not created: 1.',
  );
});
