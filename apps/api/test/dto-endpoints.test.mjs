import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createHarness, password } from './support/harness.mjs';
import { createCast } from './support/course-cast.mjs';

describe('DTOs en los endpoints críticos, por HTTP', { concurrency: false }, () => {
  let h, cast, base, assignment, submission;

  before(async () => {
    h = await createHarness('Validación');
    cast = await createCast(h);
    base = `courses/${cast.course.id}/assignments`;
  });
  after(async () => {
    await h?.close();
  });

  const send = (path, body, cookie, method = 'POST', headers = {}) =>
    h.req(path, method, body, cookie, headers);
  const reject = async (path, body, cookie, method = 'POST') => {
    const response = await send(path, body, cookie, method);
    assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
    return h.json(response, 400);
  };
  const task = {
    title: 'Informe de colas',
    instructions: 'Explica una cola.',
    dueDate: null,
    state: 'published',
  };

  test('acceso: rechaza campos extra, conserva Origin antes de validar y sigue entrando', async () => {
    const extra = await reject(
      'identity/login',
      { email: 'admin@example.test', password, remember: true },
      '',
    );
    assert.equal(extra.message, 'La solicitud contiene campos no admitidos.');
    const foreign = await send('identity/login', { nada: 1 }, '', 'POST', {
      Origin: 'https://evil.test',
    });
    assert.equal(foreign.status, 403);
    const spaced = await send('identity/login', { email: '  ADMIN@example.test ', password }, '');
    assert.equal(spaced.status, 200);
  });

  test('permisos antes que validación: anónimo 401 y rol sin permiso 403', async () => {
    const garbage = { nada: 1 };
    assert.equal((await send(base, garbage, '')).status, 401);
    assert.equal((await send('courses', garbage, cast.ana)).status, 403);
    assert.equal((await send(base, garbage, cast.reader)).status, 403);
    assert.equal((await send('students/accounts/batch', garbage, cast.teacher)).status, 403);
    assert.equal((await send('courses', garbage, h.admin, 'POST', { Origin: 'x' })).status, 403);
  });

  test('curso: campos estrictos y enlaces opcionales como antes', async () => {
    const course = { name: 'Curso DTO', code: '  DTO-Curso ', description: '' };
    await reject('courses', { ...course, owner: 'x' }, h.admin);
    await reject('courses', { name: 'Curso DTO', code: 'dto' }, h.admin);
    await reject('courses', { ...course, subjectId: 'no-es-uuid' }, h.admin);
    const created = await h.json(await send('courses', course, h.admin), 201);
    assert.equal(created.course.code, 'dto-curso');
  });

  test('tarea: crear y editar con reglas de dominio y códigos conservados', async () => {
    await reject(base, { ...task, grade: 100 }, cast.teacher);
    await reject(base, { ...task, state: 'archived' }, cast.teacher);
    await reject(base, { ...task, acceptingResponses: null }, cast.teacher);
    await reject(base, { ...task, title: 'x' }, cast.teacher);
    const invalid = await reject(
      base,
      { ...task, schedule: { timeZone: 'America/La_Paz' } },
      cast.teacher,
    );
    assert.equal(invalid.errorCode, 'ASSIGNMENT_SCHEDULE_INVALID');
    const scheduled = {
      ...task,
      dueDate: '2027-03-01',
      schedule: {
        timeZone: 'America/La_Paz',
        dueAt: '2027-03-01T20:00:00.000Z',
        cutoffAt: '2027-03-02T20:00:00.000Z',
      },
    };
    const created = await h.json(await send(base, scheduled, cast.teacher), 201);
    assert.equal(created.assignment.schedule.timeZone, 'America/La_Paz');
    assignment = (await h.json(await send(base, task, cast.teacher), 201)).assignment;
    const path = `${base}/${assignment.id}`;
    await reject(path, { ...task, version: '1' }, cast.teacher, 'PATCH');
    const updated = await h.json(
      await send(path, { ...task, title: 'Informe final', version: 1 }, cast.teacher, 'PATCH'),
      200,
    );
    assignment = updated.assignment;
    assert.equal(assignment.title, 'Informe final');
  });

  test('entrega: borrador y envío estrictos, y el envío legítimo funciona', async () => {
    const path = `${base}/${assignment.id}/my-response`;
    const draft = { version: 0, assignmentVersion: assignment.version, body: 'Una cola es FIFO.' };
    await reject(path + '/draft', { ...draft, score: 100 }, cast.ana);
    await reject(path + '/draft', { ...draft, version: '0' }, cast.ana);
    await reject(path + '/draft', { ...draft, body: 'x'.repeat(8001) }, cast.ana);
    submission = (await h.json(await send(path + '/draft', draft, cast.ana), 201)).submission;
    const delivery = { version: submission.version, assignmentVersion: assignment.version };
    await reject(path + '/send', { ...delivery, body: 'cambio' }, cast.ana);
    const sent = await h.json(await send(path + '/send', delivery, cast.ana), 201);
    assert.equal(sent.submission.state, 'submitted');
  });

  test('importación: estructura estricta y problemas por fila sin error HTTP', async () => {
    const path = 'students/accounts/batch';
    await reject(path, { rows: [], dryRun: true }, h.admin);
    await reject(path, { rows: [null], dryRun: true }, h.admin);
    await reject(
      path,
      { rows: [{ name: 'A B', email: 'a@example.test', admin: true }], dryRun: true },
      h.admin,
    );
    const checked = await h.json(
      await send(
        path,
        {
          rows: [
            { name: 'Dora Nueva', email: 'dora@example.test' },
            { name: 'Elías Malo', email: 'sin-arroba' },
          ],
          dryRun: true,
        },
        h.admin,
      ),
      200,
    );
    assert.equal(checked.ready, 1);
    assert.equal(checked.results[1].issue, 'email');
  });
});
