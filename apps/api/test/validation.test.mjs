import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createValidationPipe, plain } from '../dist/config/validation.js';
import { LoginDto } from '../dist/modules/identity/login.dto.js';
import { UpdateAssignmentDto } from '../dist/modules/assignments/assignment.dto.js';
import { CreateCourseDto } from '../dist/modules/courses/course.dto.js';
import { ImportStudentsDto } from '../dist/modules/students/roster.dto.js';

const pipe = createValidationPipe();
const run = (metatype, value) => pipe.transform(value, { type: 'body', metatype });
const rejected = async (metatype, value) => {
  try {
    await run(metatype, value);
  } catch (error) {
    assert.equal(error.getStatus(), 400);
    return error.getResponse();
  }
  assert.fail('debía rechazarse ' + JSON.stringify(value));
};

test('un campo no declarado se rechaza sin repetir ningún valor enviado', async () => {
  const response = await rejected(LoginDto, {
    email: 'a@example.test',
    password: 'clave-secreta-123',
    role: 'administrator',
  });
  assert.equal(response.message, 'La solicitud contiene campos no admitidos.');
  assert.deepEqual(response.errors, [{ field: 'role', rules: ['whitelistValidation'] }]);
  assert.doesNotMatch(JSON.stringify(response), /clave-secreta|administrator/);
});

test('tipos incorrectos, arreglos y ausencia de cuerpo conservan los mensajes de acceso', async () => {
  assert.equal(
    (await rejected(LoginDto, { email: 1, password: 'x' })).message,
    'Introduce correo y contraseña.',
  );
  assert.equal((await rejected(LoginDto, [])).message, 'Revisa los datos de tu cuenta.');
  assert.equal((await rejected(LoginDto, undefined)).message, 'Introduce correo y contraseña.');
});

test('plain devuelve solo las claves recibidas, sin inventar campos ausentes', async () => {
  const course = await run(CreateCourseDto, { name: 'Curso', code: 'abc', description: '' });
  assert.deepEqual(plain(course), { name: 'Curso', code: 'abc', description: '' });
  const unlinked = await run(CreateCourseDto, {
    name: 'Curso',
    code: 'abc',
    description: '',
    subjectId: null,
  });
  assert.ok('subjectId' in plain(unlinked));
  assert.ok(!('periodId' in plain(unlinked)));
});

test('la edición de tareas admite archivar, exige versión y conserva el plazo intacto', async () => {
  const schedule = {
    timeZone: 'America/La_Paz',
    dueAt: '2026-12-01T20:00:00.000Z',
    cutoffAt: '2026-12-02T20:00:00.000Z',
  };
  const body = {
    title: 'Tarea',
    instructions: 'Texto',
    dueDate: '2026-12-01',
    state: 'archived',
    version: 2,
    schedule,
  };
  assert.deepEqual(plain(await run(UpdateAssignmentDto, structuredClone(body))), body);
  await rejected(UpdateAssignmentDto, { ...body, version: '2' });
  await rejected(UpdateAssignmentDto, { ...body, version: undefined });
  await rejected(UpdateAssignmentDto, { ...body, dueDate: undefined });
});

test('la importación valida cada fila y no acepta filas que no sean objetos', async () => {
  const row = { name: 'Ana', email: 'ana@example.test' };
  assert.equal((await run(ImportStudentsDto, { rows: [row], dryRun: true })).rows.length, 1);
  for (const rows of [[], [null], ['x'], [[]], 'x', Array(201).fill(row), [{ name: 'Ana' }]])
    await rejected(ImportStudentsDto, { rows, dryRun: true });
  await rejected(ImportStudentsDto, { rows: [row], dryRun: 'true' });
  const extra = await rejected(ImportStudentsDto, {
    rows: [{ ...row, role: 'administrator' }],
    dryRun: true,
  });
  assert.deepEqual(extra.errors, [{ field: 'rows.0.role', rules: ['whitelistValidation'] }]);
});
