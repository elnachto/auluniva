import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';
describe('Estructura modular y unidades', { concurrency: false }, () => {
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
    student;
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
  const base = (c = course) => 'courses/' + c.id;
  const doc = () => ({
    schemaVersion: 1,
    blocks: ['overview', 'announcements', 'units', 'assignments'].map((key) => ({
      key,
      label: '',
      enabled: true,
    })),
    unitView: 'cards',
    version: 0,
  });
  const unitEdit = (r, changes = {}) => ({
    title: r.title,
    content: r.content,
    state: r.state,
    version: r.version,
    ...changes,
  });
  const input = {
    title: 'A real learning unit',
    content: 'Questions, ideas and connections.',
    state: 'draft',
  };
  let layout, one, two;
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
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  test('gestionar estructura es explícito; no se hereda de presentación o anuncios', async () => {
    for (const auth of [editor, reader.cookie, student]) {
      assert.equal((await request(base() + '/structure', 'PATCH', doc(), auth)).status, 403);
      assert.equal((await request(base() + '/units', 'POST', input, auth)).status, 403);
    }
    assert.equal((await request(base() + '/structure', 'GET', undefined, '')).status, 401);
    assert.equal(
      (await request(base() + '/structure', 'PATCH', doc(), admin, { Origin: 'https://evil.test' }))
        .status,
      403,
    );
    assert.equal(
      (await request(base() + '/units', 'POST', input, admin, { 'X-Auluniva-Client': '' })).status,
      403,
    );
    await changeGrant(['course:read', 'course:update', 'announcement:manage', 'course:structure']);
  });
  test('defaults sin escritura, esquema limitado y contenido institucional literal', async () => {
    const r = await request(base() + '/structure', 'GET', undefined, student);
    assert.match(r.headers.get('cache-control'), /no-store/);
    const d = (await json(r, 200)).layout;
    assert.equal(d.version, 0);
    assert.equal(d.updatedAt, null);
    assert.equal((await owner.query('SELECT 1 FROM auluniva.course_layouts')).rowCount, 0);
    for (const extra of [
      { schemaVersion: 2 },
      { unitView: 'html' },
      { blocks: [] },
      { blocks: doc().blocks.map((b) => ({ ...b, enabled: false })) },
      { blocks: [...doc().blocks, doc().blocks[0]] },
      { blocks: doc().blocks.map((b) => ({ ...b, role: 'administrator' })) },
      { css: 'body{}' },
      { permissions: ['course:update'] },
      { version: -1 },
    ])
      assert.equal(
        (await request(base() + '/structure', 'PATCH', { ...doc(), ...extra }, editor)).status,
        400,
      );
    for (const label of [' bad', 'x'.repeat(61), 'bad\n', 'bad\u202e']) {
      const d = doc();
      d.blocks[0].label = label;
      assert.equal((await request(base() + '/structure', 'PATCH', d, editor)).status, 400);
    }
    assert.equal((await request(base() + '/structure?after=' + course.id)).status, 400);
  });
  test('guardados concurrentes no sobrescriben; etiqueta, orden y vista persistentes', async () => {
    const d = doc();
    d.blocks.reverse();
    d.blocks[0].label = 'Actividades 世界';
    d.unitView = 'list';
    const results = await Promise.all([
      request(base() + '/structure', 'PATCH', d, editor),
      request(base() + '/structure', 'PATCH', d, editor),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    layout = (await json(await request(base() + '/structure'), 200)).layout;
    assert.equal(layout.version, 1);
    assert.equal(layout.blocks[0].key, 'assignments');
    assert.equal(layout.blocks[0].label, 'Actividades 世界');
    assert.equal(layout.unitView, 'list');
    assert.doesNotMatch(JSON.stringify(layout), /institutionId|actor|email/);
    assert.equal((await request(base() + '/structure', 'PATCH', d, editor)).status, 409);
  });
  test('unidades reales con borrador/publicación y lectura filtrada aun con sección oculta', async () => {
    for (const extra of [
      { title: 'x' },
      { content: '' },
      { content: 'x'.repeat(8001) },
      { content: 'bad\u0000' },
      { state: 'archived' },
      { state: 'unknown' },
      { courseId: otherCourse.id },
      { permissions: ['course:update'] },
    ])
      assert.equal(
        (await request(base() + '/units', 'POST', { ...input, ...extra }, editor)).status,
        400,
      );
    one = (
      await json(
        await request(
          base() + '/units',
          'POST',
          { ...input, content: '世界\n<script>literal</script>' },
          editor,
        ),
        201,
      )
    ).unit;
    two = (
      await json(
        await request(
          base() + '/units',
          'POST',
          { ...input, title: 'Published unit', state: 'published' },
          editor,
        ),
        201,
      )
    ).unit;
    assert.equal(one.state, 'draft');
    assert.equal(one.content, '世界\n<script>literal</script>');
    assert.equal(
      (await json(await request(base() + '/units', 'GET', undefined, student), 200)).units.length,
      1,
    );
    assert.equal(
      (
        await json(
          await request(base() + '/units?publishedOnly=true', 'GET', undefined, editor),
          200,
        )
      ).units[0].id,
      two.id,
    );
    const { updatedAt, ...d } = layout;
    d.blocks = d.blocks.map((b) => (b.key === 'units' ? { ...b, enabled: false } : b));
    layout = (await json(await request(base() + '/structure', 'PATCH', d, editor), 200)).layout;
    const read = await json(await request(base() + '/units', 'GET', undefined, student), 200);
    assert.equal(read.units[0].id, two.id);
    assert.equal(read.units[0].canMoveUp, false);
    assert.equal(read.units[0].canMoveDown, false);
    assert.equal('position' in read.units[0], false);
  });
  test('ámbito de objeto/institución, estados y versiones al editar', async () => {
    for (const c of [otherCourse, foreignCourse, { id: randomUUID() }])
      assert.equal((await request(base(c) + '/units', 'POST', input, editor)).status, 404);
    assert.equal(
      (await request(base(otherCourse) + '/structure', 'PATCH', doc(), editor)).status,
      404,
    );
    assert.equal(
      (await request(base(foreignCourse) + '/units', 'GET', undefined, editor)).status,
      404,
    );
    assert.equal(
      (await request(base() + '/units/' + one.id, 'PATCH', unitEdit(one), student)).status,
      403,
    );
    assert.equal(
      (await request(base(otherCourse) + '/units/' + one.id, 'PATCH', unitEdit(one))).status,
      404,
    );
    one = (
      await json(
        await request(
          base() + '/units/' + one.id,
          'PATCH',
          unitEdit(one, { state: 'published' }),
          editor,
        ),
        200,
      )
    ).unit;
    assert.equal(
      (await json(await request(base() + '/units', 'GET', undefined, student), 200)).units.length,
      2,
    );
    one = (
      await json(
        await request(
          base() + '/units/' + one.id,
          'PATCH',
          unitEdit(one, { state: 'archived' }),
          editor,
        ),
        200,
      )
    ).unit;
    assert.equal(
      (await json(await request(base() + '/units', 'GET', undefined, student), 200)).units.length,
      1,
    );
    assert.equal(
      (await request(base() + '/units/' + one.id, 'PATCH', unitEdit(one, { version: 1 }), editor))
        .status,
      409,
    );
    for (const q of ['?after=bad', '?publishedOnly=false', '?role=administrator'])
      assert.equal((await request(base() + '/units' + q)).status, 400);
  });
  test('paginación por orden filtra borradores y curso ajeno antes de límite20', async () => {
    for (let n = 0; n < 23; n++)
      await json(
        await request(
          base() + '/units',
          'POST',
          { ...input, title: 'Ordered ' + n, state: n === 1 ? 'draft' : 'published' },
          editor,
        ),
        201,
      );
    const r = await json(await request(base() + '/units', 'GET', undefined, student), 200);
    assert.equal(r.units.length, 20);
    assert.ok(r.nextCursor);
    const next = await json(
      await request(base() + '/units?after=' + r.nextCursor, 'GET', undefined, student),
      200,
    );
    assert.equal(next.units.length, 3);
    assert.equal(new Set([...r.units, ...next.units].map((a) => a.id)).size, 23);
    assert.equal(
      (await json(await request(base() + '/units?after=' + one.id, 'GET', undefined, student), 200))
        .units.length,
      0,
    );
    assert.equal(
      (
        await json(
          await request(base() + '/units?after=' + randomUUID(), 'GET', undefined, student),
          200,
        )
      ).units.length,
      0,
    );
  });
  test('mover conserva UUID, cambia versiones de vecinos y rechaza movimientos obsoletos', async () => {
    const before = (await json(await request(base() + '/units', 'GET', undefined, editor), 200))
      .units;
    const results = await Promise.all([
      request(
        base() + '/units/' + two.id + '/move',
        'POST',
        { direction: 'up', version: two.version },
        editor,
      ),
      request(
        base() + '/units/' + two.id + '/move',
        'POST',
        { direction: 'up', version: two.version },
        editor,
      ),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const after = (await json(await request(base() + '/units', 'GET', undefined, editor), 200))
      .units;
    assert.equal(after[0].id, two.id);
    assert.equal(after[1].id, one.id);
    assert.equal(after[0].version, before[1].version + 1);
    assert.equal(after[1].version, before[0].version + 1);
    two = after[0];
    one = after[1];
    assert.equal(
      (
        await request(
          base() + '/units/' + two.id + '/move',
          'POST',
          { direction: 'up', version: two.version },
          editor,
        )
      ).status,
      409,
    );
    for (const extra of [
      { direction: 'left' },
      { direction: 'down', position: 999 },
      { direction: 'down', version: 0 },
    ])
      assert.equal(
        (
          await request(
            base() + '/units/' + two.id + '/move',
            'POST',
            { version: two.version, ...extra },
            editor,
          )
        ).status,
        400,
      );
  });
  test('SQL limitado, eventos sin contenido y rollback de layout/vecinos/creación', async () => {
    for (const sql of [
      'DELETE FROM auluniva.course_units',
      'UPDATE auluniva.course_units SET course_id=course_id',
      'UPDATE auluniva.course_layouts SET course_id=course_id',
      'SELECT * FROM auluniva.course_structure_events',
    ])
      await assert.rejects(runtime.query(sql), (e) => e.code === '42501');
    assert.doesNotMatch(
      JSON.stringify(
        (await owner.query('SELECT changes FROM auluniva.course_structure_events')).rows,
      ),
      /literal|script|email|token|世界/,
    );
    await owner.query(
      "CREATE FUNCTION auluniva.reject_structure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'reject test'; END; $$",
    );
    await owner.query(
      'CREATE TRIGGER reject_structure BEFORE INSERT ON auluniva.course_structure_events FOR EACH ROW EXECUTE FUNCTION auluniva.reject_structure()',
    );
    try {
      const before = (
        await owner.query('SELECT id,position,version FROM auluniva.course_units ORDER BY position')
      ).rows;
      assert.equal(
        (
          await request(
            base() + '/units/' + two.id + '/move',
            'POST',
            { direction: 'down', version: two.version },
            editor,
          )
        ).status,
        503,
      );
      assert.deepEqual(
        (
          await owner.query(
            'SELECT id,position,version FROM auluniva.course_units ORDER BY position',
          )
        ).rows,
        before,
      );
      assert.equal((await request(base() + '/units', 'POST', input, editor)).status, 503);
      assert.equal(
        (await owner.query('SELECT count(*) FROM auluniva.course_units')).rows[0].count,
        String(before.length),
      );
      const { updatedAt, ...d } = layout;
      assert.equal((await request(base() + '/structure', 'PATCH', d, editor)).status, 503);
      assert.equal(
        (await json(await request(base() + '/structure'), 200)).layout.version,
        layout.version,
      );
    } finally {
      await owner.query('DROP TRIGGER reject_structure ON auluniva.course_structure_events');
      await owner.query('DROP FUNCTION auluniva.reject_structure()');
    }
    await assert.rejects(
      owner.query(
        'INSERT INTO auluniva.course_units(institution_id,course_id,title,content,position) VALUES($1,$2,$3,$4,100)',
        [institution, foreignCourse.id, 'Foreign', 'Private'],
      ),
      (e) => e.code === '23503',
    );
  });
  test('revocación mientras configuración espera bloqueo impide guardar', async () => {
    const locker = new Client(owner.connectionParameters);
    await locker.connect();
    try {
      await locker.query('BEGIN');
      await locker.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      const { updatedAt, ...d } = layout;
      const pending = request(base() + '/structure', 'PATCH', d, editor);
      let blocked = false;
      for (let n = 0; n < 100; n++) {
        blocked =
          (await locker.query("SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted"))
            .rowCount > 0;
        if (blocked) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      assert.ok(blocked);
      await locker.query(
        "UPDATE auluniva.teaching_grants SET capabilities=ARRAY['course:read','course:update']::text[] WHERE id=$1",
        [grant.id],
      );
      await locker.query('COMMIT');
      assert.equal((await pending).status, 403);
      assert.equal(
        (await json(await request(base() + '/structure'), 200)).layout.version,
        layout.version,
      );
    } finally {
      await locker.query('ROLLBACK');
      await locker.end();
    }
  });
  test('servicio directo no evita permisos; reiniciar conserva estructura, unidades y sesión', async () => {
    const { CourseStructureService } =
      await import('../dist/modules/course-structure/course-structure.service.js');
    await assert.rejects(
      app.get(CourseStructureService).createUnit(editor.split('=')[1], course.id, input),
      (e) => e.getStatus() === 403,
    );
    await app.close();
    await start();
    assert.equal(
      (await json(await request(base() + '/structure', 'GET', undefined, student), 200)).layout
        .version,
      layout.version,
    );
    assert.equal(
      (await json(await request(base() + '/units', 'GET', undefined, student), 200)).units[0].id,
      two.id,
    );
    await owner.query(
      "UPDATE auluniva.sessions SET created_at=now()-interval '9 hours',expires_at=now()-interval '1 second' WHERE token_hash=$1",
      [createHash('sha256').update(student.split('=')[1]).digest('hex')],
    );
    assert.equal((await request(base() + '/units', 'GET', undefined, student)).status, 401);
  });
  test('HTML de unidad se limpia y requiere permiso de estructura', async () => {
    const data = {
      title: 'Rich unit',
      content: '<p onmouseover="x()">Safe <strong>unit</strong></p>',
      state: 'published',
      format: 'html',
    };
    assert.equal((await request(base() + '/units', 'POST', data, '')).status, 401);
    assert.equal((await request(base() + '/units', 'POST', data, reader.cookie)).status, 403);
    const row = (await json(await request(base() + '/units', 'POST', data), 201)).unit;
    assert.equal(row.content, '<p>Safe <strong>unit</strong></p>');
    assert.equal(row.format, 'html');
    const stored = (
      await owner.query('SELECT content,content_format FROM auluniva.course_units WHERE id=$1', [
        row.id,
      ])
    ).rows[0];
    assert.equal(stored.content, row.content);
    assert.equal(stored.content_format, 'html');
  });
});
const input = {
  title: 'Una pregunta para investigar',
  instructions: 'Describe una idea con tus propias palabras.',
  dueDate: null,
  state: 'draft',
};
