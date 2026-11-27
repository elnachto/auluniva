import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Cursos y vista previa con PostgreSQL aislado', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000';
  const credentials = {
    name: 'Cuenta aislada',
    email: 'courses@example.test',
    password: 'Cursos reales con permisos explícitos 2026!',
  };
  const input = {
    name: 'Introducción a la investigación',
    code: 'investigacion-01',
    description: 'Un espacio para aprender.\nSin actividades todavía.',
  };
  const hash = (value) => createHash('sha256').update(value).digest('hex');
  let maintenance,
    owner,
    runtime,
    app,
    AppModule,
    origin,
    cookie,
    activeId,
    userId,
    foreignId,
    foreignCourseId,
    courseId,
    course,
    created = false;
  const request = (path = 'courses', method = 'GET', body, headers = {}) =>
    fetch(`${origin}/api/v1/${path}`, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  async function start() {
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  }
  const ownPaths = () => [
    'courses',
    'courses/overview',
    'courses/' + courseId,
    'courses/' + courseId + '/student-preview',
  ];
  before(async () => {
    const ownerUrl = new URL(
      parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL,
    );
    const runtimeUrl = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ownerUrl.href });
    await maintenance.connect();
    assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ownerUrl.pathname, '/' + databaseName);
    await maintenance.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    ownerUrl.pathname = runtimeUrl.pathname = '/' + databaseName;
    await migrate(ownerUrl.href);
    owner = new Client({ connectionString: ownerUrl.href });
    runtime = new Client({ connectionString: runtimeUrl.href });
    await owner.connect();
    await runtime.connect();
    Object.assign(process.env, {
      DATABASE_URL: runtimeUrl.href,
      SETUP_TOKEN: setupKey,
      WEB_ORIGIN: webOrigin,
      NODE_ENV: 'test',
    });
    ({ AppModule } = await import('../dist/app.module.js'));
    await start();
    assert.equal(
      (
        await request(
          'installation/institution',
          'POST',
          { name: 'Institución aislada', code: 'courses-test' },
          { Authorization: `Bearer ${setupKey}` },
        )
      ).status,
      201,
    );
    assert.equal(
      (
        await request('identity/administrator', 'POST', credentials, {
          Authorization: `Bearer ${setupKey}`,
        })
      ).status,
      201,
    );
    const login = await request('identity/login', 'POST', {
      email: credentials.email,
      password: credentials.password,
    });
    assert.equal(login.status, 200);
    cookie = login.headers.get('set-cookie').split(';')[0];
    const session = await (await request('identity/session')).json();
    activeId = session.institution.id;
    userId = session.user.id;
    foreignId = (
      await owner.query(
        "INSERT INTO auluniva.institutions (name, code) VALUES ('Otra aislada', 'foreign') RETURNING id",
      )
    ).rows[0].id;
    foreignCourseId = (
      await owner.query(
        "INSERT INTO auluniva.courses (institution_id, name, code) VALUES ($1, 'Curso privado ajeno', $2) RETURNING id",
        [foreignId, input.code],
      )
    ).rows[0].id;
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });

  test('sin sesión no se lista, lee, previsualiza o crea, aunque se afirme un rol', async () => {
    for (const headers of [
      { Cookie: '' },
      {
        Cookie: 'auluniva_session=' + randomBytes(32).toString('base64url'),
        'X-Role': 'administrator',
      },
    ]) {
      for (const [path, method, body] of [
        ['courses', 'GET'],
        ['courses/' + foreignCourseId, 'GET'],
        ['courses/' + foreignCourseId + '/student-preview', 'GET'],
        ['courses', 'POST', input],
      ]) {
        const response = await request(path, method, body, headers);
        assert.equal(response.status, 401);
        assert.match(response.headers.get('cache-control'), /no-store/);
        assert.doesNotMatch(
          await response.text(),
          /Curso privado|password_hash|token_hash|courses@example/,
        );
      }
    }
  });
  test('política explícita: la vista previa no otorga otros permisos o rol estudiante', async () => {
    const { permits } = await import('../dist/modules/identity/access.policy.js');
    for (const permission of ['course:read', 'course:create', 'course:preview']) {
      assert.equal(permits('administrator', permission), true);
      assert.equal(permits('student', permission), false);
    }
    assert.equal(permits('administrator', 'grades:write'), false);
    assert.equal(permits('administrator', 'course:delete'), false);
  });
  test('CSRF y asignación de institución, actor, rol o publicación se rechazan', async () => {
    for (const headers of [
      { Origin: 'https://ajena.example' },
      { Origin: '' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request('courses', 'POST', input, headers)).status, 403);
    for (const field of [
      'institutionId',
      'institution_id',
      'userId',
      'actorId',
      'role',
      'id',
      'createdAt',
      'published',
      'teacherId',
    ])
      assert.equal(
        (await request('courses', 'POST', { ...input, [field]: foreignId })).status,
        400,
      );
    assert.equal((await request('courses?role=student', 'POST', input)).status, 400);
  });
  test('valida nombres, códigos, controles, longitud y forma de petición', async () => {
    const bad = [
      [],
      {},
      { ...input, description: undefined },
      { ...input, description: 123 },
      { ...input, name: 'x'.repeat(161) },
      { ...input, code: '../privado' },
      { ...input, name: 'Mal\u0000nombre' },
      { ...input, name: 'Mal\u202enombre' },
      { ...input, description: 'Mal\u0000texto' },
      { ...input, description: 'x'.repeat(4001) },
    ];
    for (const body of bad) assert.equal((await request('courses', 'POST', body)).status, 400);
    for (const path of [
      'courses/not-a-uuid',
      'courses/not-a-uuid/student-preview',
      'courses?after=invalid',
      'courses?after=' + randomUUID() + '&after=' + randomUUID(),
    ])
      assert.equal((await request(path)).status, 400);
  });
  test('crea un curso real y un evento atómicos, con alcance y actor del servidor', async () => {
    const response = await request('courses', 'POST', { ...input, code: '  INVESTIGACION-01  ' });
    assert.equal(response.status, 201);
    course = (await response.json()).course;
    courseId = course.id;
    assert.deepEqual(Object.keys(course).sort(), [
      'code',
      'createdAt',
      'description',
      'id',
      'name',
      'periodId',
      'periodName',
      'permissions',
      'subjectId',
      'subjectName',
      'updatedAt',
      'version',
    ]);
    assert.equal(course.subjectId, null);
    assert.equal(course.periodId, null);
    assert.equal(course.code, input.code);
    assert.equal(course.description, input.description);
    const events = await owner.query(
      'SELECT institution_id, actor_user_id, course_id, action FROM auluniva.course_events',
    );
    assert.deepEqual(events.rows, [
      {
        institution_id: activeId,
        actor_user_id: userId,
        course_id: courseId,
        action: 'course.created',
      },
    ]);
    const page = await (await request()).json();
    assert.deepEqual(page, { courses: [course], nextCursor: null });
    await app.close();
    await start();
    assert.deepEqual((await (await request('courses/' + courseId)).json()).course, course);
  });
  test('vista previa devuelve el mismo contenido y conserva la sesión administradora', async () => {
    const response = await request('courses/' + courseId + '/student-preview');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.deepEqual(await response.json(), { course, view: 'student-preview' });
    assert.equal((await (await request('identity/session')).json()).role, 'administrator');
    assert.equal(
      (await request('courses/' + courseId + '/student-preview?role=administrator')).status,
      400,
    );
    assert.equal(
      (await request('courses/' + courseId + '/student-preview', 'POST', input)).status,
      404,
    );
  });
  test('curso ajeno o inexistente responde igual tanto en detalle como en vista previa', async () => {
    for (const suffix of ['', '/student-preview']) {
      const foreign = await request('courses/' + foreignCourseId + suffix),
        missing = await request('courses/' + randomUUID() + suffix);
      assert.equal(foreign.status, 404);
      assert.equal(missing.status, 404);
      assert.deepEqual(await foreign.json(), await missing.json());
    }
    assert.equal((await request('courses?institutionId=' + foreignId)).status, 400);
    assert.equal(
      (await request('courses/' + courseId + '?institutionId=' + foreignId)).status,
      400,
    );
  });
  test('sesión legítima de otra institución tampoco entra en esta instalación', async () => {
    await owner.query(
      "INSERT INTO auluniva.institution_memberships (institution_id, user_id, role) VALUES ($1, $2, 'administrator')",
      [foreignId, userId],
    );
    const token = randomBytes(32).toString('base64url');
    await owner.query(
      "INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, expires_at) VALUES ($1, $2, $3, now() + interval '1 hour')",
      [hash(token), foreignId, userId],
    );
    for (const path of ownPaths())
      assert.equal(
        (await request(path, 'GET', undefined, { Cookie: 'auluniva_session=' + token })).status,
        401,
      );
    assert.equal(
      (await request('courses', 'POST', input, { Cookie: 'auluniva_session=' + token })).status,
      401,
    );
  });
  test('código único institucional y concurrencia impiden cursos y eventos duplicados', async () => {
    assert.equal((await request('courses', 'POST', input)).status, 409);
    const responses = await Promise.all([
      request('courses', 'POST', { ...input, code: 'concurrent' }),
      request('courses', 'POST', { ...input, code: 'concurrent' }),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.course_events')).rows[0].n,
      2,
    );
  });
  test('fallo del evento revierte el curso y no expone errores SQL', async () => {
    await owner.query('REVOKE INSERT ON auluniva.course_events FROM auluniva_app');
    try {
      const response = await request('courses', 'POST', { ...input, code: 'rollback' });
      assert.equal(response.status, 503);
      assert.doesNotMatch(
        await response.text(),
        /permission denied|auluniva_app|INSERT INTO|course_events/,
      );
      assert.equal(
        (
          await owner.query(
            "SELECT count(*)::int AS n FROM auluniva.courses WHERE code = 'rollback'",
          )
        ).rows[0].n,
        0,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.course_events TO auluniva_app');
    }
  });
  test('privilegios SQL limitados y relaciones cruzadas protegidas', async () => {
    for (const sql of [
      'UPDATE auluniva.courses SET code = code',
      'DELETE FROM auluniva.courses',
      'SELECT * FROM auluniva.course_events',
      "UPDATE auluniva.course_events SET action = 'course.created'",
      'DELETE FROM auluniva.course_events',
    ])
      await assert.rejects(runtime.query(sql), { code: '42501' });
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.course_events (institution_id, actor_user_id, course_id, action) VALUES ($1, $2, $3, 'course.created')",
        [activeId, userId, foreignCourseId],
      ),
      { code: '23503' },
    );
    assert.equal((await request('courses/' + courseId, 'PATCH', input)).status, 400);
    for (const method of ['PUT', 'DELETE'])
      assert.equal((await request('courses/' + courseId, method, input)).status, 404);
  });
  test('texto Unicode y marcado se guardan literalmente; paginación no incluye cursos ajenos', async () => {
    const literal = {
      name: "پژوهش‌ جهانی O'Hara",
      code: 'unicode',
      description: '<script>alert(1)</script>\n<b>Texto literal</b>',
    };
    const response = await request('courses', 'POST', literal);
    assert.equal(response.status, 201);
    assert.equal((await response.json()).course.description, literal.description);
    for (let i = 0; i < 22; i++)
      await owner.query(
        "INSERT INTO auluniva.courses (institution_id, name, code) VALUES ($1, 'Paginado', $2)",
        [activeId, 'page-' + i],
      );
    let cursor = null;
    const ids = [];
    do {
      const page = await (await request('courses' + (cursor ? '?after=' + cursor : ''))).json();
      assert.ok(page.courses.length <= 20);
      ids.push(...page.courses.map((item) => item.id));
      cursor = page.nextCursor;
    } while (cursor);
    assert.equal(ids.length, 25);
    assert.equal(new Set(ids).size, 25);
    assert.equal(ids.includes(foreignCourseId), false);
  });
  test('inicio valida consultas; búsqueda literal, orden estable y paginación sin cursos ajenos', async () => {
    assert.equal((await request('courses/overview', 'GET', undefined, { Cookie: '' })).status, 401);
    for (const query of [
      'role=administrator',
      'q=x&q=y',
      'sort=created',
      'favorites=bad',
      'after=bad',
      'q=' + encodeURIComponent('x'.repeat(121)),
      'favorites=' + Array(101).fill(courseId).join(','),
    ])
      assert.equal((await request('courses/overview?' + query)).status, 400);
    const all = [];
    let after = null;
    let total;
    do {
      const result = await (
        await request('courses/overview?sort=name' + (after ? '&after=' + after : ''))
      ).json();
      assert.ok(result.courses.length <= 20);
      total = result.total;
      all.push(...result.courses);
      after = result.nextCursor;
    } while (after);
    assert.equal(all.length, total);
    assert.equal(new Set(all.map((c) => c.id)).size, total);
    assert.ok(!all.some((c) => c.id === foreignCourseId));
    const expected = (
      await owner.query(
        'SELECT id FROM auluniva.courses WHERE institution_id=$1 ORDER BY lower(name),id',
        [activeId],
      )
    ).rows.map((r) => r.id);
    assert.deepEqual(
      all.map((c) => c.id),
      expected,
    );
    assert.deepEqual((await (await request('courses/overview?q=%25')).json()).courses, []);
    assert.deepEqual((await (await request('courses/overview?favorites=')).json()).courses, []);
    const byCode = await (await request('courses/overview?sort=code&q=INVESTIGACION')).json();
    assert.equal(byCode.total, 1);
    assert.equal(byCode.courses[0].id, courseId);
  });
  test('fallo de lectura es error y no se disfraza como lista vacía', async () => {
    await owner.query('REVOKE SELECT ON auluniva.courses FROM auluniva_app');
    try {
      for (const path of ownPaths()) {
        const response = await request(path);
        assert.equal(response.status, 503);
        assert.doesNotMatch(
          await response.text(),
          /permission denied|auluniva_app|SELECT|courses@example/,
        );
      }
    } finally {
      await owner.query('GRANT SELECT ON auluniva.courses TO auluniva_app');
    }
  });
  test('caducidad y pérdida de rol bloquean todos los accesos al curso', async () => {
    const expired = randomBytes(32).toString('base64url');
    await owner.query(
      "INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, created_at, expires_at) VALUES ($1, $2, $3, now() - interval '2 days', now() - interval '1 day')",
      [hash(expired), activeId, userId],
    );
    for (const path of ownPaths())
      assert.equal(
        (await request(path, 'GET', undefined, { Cookie: 'auluniva_session=' + expired })).status,
        401,
      );
    assert.equal(
      (await request('courses', 'POST', input, { Cookie: 'auluniva_session=' + expired })).status,
      401,
    );
    await owner.query(
      'ALTER TABLE auluniva.institution_memberships DROP CONSTRAINT institution_memberships_role_check',
    );
    await owner.query(
      "UPDATE auluniva.institution_memberships SET role = 'student' WHERE institution_id = $1 AND user_id = $2",
      [activeId, userId],
    );
    try {
      for (const path of ownPaths()) assert.equal((await request(path)).status, 401);
      assert.equal((await request('courses', 'POST', input)).status, 401);
    } finally {
      await owner.query(
        "UPDATE auluniva.institution_memberships SET role = 'administrator' WHERE institution_id = $1 AND user_id = $2",
        [activeId, userId],
      );
    }
  });
  test('cierre revoca lecturas, preview y creación, también en el servicio directo', async () => {
    const { CoursesService } = await import('../dist/modules/courses/courses.service.js');
    assert.equal((await request('identity/logout', 'POST', {})).status, 200);
    for (const path of ownPaths()) assert.equal((await request(path)).status, 401);
    assert.equal((await request('courses', 'POST', input)).status, 401);
    await assert.rejects(
      app.get(CoursesService).create(cookie.split('=')[1], { ...input, code: 'direct' }),
      (error) => error.getStatus() === 401,
    );
  });
});
