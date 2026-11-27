import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';
describe('Tareas y autorización por curso', { concurrency: false }, () => {
  const databaseName = 'auluniva_test_' + randomBytes(6).toString('hex'),
    password = 'Tareas con permisos propios 2026!',
    setupKey = randomBytes(32).toString('base64url'),
    webOrigin = 'http://127.0.0.1:3000';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    created = false,
    admin,
    editor,
    reader,
    institution,
    course,
    otherCourse,
    foreignCourse,
    grant,
    account,
    assignment;
  const request = (path, method = 'GET', body, auth = admin, headers = {}) =>
    fetch(origin + '/api/v1/' + path, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        Cookie: auth ?? '',
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const json = async (r, status) => {
    assert.equal(r.status, status, await r.clone().text());
    return r.json();
  };
  const login = async (email) => {
    const r = await request('identity/login', 'POST', { email, password }, '');
    await json(r, 200);
    return r.headers.get('set-cookie').split(';')[0];
  };
  const base = (c = course) => 'courses/' + c.id + '/assignments';
  const edit = (r, changes = {}) => ({
    title: r.title,
    instructions: r.instructions,
    dueDate: r.dueDate,
    state: r.state,
    version: r.version,
    ...changes,
  });
  const start = async () => {
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  };
  const changeGrant = async (caps) => {
    grant = (
      await json(
        await request('teaching/grants/' + grant.id, 'PATCH', {
          capabilities: caps,
          active: true,
          version: grant.version,
        }),
        200,
      )
    ).grant;
  };
  before(async () => {
    const ou = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL),
      ru = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ou.href });
    await maintenance.connect();
    assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ou.pathname, '/' + databaseName);
    await maintenance.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    ou.pathname = ru.pathname = '/' + databaseName;
    await migrate(ou.href);
    owner = new Client({ connectionString: ou.href });
    runtime = new Client({ connectionString: ru.href });
    await owner.connect();
    await runtime.connect();
    Object.assign(process.env, {
      DATABASE_URL: ru.href,
      SETUP_TOKEN: setupKey,
      WEB_ORIGIN: webOrigin,
      NODE_ENV: 'test',
    });
    await start();
    await json(
      await request(
        'installation/institution',
        'POST',
        { name: 'Announcements test', code: 'assignments-test' },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    await json(
      await request(
        'identity/administrator',
        'POST',
        { name: 'Admin', email: 'admin@example.test', password },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    admin = await login('admin@example.test');
    institution = (await json(await request('identity/session'), 200)).institution.id;
    const unit = (
      await json(
        await request('organization/units', 'POST', { name: 'Team', code: 'team', kind: 'Area' }),
        201,
      )
    ).unit;
    for (const [name, email] of [
      ['Editor', 'editor@example.test'],
      ['Reader', 'reader@example.test'],
    ]) {
      const t = (
        await json(
          await request('teachers', 'POST', { name, unitId: unit.id, email: null, category: '' }),
          201,
        )
      ).teacher;
      const a = await json(
        await request('teaching/accounts', 'POST', { teacherId: t.id, email }),
        201,
      );
      await json(
        await request('teaching/activate', 'POST', { token: a.invitation.token, password }, ''),
        200,
      );
      if (name === 'Editor') {
        editor = await login(email);
        account = a.account;
      } else reader = { cookie: await login(email), account: a.account };
    }
    const make = async (code) =>
      (
        await json(
          await request('courses', 'POST', { name: 'Course ' + code, code, description: '' }),
          201,
        )
      ).course;
    course = await make('assignments');
    otherCourse = await make('other');
    grant = (
      await json(
        await request('teaching/grants', 'POST', {
          accountId: account.id,
          courseId: course.id,
          capabilities: ['course:read', 'course:update', 'announcement:manage'],
        }),
        201,
      )
    ).grant;
    await json(
      await request('teaching/grants', 'POST', {
        accountId: account.id,
        courseId: otherCourse.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    await json(
      await request('teaching/grants', 'POST', {
        accountId: reader.account.id,
        courseId: course.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    const fi = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-assignments') RETURNING id",
      )
    ).rows[0].id;
    foreignCourse = {
      id: (
        await owner.query(
          "INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,'Private foreign','private') RETURNING id",
          [fi],
        )
      ).rows[0].id,
    };
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  const input = {
    title: 'Una pregunta para investigar',
    instructions: 'Describe una idea con tus propias palabras.',
    dueDate: null,
    state: 'draft',
  };
  test('permiso independiente: presentación/anuncios no gestionan tareas; sesión y CSRF', async () => {
    for (const [method, body] of [
      ['GET', undefined],
      ['POST', input],
    ])
      assert.equal((await request(base(), method, body, '')).status, 401);
    assert.equal((await request(base(), 'POST', input, editor)).status, 403);
    const previous = (
      await json(await request('courses/' + course.id, 'GET', undefined, editor), 200)
    ).course;
    assert.ok(previous.permissions.includes('announcement:manage'));
    assert.ok(previous.permissions.includes('course:update'));
    assert.ok(!previous.permissions.includes('assignment:manage'));
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request(base(), 'POST', input, admin, headers)).status, 403);
    await changeGrant(['course:read', 'assignment:manage']);
    const now = (await json(await request('courses/' + course.id, 'GET', undefined, editor), 200))
      .course;
    assert.ok(now.permissions.includes('assignment:manage'));
    assert.ok(!now.permissions.includes('announcement:manage'));
    assert.ok(!now.permissions.includes('course:update'));
  });
  test('texto/estado/cuerpo/contexto estrictos; no crear archivada ni cambiar notas', async () => {
    for (const extra of [
      { title: 'x' },
      { title: 'x'.repeat(161) },
      { instructions: '' },
      { instructions: 'x'.repeat(8001) },
      { title: 'Bad\nline' },
      { instructions: 'Bad\u0000' },
      { instructions: 'Bad\u202e' },
      { state: 'archived' },
      { state: 'active' },
      { state: true },
      { dueDate: undefined },
      { state: undefined },
      { actorId: randomUUID() },
      { courseId: otherCourse.id },
      { institutionId: institution },
      { grade: 100 },
    ])
      assert.equal((await request(base(), 'POST', { ...input, ...extra }, editor)).status, 400);
    assert.equal((await request(base(), 'POST', [], editor)).status, 400);
    for (const q of [
      '?after=bad',
      '?publishedOnly=false',
      '?publishedOnly=true&publishedOnly=true',
      '?role=administrator',
    ])
      assert.equal((await request(base() + q)).status, 400);
    assert.equal(
      (await request(base() + '?after=' + randomUUID(), 'POST', input, editor)).status,
      400,
    );
  });
  test('fechas reales de calendario, bisiestos y límites sin hora implícita', async () => {
    for (const dueDate of [
      '2026-02-29',
      '1900-02-29',
      '2026-04-31',
      '2026-00-01',
      '2026-01-00',
      '0000-01-01',
      '10000-01-01',
      '2026-01-01T12:00:00Z',
      '2026-1-1',
      '',
      false,
    ])
      assert.equal((await request(base(), 'POST', { ...input, dueDate }, editor)).status, 400);
    for (const dueDate of ['2000-02-29', '2024-02-29', '0001-01-01', '9999-12-31', null]) {
      const a = (await json(await request(base(), 'POST', { ...input, dueDate }, editor), 201))
        .assignment;
      assert.equal(a.dueDate, dueDate);
      assert.equal(a.state, 'draft');
    }
    assert.equal(
      (await json(await request(base(), 'GET', undefined, reader.cookie), 200)).assignments.length,
      0,
    );
  });
  test('borrador real, contenido literal, contrato mínimo e historial sin instrucciones', async () => {
    const instructions =
      '世界 مرحبا 👩🏽‍🏫\n<script>alert("literal")</script> & <strong>Texto</strong>';
    const r = await request(
      base(),
      'POST',
      { ...input, instructions, dueDate: '2026-11-20' },
      editor,
    );
    assert.match(r.headers.get('cache-control'), /no-store/);
    assignment = (await json(r, 201)).assignment;
    assert.equal(assignment.instructions, instructions);
    assert.deepEqual(Object.keys(assignment).sort(), [
      'acceptingResponses',
      'createdAt',
      'dueDate',
      'format',
      'id',
      'instructions',
      'reception',
      'schedule',
      'serverNow',
      'state',
      'title',
      'unit',
      'updatedAt',
      'version',
    ]);
    assert.equal(
      (await json(await request(base() + '?publishedOnly=true', 'GET', undefined, editor), 200))
        .assignments.length,
      0,
    );
    const event = (
      await owner.query('SELECT * FROM auluniva.assignment_events WHERE assignment_id=$1', [
        assignment.id,
      ])
    ).rows[0];
    assert.equal(event.actor_user_id, account.userId);
    assert.equal(event.institution_id, institution);
    assert.doesNotMatch(JSON.stringify(event.changes), /literal|password|token|email|Texto/);
  });
  test('no cruza cursos ni instituciones; capacidad de otro curso no autoriza gestión', async () => {
    for (const c of [otherCourse, foreignCourse, { id: randomUUID() }]) {
      const r = await request(base(c), 'POST', input, editor);
      assert.equal(r.status, 404);
      assert.doesNotMatch(await r.text(), /Private foreign/);
    }
    assert.equal(
      (await request(base(otherCourse) + '/' + assignment.id, 'PATCH', edit(assignment))).status,
      404,
    );
    assert.equal((await request(base(foreignCourse), 'GET', undefined, editor)).status, 404);
    assert.equal(
      (await request(base() + '/' + assignment.id, 'PATCH', edit(assignment), reader.cookie))
        .status,
      403,
    );
    for (const extra of [
      { courseId: otherCourse.id },
      { id: randomUUID() },
      { version: 0 },
      { version: 1.5 },
      { state: 'unknown' },
      { dueDate: '2026-02-30' },
    ])
      assert.equal(
        (
          await request(
            base() + '/' + assignment.id,
            'PATCH',
            { ...edit(assignment), ...extra },
            editor,
          )
        ).status,
        400,
      );
    for (const method of ['PUT', 'DELETE'])
      assert.equal((await request(base() + '/' + assignment.id, method, {}, editor)).status, 404);
  });
  test('publicar, archivar y volver a borrador conserva ID y separa vista de lectura', async () => {
    const id = assignment.id;
    assignment = (
      await json(
        await request(base() + '/' + id, 'PATCH', edit(assignment, { state: 'published' }), editor),
        200,
      )
    ).assignment;
    let page = await json(await request(base(), 'GET', undefined, reader.cookie), 200);
    assert.equal(page.assignments.length, 1);
    assert.equal(page.assignments[0].dueDate, '2026-11-20');
    assignment = (
      await json(
        await request(base() + '/' + id, 'PATCH', edit(assignment, { state: 'archived' }), editor),
        200,
      )
    ).assignment;
    page = await json(await request(base(), 'GET', undefined, reader.cookie), 200);
    assert.equal(page.assignments.length, 0);
    assert.equal(
      (await json(await request(base() + '?publishedOnly=true', 'GET', undefined, editor), 200))
        .assignments.length,
      0,
    );
    assignment = (
      await json(
        await request(
          base() + '/' + id,
          'PATCH',
          edit(assignment, { state: 'draft', dueDate: null }),
          editor,
        ),
        200,
      )
    ).assignment;
    assert.equal(assignment.dueDate, null);
    assert.equal(assignment.id, id);
    assert.equal(assignment.version, 4);
    assert.ok(
      (await json(await request(base(), 'GET', undefined, editor), 200)).assignments.some(
        (a) => a.id === id,
      ),
    );
  });
  test('filtra borradores/archivadas antes de paginar y ordena fecha/id sin duplicados', async () => {
    for (let n = 0; n < 24; n++)
      await owner.query(
        "INSERT INTO auluniva.course_assignments(institution_id,course_id,title,instructions,state,created_at) VALUES($1,$2,'Published','Visible','published','2026-01-01')",
        [institution, course.id],
      );
    for (const state of ['draft', 'archived'])
      for (let n = 0; n < 22; n++)
        await owner.query(
          "INSERT INTO auluniva.course_assignments(institution_id,course_id,title,instructions,state) VALUES($1,$2,'Private draft','Hidden content',$3)",
          [institution, course.id, state],
        );
    const a = await json(await request(base(), 'GET', undefined, reader.cookie), 200),
      b = await json(
        await request(base() + '?after=' + a.nextCursor, 'GET', undefined, reader.cookie),
        200,
      );
    assert.equal(a.assignments.length, 20);
    assert.equal(b.assignments.length, 4);
    assert.equal(b.nextCursor, null);
    assert.equal(new Set([...a.assignments, ...b.assignments].map((r) => r.id)).size, 24);
    assert.ok(a.assignments.every((r) => r.state === 'published'));
    assert.doesNotMatch(JSON.stringify([a, b]), /Hidden content|literal/);
    const other = (await json(await request(base(otherCourse), 'POST', input), 201)).assignment;
    assert.equal(
      (
        await json(
          await request(base() + '?after=' + other.id, 'GET', undefined, reader.cookie),
          200,
        )
      ).assignments.length,
      0,
    );
  });
  test('versiones concurrentes: un único cambio y un conflicto, sin sobrescritura', async () => {
    const results = await Promise.all([
      request(
        base() + '/' + assignment.id,
        'PATCH',
        edit(assignment, { title: 'First change' }),
        editor,
      ),
      request(
        base() + '/' + assignment.id,
        'PATCH',
        edit(assignment, { title: 'Second change' }),
        editor,
      ),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    assignment = (await results.find((r) => r.status === 200).json()).assignment;
    assert.equal(
      (
        await request(
          base() + '/' + assignment.id,
          'PATCH',
          edit({ ...assignment, version: 1 }),
          editor,
        )
      ).status,
      409,
    );
  });
  test('rollback de fila/evento, SQL limitado y relaciones institucionales', async () => {
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.course_assignments WHERE id=$1', [assignment.id]),
      { code: '42501' },
    );
    await assert.rejects(
      runtime.query('UPDATE auluniva.course_assignments SET course_id=$1 WHERE id=$2', [
        otherCourse.id,
        assignment.id,
      ]),
      { code: '42501' },
    );
    await assert.rejects(runtime.query('SELECT * FROM auluniva.assignment_events'), {
      code: '42501',
    });
    await assert.rejects(
      runtime.query("UPDATE auluniva.assignment_events SET action='assignment.created'"),
      { code: '42501' },
    );
    await assert.rejects(
      owner.query(
        'INSERT INTO auluniva.course_assignments(institution_id,course_id,title,instructions) VALUES($1,$2,$3,$4)',
        [institution, foreignCourse.id, 'Bad', 'Bad'],
      ),
      { code: '23503' },
    );
    await owner.query('REVOKE INSERT ON auluniva.assignment_events FROM auluniva_app');
    try {
      assert.equal(
        (await request(base(), 'POST', { ...input, title: 'Rollback' }, editor)).status,
        503,
      );
      assert.equal(
        (
          await request(
            base() + '/' + assignment.id,
            'PATCH',
            edit(assignment, { title: 'Rollback' }),
            editor,
          )
        ).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.assignment_events TO auluniva_app');
    }
    const current = (
      await owner.query('SELECT title,version FROM auluniva.course_assignments WHERE id=$1', [
        assignment.id,
      ])
    ).rows[0];
    assert.equal(current.title, assignment.title);
    assert.equal(current.version, assignment.version);
    assert.equal(
      (
        await owner.query(
          "SELECT count(*)::int AS n FROM auluniva.course_assignments WHERE title='Rollback'",
        )
      ).rows[0].n,
      0,
    );
  });
  test('retirada mientras escritura espera bloqueo impide guardar y mantiene consulta', async () => {
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = request(
      base() + '/' + assignment.id,
      'PATCH',
      edit(assignment, { title: 'Must not save' }),
      editor,
    );
    try {
      let waiting = false;
      for (let n = 0; n < 50; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks l JOIN pg_stat_activity s ON s.pid=l.pid WHERE s.datname=current_database() AND l.locktype='advisory' AND NOT l.granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 20));
      }
      assert.equal(waiting, true);
      await owner.query(
        "UPDATE auluniva.teaching_grants SET capabilities=ARRAY['course:read'],version=version+1 WHERE id=$1",
        [grant.id],
      );
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    assert.equal((await pending).status, 403);
    grant.version++;
    assert.equal((await request(base(), 'GET', undefined, editor)).status, 200);
    assert.equal(
      (
        await owner.query('SELECT title FROM auluniva.course_assignments WHERE id=$1', [
          assignment.id,
        ])
      ).rows[0].title,
      assignment.title,
    );
  });
  test('servicio directo rechaza permiso retirado, persiste reinicio y sesión caducada', async () => {
    const { AssignmentsService } =
      await import('../dist/modules/assignments/assignments.service.js');
    const token = editor.slice(editor.indexOf('=') + 1);
    await assert.rejects(
      app.get(AssignmentsService).create(token, course.id, input),
      (e) => e.getStatus() === 403,
    );
    await app.close();
    await start();
    let after = null,
      found = false;
    for (let n = 0; n < 6; n++) {
      const page = await json(await request(base() + (after ? '?after=' + after : '')), 200);
      found = page.assignments.some((r) => r.id === assignment.id && r.state === 'draft');
      if (found || !page.nextCursor) break;
      after = page.nextCursor;
    }
    assert.equal(found, true);
    const hash = createHash('sha256').update(token).digest('hex');
    await owner.query('UPDATE auluniva.sessions SET expires_at=now() WHERE token_hash=$1', [hash]);
    assert.equal((await request(base(), 'GET', undefined, editor)).status, 401);
  });
  test('HTML de tarea se limpia antes de persistir y no amplía permisos', async () => {
    const data = {
      title: 'Rich task',
      instructions: '<p onclick="x()">Safe <strong>task</strong></p><script>x()</script>',
      format: 'html',
      dueDate: null,
      state: 'published',
    };
    assert.equal((await request(base(), 'POST', data, '')).status, 401);
    assert.equal((await request(base(), 'POST', data, reader.cookie)).status, 403);
    const row = (await json(await request(base(), 'POST', data), 201)).assignment;
    assert.equal(row.format, 'html');
    assert.equal(row.instructions, '<p>Safe <strong>task</strong></p>');
    const stored = (
      await owner.query(
        'SELECT instructions,content_format FROM auluniva.course_assignments WHERE id=$1',
        [row.id],
      )
    ).rows[0];
    assert.equal(stored.instructions, row.instructions);
    assert.equal(stored.content_format, 'html');
    const updated = (
      await json(
        await request(
          base() + '/' + row.id,
          'PATCH',
          edit(row, {
            format: 'html',
            instructions: '<p>Updated<img src="javascript:x" alt="x"></p>',
          }),
        ),
        200,
      )
    ).assignment;
    assert.equal(updated.instructions, '<p>Updated</p>');
  });
});
