import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';
describe('Tareas vinculadas y visibilidad del contenedor', { concurrency: false }, () => {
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
    assignment,
    student,
    one,
    two,
    privateUnit;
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
        capabilities: ['course:read', 'course:structure'],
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
    const invitation = await json(
      await request('students/accounts', 'POST', {
        name: 'Student',
        email: 'student@example.test',
      }),
      201,
    );
    await json(
      await request(
        'students/activate',
        'POST',
        { token: invitation.invitation.token, password },
        '',
      ),
      200,
    );
    await json(
      await request('students/enrollments', 'POST', {
        accountId: invitation.account.id,
        courseId: course.id,
      }),
      201,
    );
    student = await login('student@example.test');
    await changeGrant(['course:read', 'assignment:manage']);
    one = (
      await json(
        await request('courses/' + course.id + '/units', 'POST', {
          title: 'Visible unit',
          content: 'Literal content',
          state: 'published',
        }),
        201,
      )
    ).unit;
    two = (
      await json(
        await request('courses/' + course.id + '/units', 'POST', {
          title: 'Second unit',
          content: 'Other content',
          state: 'published',
        }),
        201,
      )
    ).unit;
    privateUnit = (
      await json(
        await request('courses/' + course.id + '/units', 'POST', {
          title: 'Private container',
          content: 'Private body',
          state: 'draft',
        }),
        201,
      )
    ).unit;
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
    title: 'Connect an idea',
    instructions: 'Explain the connection.',
    dueDate: null,
    state: 'published',
  };
  const unitEdit = (r, state) => ({
    title: r.title,
    content: r.content,
    state,
    version: r.version,
  });
  const read = async (unitId, auth = student, after) =>
    json(
      await request(
        base() +
          (unitId ? '?unitId=' + unitId : '') +
          (after ? (unitId ? '&' : '?') + 'after=' + after : ''),
        'GET',
        undefined,
        auth,
      ),
      200,
    );
  test('metadatos mínimos: gestionar tareas permite elegir unidad, sin editar su contenido', async () => {
    const r = await request(base() + '/unit-options', 'GET', undefined, editor);
    assert.match(r.headers.get('cache-control'), /no-store/);
    const p = await json(r, 200);
    assert.equal(p.units.length, 3);
    assert.deepEqual(Object.keys(p.units[0]).sort(), ['id', 'state', 'title']);
    assert.doesNotMatch(JSON.stringify(p), /Private body|Literal content/);
    assert.ok(p.units.some((u) => u.id === privateUnit.id));
    for (const auth of [student, reader.cookie])
      assert.equal((await request(base() + '/unit-options', 'GET', undefined, auth)).status, 403);
    assert.equal((await request(base() + '/unit-options', 'GET', undefined, '')).status, 401);
    assert.equal(
      (
        await request(
          'courses/' + course.id + '/units',
          'POST',
          { title: 'No', content: 'Forbidden', state: 'draft' },
          editor,
        )
      ).status,
      403,
    );
    assert.equal(
      (await request(base(otherCourse) + '/unit-options', 'GET', undefined, editor)).status,
      404,
    );
  });
  test('registro sin unidad sigue visible; vinculación no cambia concesiones', async () => {
    const a = (await json(await request(base(), 'POST', input, editor), 201)).assignment;
    assert.equal(a.unit, null);
    assert.ok((await read('none')).assignments.some((r) => r.id === a.id));
    const caps = (await json(await request('courses/' + course.id, 'GET', undefined, editor), 200))
      .course.permissions;
    assert.ok(caps.includes('assignment:manage'));
    assert.ok(!caps.includes('course:structure'));
    assert.equal(
      (await request(base(), 'POST', { ...input, unitId: one.id }, reader.cookie)).status,
      403,
    );
  });
  test('publicada bajo unidad privada no llega a lectores, preview, lista ni cursor', async () => {
    assignment = (
      await json(
        await request(
          base(),
          'POST',
          { ...input, title: 'Hidden linked task', unitId: privateUnit.id },
          editor,
        ),
        201,
      )
    ).assignment;
    assert.equal(assignment.unit.id, privateUnit.id);
    assert.equal(assignment.unit.state, 'draft');
    for (const auth of [student, reader.cookie]) {
      assert.equal((await read(privateUnit.id, auth)).assignments.length, 0);
      assert.equal((await read(undefined, auth, assignment.id)).assignments.length, 0);
      assert.doesNotMatch(
        JSON.stringify(await read(undefined, auth)),
        /Private container|Hidden linked task/,
      );
    }
    assert.equal(
      (
        await json(await request(base() + '?publishedOnly=true', 'GET', undefined, editor), 200)
      ).assignments.some((a) => a.id === assignment.id),
      false,
    );
    assert.equal((await read(privateUnit.id, editor)).assignments.length, 1);
  });
  test('publicar unidad revela ambas; archivar oculta actividad sin borrarla', async () => {
    privateUnit = (
      await json(
        await request(
          'courses/' + course.id + '/units/' + privateUnit.id,
          'PATCH',
          unitEdit(privateUnit, 'published'),
        ),
        200,
      )
    ).unit;
    assert.equal((await read(privateUnit.id)).assignments[0].id, assignment.id);
    privateUnit = (
      await json(
        await request(
          'courses/' + course.id + '/units/' + privateUnit.id,
          'PATCH',
          unitEdit(privateUnit, 'archived'),
        ),
        200,
      )
    ).unit;
    assert.equal((await read(privateUnit.id)).assignments.length, 0);
    assert.equal((await read(privateUnit.id, editor)).assignments[0].id, assignment.id);
    assert.equal(
      (
        await owner.query('SELECT state,version FROM auluniva.course_assignments WHERE id=$1', [
          assignment.id,
        ])
      ).rows[0].state,
      'published',
    );
  });
  test('tarea privada bajo unidad pública no aparece; publicación no modifica la unidad', async () => {
    const a = (
      await json(
        await request(base(), 'POST', { ...input, state: 'draft', unitId: one.id }, editor),
        201,
      )
    ).assignment;
    assert.equal((await read(one.id)).assignments.length, 0);
    assert.equal((await read(undefined, student, a.id)).assignments.length, 0);
    await json(
      await request(base() + '/' + a.id, 'PATCH', edit(a, { state: 'published' }), editor),
      200,
    );
    assert.equal((await read(one.id)).assignments[0].id, a.id);
    assert.equal(
      (await owner.query('SELECT version FROM auluniva.course_units WHERE id=$1', [one.id])).rows[0]
        .version,
      one.version,
    );
  });
  test('mover y desvincular conserva ID, requiere versión y no duplica', async () => {
    assignment = (
      await json(
        await request(
          base() + '/' + assignment.id,
          'PATCH',
          edit(assignment, { unitId: two.id }),
          editor,
        ),
        200,
      )
    ).assignment;
    assert.equal((await read(privateUnit.id, editor)).assignments.length, 0);
    assert.equal((await read(two.id)).assignments[0].id, assignment.id);
    assert.equal(
      (
        await request(
          base() + '/' + assignment.id,
          'PATCH',
          edit(assignment, { unitId: one.id, version: 1 }),
          editor,
        )
      ).status,
      409,
    );
    const id = assignment.id;
    assignment = (
      await json(
        await request(base() + '/' + id, 'PATCH', edit(assignment, { unitId: null }), editor),
        200,
      )
    ).assignment;
    assert.equal(assignment.unit, null);
    assert.ok((await read('none')).assignments.some((a) => a.id === id));
    assert.equal((await read(two.id)).assignments.length, 0);
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.course_assignments WHERE id=$1',
          [id],
        )
      ).rows[0].n,
      1,
    );
  });
  test('cliente anterior omite unitId al editar y conserva el vínculo', async () => {
    assignment = (
      await json(
        await request(
          base() + '/' + assignment.id,
          'PATCH',
          edit(assignment, { unitId: one.id }),
          editor,
        ),
        200,
      )
    ).assignment;
    assignment = (
      await json(
        await request(
          base() + '/' + assignment.id,
          'PATCH',
          edit(assignment, { title: 'Updated without moving' }),
          editor,
        ),
        200,
      )
    ).assignment;
    assert.equal(assignment.unit.id, one.id);
  });
  test('no acepta unidades ajenas, desconocidas, entradas extra ni permiso por apariencia', async () => {
    const otherUnit = (
      await json(
        await request('courses/' + otherCourse.id + '/units', 'POST', {
          title: 'Other unit',
          content: 'Foreign course',
          state: 'published',
        }),
        201,
      )
    ).unit;
    for (const unitId of [otherUnit.id, randomUUID()]) {
      const r = await request(base(), 'POST', { ...input, unitId }, editor);
      assert.equal(r.status, 404);
      assert.equal((await r.json()).errorCode, 'ASSIGNMENT_UNIT_UNAVAILABLE');
      assert.equal(
        (await request(base() + '/' + assignment.id, 'PATCH', edit(assignment, { unitId }), editor))
          .status,
        404,
      );
      assert.equal((await read(unitId)).assignments.length, 0);
    }
    const foreignUnit = (
      await owner.query(
        "INSERT INTO auluniva.course_units(institution_id,course_id,title,content,position,state) SELECT institution_id,id,'Foreign unit','Private',1,'published' FROM auluniva.courses WHERE id=$1 RETURNING id",
        [foreignCourse.id],
      )
    ).rows[0];
    assert.equal(
      (await request(base(), 'POST', { ...input, unitId: foreignUnit.id }, editor)).status,
      404,
    );
    for (const unitId of ['', false, {}, [], 'none', 'bad'])
      assert.equal((await request(base(), 'POST', { ...input, unitId }, editor)).status, 400);
    for (const q of ['?unitId=bad', '?unitId=none&unitId=none', '?unitId=' + one.id + '&css=x'])
      assert.equal((await request(base() + q)).status, 400);
    for (const q of ['?publishedOnly=true', '?after=bad', '?permissions=administrator'])
      assert.equal(
        (await request(base() + '/unit-options' + q, 'GET', undefined, editor)).status,
        400,
      );
  });
  test('paginación filtra contenedor y actividad antes del límite y del cursor', async () => {
    for (let n = 0; n < 24; n++)
      await owner.query(
        "INSERT INTO auluniva.course_assignments(institution_id,course_id,unit_id,title,instructions,state,created_at) VALUES($1,$2,$3,'Paged visible','Visible','published','2026-01-01')",
        [institution, course.id, two.id],
      );
    let hidden;
    for (let n = 0; n < 22; n++)
      hidden = (
        await owner.query(
          "INSERT INTO auluniva.course_assignments(institution_id,course_id,unit_id,title,instructions,state) VALUES($1,$2,$3,'Hidden newest','Private','published') RETURNING id",
          [institution, course.id, privateUnit.id],
        )
      ).rows[0];
    const a = await read(two.id),
      b = await read(two.id, student, a.nextCursor);
    assert.equal(a.assignments.length, 20);
    assert.equal(b.assignments.length, 4);
    assert.equal(b.nextCursor, null);
    assert.equal(new Set([...a.assignments, ...b.assignments].map((a) => a.id)).size, 24);
    assert.equal((await read(undefined, student, hidden.id)).assignments.length, 0);
    assert.equal((await read(one.id, student, a.nextCursor)).assignments.length, 0);
    assert.equal((await read(two.id, student, randomUUID())).assignments.length, 0);
    assert.doesNotMatch(JSON.stringify(await read()), /Hidden newest|Private container/);
  });
  test('selector acotado y paginado; curso ajeno no funciona como cursor', async () => {
    for (let n = 0; n < 23; n++)
      await json(
        await request('courses/' + course.id + '/units', 'POST', {
          title: 'Choice ' + n,
          content: 'Not sent by selector',
          state: 'draft',
        }),
        201,
      );
    const a = await json(await request(base() + '/unit-options', 'GET', undefined, editor), 200),
      b = await json(
        await request(base() + '/unit-options?after=' + a.nextCursor, 'GET', undefined, editor),
        200,
      );
    assert.equal(a.units.length, 20);
    assert.equal(b.units.length, 6);
    assert.equal(new Set([...a.units, ...b.units].map((u) => u.id)).size, 26);
    assert.doesNotMatch(JSON.stringify([a, b]), /Not sent by selector/);
    assert.equal(
      (
        await json(
          await request(base() + '/unit-options?after=' + randomUUID(), 'GET', undefined, editor),
          200,
        )
      ).units.length,
      0,
    );
  });
  test('concurrencia al mover: un cambio y un conflicto', async () => {
    const results = await Promise.all([
      request(base() + '/' + assignment.id, 'PATCH', edit(assignment, { unitId: two.id }), editor),
      request(base() + '/' + assignment.id, 'PATCH', edit(assignment, { unitId: null }), editor),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    assignment = (await results.find((r) => r.status === 200).json()).assignment;
  });
  test('FK compuesta, SQL limitado y rollback del vínculo cuando falla su evento', async () => {
    const other = (
      await owner.query('SELECT id FROM auluniva.course_units WHERE course_id=$1', [otherCourse.id])
    ).rows[0];
    await assert.rejects(
      runtime.query('UPDATE auluniva.course_assignments SET unit_id=$1 WHERE id=$2', [
        other.id,
        assignment.id,
      ]),
      (e) => e.code === '23503',
    );
    await assert.rejects(
      runtime.query('UPDATE auluniva.course_assignments SET course_id=$1 WHERE id=$2', [
        otherCourse.id,
        assignment.id,
      ]),
      (e) => e.code === '42501',
    );
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.course_units WHERE id=$1', [one.id]),
      (e) => e.code === '42501',
    );
    await owner.query('REVOKE INSERT ON auluniva.assignment_events FROM auluniva_app');
    try {
      assert.equal(
        (
          await request(
            base() + '/' + assignment.id,
            'PATCH',
            edit(assignment, { unitId: privateUnit.id }),
            editor,
          )
        ).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.assignment_events TO auluniva_app');
    }
    const stored = (
      await owner.query('SELECT unit_id,version FROM auluniva.course_assignments WHERE id=$1', [
        assignment.id,
      ])
    ).rows[0];
    assert.equal(stored.unit_id, assignment.unit?.id ?? null);
    assert.equal(stored.version, assignment.version);
    assert.doesNotMatch(
      JSON.stringify((await owner.query('SELECT changes FROM auluniva.assignment_events')).rows),
      /Private container|Private body|Hidden linked|password|email/,
    );
  });
  test('revocar permiso mientras espera impide mover; estructura sola tampoco autoriza', async () => {
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = request(
      base() + '/' + assignment.id,
      'PATCH',
      edit(assignment, { unitId: privateUnit.id }),
      editor,
    );
    try {
      let waiting = false;
      for (let n = 0; n < 100; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      assert.ok(waiting);
      await owner.query(
        "UPDATE auluniva.teaching_grants SET capabilities=ARRAY['course:read','course:structure']::text[] WHERE id=$1",
        [grant.id],
      );
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    assert.equal((await pending).status, 403);
    assert.equal((await request(base() + '/unit-options', 'GET', undefined, editor)).status, 403);
    const { AssignmentsService } =
      await import('../dist/modules/assignments/assignments.service.js');
    await assert.rejects(
      app.get(AssignmentsService).unitOptions(editor.split('=')[1], course.id, null),
      (e) => e.getStatus() === 403,
    );
  });
  test('reinicio conserva vínculo; matrícula revocada pierde lectura', async () => {
    await app.close();
    await start();
    const stored = (
      await owner.query('SELECT unit_id FROM auluniva.course_assignments WHERE id=$1', [
        assignment.id,
      ])
    ).rows[0];
    assert.equal(stored.unit_id, assignment.unit?.id ?? null);
    assert.equal((await request(base(), 'GET', undefined, student)).status, 200);
    await owner.query('UPDATE auluniva.course_enrollments SET active=false WHERE course_id=$1', [
      course.id,
    ]);
    assert.equal((await request(base(), 'GET', undefined, student)).status, 404);
    assert.equal(
      (await request(base() + '?unitId=' + one.id, 'GET', undefined, student)).status,
      404,
    );
  });
});
