import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';
const digest = (v) => createHash('sha256').update(v).digest('hex');
describe('Acceso docente y permisos por curso', { concurrency: false }, () => {
  const databaseName = 'auluniva_test_' + randomBytes(6).toString('hex'),
    password = 'Una cuenta docente de prueba 2026!',
    setupKey = randomBytes(32).toString('base64url'),
    webOrigin = 'http://127.0.0.1:3000';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    created = false,
    admin,
    staff,
    institution,
    unit,
    teacher,
    second,
    pending,
    account,
    otherAccount,
    cookie,
    otherCookie,
    course,
    hidden,
    grant,
    readGrant,
    foreignCourse,
    foreignTeacher;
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
  const start = async () => {
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  };
  const createCourse = async (code) =>
    (
      await json(
        await request('courses', 'POST', { name: 'Course ' + code, code, description: 'Original' }),
        201,
      )
    ).course;
  const update = (r, changes = {}) => ({
    name: r.name,
    description: r.description,
    version: r.version,
    ...changes,
  });
  const grantEdit = (r, changes = {}) => ({
    capabilities: r.capabilities,
    active: r.active,
    version: r.version,
    ...changes,
  });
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
        { name: 'Teaching test', code: 'teaching-test' },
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
    unit = (
      await json(
        await request('organization/units', 'POST', {
          name: 'Team',
          code: 'team',
          kind: 'Area',
          parentId: null,
        }),
        201,
      )
    ).unit;
    const invite = await json(
      await request('responsibilities', 'POST', {
        unitId: unit.id,
        title: 'Director',
        name: 'Director',
        email: 'director@example.test',
        capabilities: ['organization:read', 'teacher:read', 'teacher:manage'],
        includeDescendants: true,
      }),
      201,
    );
    await json(
      await request(
        'responsibilities/activate',
        'POST',
        { token: invite.invitation.token, password },
        '',
      ),
      200,
    );
    staff = await login('director@example.test');
    const teach = async (name) =>
      (
        await json(
          await request('teachers', 'POST', {
            name,
            unitId: unit.id,
            email: null,
            category: 'Full time',
          }),
          201,
        )
      ).teacher;
    teacher = await teach('Research teacher');
    second = await teach('Read only teacher');
    pending = await teach('Pending teacher');
    for (const [t, email] of [
      [teacher, 'teacher@example.test'],
      [second, 'readonly@example.test'],
    ]) {
      const r = await json(
        await request('teaching/accounts', 'POST', { teacherId: t.id, email }),
        201,
      );
      await json(
        await request('teaching/activate', 'POST', { token: r.invitation.token, password }, ''),
        200,
      );
      if (t === teacher) account = r.account;
      else otherAccount = r.account;
    }
    cookie = await login('teacher@example.test');
    otherCookie = await login('readonly@example.test');
    course = await createCourse('research');
    hidden = await createCourse('secret-course');
    const fi = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-teaching') RETURNING id",
      )
    ).rows[0].id;
    const fu = (
      await owner.query(
        "INSERT INTO auluniva.organizational_units(institution_id,name,code,kind) VALUES($1,'Private area','private','Area') RETURNING id",
        [fi],
      )
    ).rows[0].id;
    foreignTeacher = (
      await owner.query(
        "INSERT INTO auluniva.teachers(institution_id,unit_id,name) VALUES($1,$2,'Private teacher') RETURNING id",
        [fi, fu],
      )
    ).rows[0].id;
    foreignCourse = (
      await owner.query(
        "INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,'Private course','private') RETURNING id",
        [fi],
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
  test('permiso de sector no concede gestión de cuentas/cursos; CSRF y cuerpos estrictos', async () => {
    for (const auth of [staff, cookie]) {
      for (const path of ['teaching/accounts', 'teaching/grants?courseId=' + course.id])
        assert.equal((await request(path, 'GET', undefined, auth)).status, 403);
      assert.equal(
        (
          await request(
            'teaching/accounts',
            'POST',
            { teacherId: pending.id, email: 'new@example.test' },
            auth,
          )
        ).status,
        403,
      );
      assert.equal(
        (await request('courses', 'POST', { name: 'Bad', code: 'bad', description: '' }, auth))
          .status,
        403,
      );
    }
    assert.equal((await request('teaching/accounts', 'GET', undefined, '')).status, 401);
    for (const changes of [
      { role: 'administrator' },
      { institutionId: institution },
      { teacherId: 'bad' },
      { email: 'bad' },
    ])
      assert.equal(
        (
          await request('teaching/accounts', 'POST', {
            teacherId: pending.id,
            email: 'pending@example.test',
            ...changes,
          })
        ).status,
        400,
      );
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (
          await request(
            'teaching/accounts',
            'POST',
            { teacherId: pending.id, email: 'pending@example.test' },
            admin,
            headers,
          )
        ).status,
        403,
      );
    assert.equal(
      (
        await request('teaching/grants', 'POST', {
          accountId: account.id,
          courseId: course.id,
          capabilities: ['course:read', 'course:create'],
        })
      ).status,
      400,
    );
  });
  test('invitación explícita, hash, reemisión, activación única y vencimiento genérico', async () => {
    const r = await json(
      await request('teaching/accounts', 'POST', {
        teacherId: pending.id,
        email: 'pending@example.test',
      }),
      201,
    );
    assert.equal(
      (await request('identity/login', 'POST', { email: 'pending@example.test', password }, ''))
        .status,
      401,
    );
    const saved = (
      await owner.query(
        'SELECT token_hash FROM auluniva.teaching_invitations WHERE account_id=$1',
        [r.account.id],
      )
    ).rows[0];
    assert.equal(saved.token_hash, digest(r.invitation.token));
    assert.notEqual(saved.token_hash, r.invitation.token);
    const pendingGrant = await json(
      await request('teaching/grants', 'POST', {
        accountId: r.account.id,
        courseId: course.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    assert.equal(pendingGrant.grant.effective, false);
    assert.equal(pendingGrant.grant.pending, true);
    const rotated = await json(
      await request('teaching/accounts/' + r.account.id + '/invitation', 'POST', {
        version: r.account.version,
      }),
      200,
    );
    const old = await request(
      'teaching/activate',
      'POST',
      { token: r.invitation.token, password },
      '',
    );
    const oldBody = await json(old, 400);
    await owner.query(
      "UPDATE auluniva.teaching_invitations SET expires_at=now()-interval '1 second' WHERE account_id=$1",
      [r.account.id],
    );
    const expired = await request(
      'teaching/activate',
      'POST',
      { token: rotated.invitation.token, password },
      '',
    );
    assert.deepEqual(await json(expired, 400), oldBody);
    const last = await json(
      await request('teaching/accounts/' + r.account.id + '/invitation', 'POST', {
        version: rotated.account.version,
      }),
      200,
    );
    const outcomes = await Promise.all([
      request('teaching/activate', 'POST', { token: last.invitation.token, password }, ''),
      request('teaching/activate', 'POST', { token: last.invitation.token, password }, ''),
    ]);
    assert.deepEqual(outcomes.map((r) => r.status).sort(), [200, 400]);
    assert.equal(
      (
        await request('teaching/accounts/' + r.account.id + '/invitation', 'POST', {
          version: last.account.version,
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await request('teaching/accounts', 'POST', {
          teacherId: pending.id,
          email: 'another@example.test',
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await owner.query(
          "SELECT count(*)::int AS n FROM auluniva.users WHERE email='another@example.test'",
        )
      ).rows[0].n,
      0,
    );
  });
  test('listado sin acceso implícito; referencias ajenas y ausentes equivalentes', async () => {
    assert.deepEqual(
      (await json(await request('courses', 'GET', undefined, cookie), 200)).courses,
      [],
    );
    for (const path of [
      'courses/' + hidden.id,
      'courses/' + foreignCourse,
      'courses/' + randomUUID(),
    ])
      assert.equal((await request(path, 'GET', undefined, cookie)).status, 404);
    const responses = [];
    for (const id of [foreignTeacher, randomUUID()])
      responses.push(await json(await request('teaching/accounts?teacherId=' + id), 404));
    assert.deepEqual(responses[0], responses[1]);
    for (const courseId of [foreignCourse, randomUUID()])
      assert.equal(
        (
          await request('teaching/grants', 'POST', {
            accountId: account.id,
            courseId,
            capabilities: ['course:read'],
          })
        ).status,
        404,
      );
    assert.equal((await request('teaching/accounts?institutionId=' + institution)).status, 400);
    grant = (
      await json(
        await request('teaching/grants', 'POST', {
          accountId: account.id,
          courseId: course.id,
          capabilities: ['course:read', 'course:update'],
        }),
        201,
      )
    ).grant;
    readGrant = (
      await json(
        await request('teaching/grants', 'POST', {
          accountId: otherAccount.id,
          courseId: course.id,
          capabilities: ['course:read'],
        }),
        201,
      )
    ).grant;
  });
  test('solo el curso concedido es visible/editable, presentación Unicode y código oficial fijo', async () => {
    const page = await json(await request('courses', 'GET', undefined, cookie), 200);
    assert.equal(page.courses.length, 1);
    assert.equal(page.courses[0].id, course.id);
    assert.ok(page.courses[0].permissions.includes('course:update'));
    const read = (
      await json(await request('courses/' + course.id, 'GET', undefined, otherCookie), 200)
    ).course;
    assert.ok(!read.permissions.includes('course:update'));
    assert.equal(
      (await request('courses/' + course.id, 'PATCH', update(read), otherCookie)).status,
      403,
    );
    assert.equal(
      (await request('courses/' + hidden.id, 'PATCH', update(hidden), cookie)).status,
      404,
    );
    assert.equal(
      (await request('courses/' + foreignCourse, 'PATCH', update(hidden), cookie)).status,
      404,
    );
    assert.equal(
      (
        await request(
          'courses/' + course.id,
          'PATCH',
          { ...update(course), code: 'replace' },
          cookie,
        )
      ).status,
      400,
    );
    course = (
      await json(
        await request(
          'courses/' + course.id,
          'PATCH',
          update(course, {
            name: 'Research Ω 学習',
            description: '<script>alert(1)</script>\nNew presentation',
          }),
          cookie,
        ),
        200,
      )
    ).course;
    assert.equal(course.code, 'research');
    assert.equal(course.version, 2);
    assert.equal(course.description, '<script>alert(1)</script>\nNew presentation');
    assert.equal(
      (await request('courses/' + course.id + '/student-preview', 'GET', undefined, otherCookie))
        .status,
      200,
    );
    for (const path of [
      'subjects',
      'academics/groups',
      'teachers?unitId=' + unit.id,
      'responsibilities?unitId=' + unit.id,
      'organization/units',
    ])
      assert.equal((await request(path, 'GET', undefined, cookie)).status, 403);
  });
  test('inicio docente conserva alcance por curso incluso con favoritos ajenos', async () => {
    const overview = await json(await request('courses/overview', 'GET', undefined, cookie), 200);
    assert.equal(overview.total, 1);
    assert.deepEqual(
      overview.courses.map((c) => c.id),
      [course.id],
    );
    const forbidden = await json(
      await request(
        'courses/overview?favorites=' + [hidden.id, foreignCourse].join(','),
        'GET',
        undefined,
        cookie,
      ),
      200,
    );
    assert.equal(forbidden.total, 0);
    assert.deepEqual(forbidden.courses, []);
    const before = grant;
    grant = (
      await json(
        await request('teaching/grants/' + grant.id, 'PATCH', grantEdit(grant, { active: false })),
        200,
      )
    ).grant;
    try {
      const revoked = await json(await request('courses/overview', 'GET', undefined, cookie), 200);
      assert.equal(revoked.total, 0);
      assert.deepEqual(revoked.courses, []);
      assert.deepEqual(revoked.upcoming, []);
    } finally {
      grant = (
        await json(
          await request(
            'teaching/grants/' + grant.id,
            'PATCH',
            grantEdit(grant, { active: true, capabilities: before.capabilities }),
          ),
          200,
        )
      ).grant;
    }
  });
  test('versiones concurrentes y rollback de historial impiden sobrescritura', async () => {
    const results = await Promise.all([
      request('courses/' + course.id, 'PATCH', update(course, { name: 'First edit' }), cookie),
      request('courses/' + course.id, 'PATCH', update(course, { name: 'Second edit' }), cookie),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    course = (await json(await request('courses/' + course.id), 200)).course;
    await owner.query('REVOKE INSERT ON auluniva.course_events FROM auluniva_app');
    try {
      const r = await request(
        'courses/' + course.id,
        'PATCH',
        update(course, { name: 'Rollback edit' }),
        cookie,
      );
      assert.equal(r.status, 503);
      assert.doesNotMatch(await r.text(), /permission denied|course_events|INSERT/);
      assert.equal(
        (await json(await request('courses/' + course.id), 200)).course.version,
        course.version,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.course_events TO auluniva_app');
    }
    assert.equal(
      (
        await request('teaching/grants', 'POST', {
          accountId: account.id,
          courseId: course.id,
          capabilities: ['course:read'],
        })
      ).status,
      409,
    );
    const g = await Promise.all([
      request('teaching/grants/' + grant.id, 'PATCH', grantEdit(grant)),
      request('teaching/grants/' + grant.id, 'PATCH', grantEdit(grant)),
    ]);
    assert.deepEqual(g.map((r) => r.status).sort(), [200, 409]);
    grant = (await json(await request('teaching/grants?courseId=' + course.id), 200)).grants.find(
      (r) => r.id === grant.id,
    );
  });
  test('paginación filtra antes del cursor y búsqueda literal no enumera cuentas ocultas', async () => {
    const other = await createCourse('additional');
    await json(
      await request('teaching/grants', 'POST', {
        accountId: account.id,
        courseId: other.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    for (let n = 0; n < 22; n++)
      await owner.query(
        "INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,'Unassigned',$2)",
        [institution, 'hidden-' + n],
      );
    const page = await json(await request('courses', 'GET', undefined, cookie), 200);
    assert.equal(page.courses.length, 2);
    assert.equal(page.nextCursor, null);
    assert.deepEqual(
      (await json(await request('teaching/accounts?q=' + encodeURIComponent("' OR 1=1 --")), 200))
        .accounts,
      [],
    );
    assert.equal(
      (await json(await request('teaching/accounts?q=Research'), 200)).accounts.length,
      1,
    );
  });
  test('revocar edición o curso afecta solicitudes siguientes, conserva otros cursos', async () => {
    grant = (
      await json(
        await request(
          'teaching/grants/' + grant.id,
          'PATCH',
          grantEdit(grant, { capabilities: ['course:read'] }),
        ),
        200,
      )
    ).grant;
    assert.equal(
      (await request('courses/' + course.id, 'PATCH', update(course), cookie)).status,
      403,
    );
    grant = (
      await json(
        await request('teaching/grants/' + grant.id, 'PATCH', grantEdit(grant, { active: false })),
        200,
      )
    ).grant;
    assert.equal((await request('courses/' + course.id, 'GET', undefined, cookie)).status, 404);
    assert.equal(
      (await json(await request('courses', 'GET', undefined, cookie), 200)).courses.length,
      1,
    );
    grant = (
      await json(
        await request(
          'teaching/grants/' + grant.id,
          'PATCH',
          grantEdit(grant, { active: true, capabilities: ['course:read', 'course:update'] }),
        ),
        200,
      )
    ).grant;
  });
  test('inactivar registro docente retira acceso y sesiones; restaurar requiere entrar de nuevo', async () => {
    const data = {
      name: teacher.name,
      email: teacher.email,
      category: teacher.category,
      version: teacher.version,
      active: false,
    };
    teacher = (await json(await request('teachers/' + teacher.id, 'PATCH', data), 200)).teacher;
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 401);
    assert.equal(
      (await request('identity/login', 'POST', { email: 'teacher@example.test', password }, ''))
        .status,
      401,
    );
    teacher = (
      await json(
        await request('teachers/' + teacher.id, 'PATCH', {
          ...data,
          version: teacher.version,
          active: true,
        }),
        200,
      )
    ).teacher;
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 401);
    cookie = await login('teacher@example.test');
    assert.equal((await request('courses/' + course.id, 'GET', undefined, cookie)).status, 200);
  });
  test('revocación durante bloqueo impide una escritura que ya estaba esperando', async () => {
    const locker = new Client(owner.connectionParameters);
    await locker.connect();
    try {
      await locker.query('BEGIN');
      await locker.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      const pending = request(
        'courses/' + course.id,
        'PATCH',
        update(course, { name: 'Blocked write' }),
        cookie,
      );
      let waiting = false;
      for (let n = 0; n < 100; n++) {
        waiting =
          (await locker.query("SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted"))
            .rowCount > 0;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      assert.ok(waiting);
      await locker.query('UPDATE auluniva.teaching_grants SET active=false WHERE id=$1', [
        grant.id,
      ]);
      await locker.query('COMMIT');
      assert.equal((await pending).status, 403);
      assert.equal(
        (await json(await request('courses/' + course.id), 200)).course.name,
        course.name,
      );
      grant = (await json(await request('teaching/grants?courseId=' + course.id), 200)).grants.find(
        (r) => r.id === grant.id,
      );
      grant = (
        await json(
          await request('teaching/grants/' + grant.id, 'PATCH', grantEdit(grant, { active: true })),
          200,
        )
      ).grant;
    } finally {
      await locker.query('ROLLBACK');
      await locker.end();
    }
  });
  test('revocar cuenta expulsa, conserva asignaciones y restaurar no revive sesiones', async () => {
    account = (await json(await request('teaching/accounts?teacherId=' + teacher.id), 200)).account;
    account = (
      await json(
        await request('teaching/accounts/' + account.id, 'PATCH', {
          active: false,
          version: account.version,
        }),
        200,
      )
    ).account;
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 401);
    assert.equal(
      (await request('courses/' + course.id, 'GET', undefined, otherCookie)).status,
      200,
    );
    account = (
      await json(
        await request('teaching/accounts/' + account.id, 'PATCH', {
          active: true,
          version: account.version,
        }),
        200,
      )
    ).account;
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 401);
    cookie = await login('teacher@example.test');
  });
  test('privilegios mínimos/FKs y eventos atómicos; credenciales no aparecen en historial', async () => {
    for (const sql of [
      'UPDATE auluniva.courses SET code=code',
      'DELETE FROM auluniva.teaching_grants',
      'UPDATE auluniva.teaching_grants SET course_id=course_id',
      'UPDATE auluniva.teaching_accounts SET user_id=user_id',
      'SELECT * FROM auluniva.teaching_events',
      'DELETE FROM auluniva.teaching_events',
    ])
      await assert.rejects(runtime.query(sql), { code: '42501' });
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.teaching_grants(institution_id,account_id,course_id,capabilities) VALUES($1,$2,$3,ARRAY['course:read'])",
        [institution, account.id, foreignCourse],
      ),
      { code: '23503' },
    );
    await owner.query('REVOKE INSERT ON auluniva.teaching_events FROM auluniva_app');
    try {
      const newT = (
        await json(
          await request('teachers', 'POST', {
            name: 'Rollback person',
            unitId: unit.id,
            email: null,
            category: '',
          }),
          201,
        )
      ).teacher;
      assert.equal(
        (
          await request('teaching/accounts', 'POST', {
            teacherId: newT.id,
            email: 'rollback@example.test',
          })
        ).status,
        503,
      );
      assert.equal(
        (
          await owner.query(
            "SELECT count(*)::int AS n FROM auluniva.users WHERE email='rollback@example.test'",
          )
        ).rows[0].n,
        0,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.teaching_events TO auluniva_app');
    }
    const events = (await owner.query('SELECT changes FROM auluniva.teaching_events')).rows;
    assert.doesNotMatch(JSON.stringify(events), /scrypt|token|password|@example/);
  });
  test('reiniciar conserva acceso y presentación, sin saltarse servicio directo', async () => {
    await app.close();
    await start();
    assert.equal((await request('courses/' + course.id, 'GET', undefined, cookie)).status, 200);
    const { CoursesService } = await import('../dist/modules/courses/courses.service.js');
    await assert.rejects(
      app.get(CoursesService).read(cookie.split('=')[1], hidden.id),
      (e) => e.getStatus() === 404,
    );
    const { TeachingService } = await import('../dist/modules/teaching/teaching.service.js');
    await assert.rejects(
      app
        .get(TeachingService)
        .invite(cookie.split('=')[1], { teacherId: pending.id, email: 'no@example.test' }),
      (e) => e.getStatus() === 403,
    );
  });
  test('varias adscripciones y responsabilidades mantienen solo los permisos restantes', async () => {
    const profile = (
      await owner.query(
        "INSERT INTO auluniva.teachers(institution_id,unit_id,name) VALUES($1,$2,'Second placement') RETURNING id",
        [institution, unit.id],
      )
    ).rows[0].id;
    const placement = (
      await owner.query(
        'INSERT INTO auluniva.teaching_accounts(institution_id,teacher_id,user_id) VALUES($1,$2,$3) RETURNING id',
        [institution, profile, account.userId],
      )
    ).rows[0].id;
    await owner.query(
      "INSERT INTO auluniva.teaching_grants(institution_id,account_id,course_id,capabilities) VALUES($1,$2,$3,ARRAY['course:read'])",
      [institution, placement, hidden.id],
    );
    const responsibility = (
      await owner.query(
        "INSERT INTO auluniva.responsibilities(institution_id,user_id,unit_id,title,capabilities) VALUES($1,$2,$3,'Custom title',ARRAY['organization:read']) RETURNING id",
        [institution, account.userId, unit.id],
      )
    ).rows[0].id;
    account = (
      await json(
        await request('teaching/accounts/' + account.id, 'PATCH', {
          active: false,
          version: account.version,
        }),
        200,
      )
    ).account;
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 200);
    assert.equal((await request('courses/' + course.id, 'GET', undefined, cookie)).status, 404);
    assert.equal((await request('courses/' + hidden.id, 'GET', undefined, cookie)).status, 200);
    await json(
      await request('responsibilities/' + responsibility, 'PATCH', {
        unitId: unit.id,
        title: 'Custom title',
        capabilities: ['organization:read'],
        includeDescendants: false,
        active: false,
        version: 1,
      }),
      200,
    );
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 200);
    assert.equal((await request('organization/units', 'GET', undefined, cookie)).status, 403);
    await json(
      await request('teaching/accounts/' + placement, 'PATCH', { active: false, version: 1 }),
      200,
    );
    assert.equal((await request('identity/session', 'GET', undefined, cookie)).status, 401);
  });
  test('inactivar registro pendiente invalida su enlace; restaurar exige reemisión', async () => {
    let r = (
      await json(
        await request('teachers', 'POST', {
          name: 'Pending suspension',
          unitId: unit.id,
          email: null,
          category: '',
        }),
        201,
      )
    ).teacher;
    const invite = await json(
      await request('teaching/accounts', 'POST', {
        teacherId: r.id,
        email: 'suspended@example.test',
      }),
      201,
    );
    const input = {
      name: r.name,
      email: r.email,
      category: r.category,
      active: false,
      version: r.version,
    };
    r = (await json(await request('teachers/' + r.id, 'PATCH', input), 200)).teacher;
    r = (
      await json(
        await request('teachers/' + r.id, 'PATCH', { ...input, active: true, version: r.version }),
        200,
      )
    ).teacher;
    assert.equal(
      (await request('teaching/activate', 'POST', { token: invite.invitation.token, password }, ''))
        .status,
      400,
    );
    const renewed = await json(
      await request('teaching/accounts/' + invite.account.id + '/invitation', 'POST', {
        version: invite.account.version,
      }),
      200,
    );
    await json(
      await request('teaching/activate', 'POST', { token: renewed.invitation.token, password }, ''),
      200,
    );
  });
});
