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
describe('Estudiantes y matrícula real', { concurrency: false }, () => {
  const db = 'auluniva_test_' + randomBytes(6).toString('hex'),
    password = 'Una cuenta estudiante de prueba 2026!',
    key = randomBytes(32).toString('base64url'),
    web = 'http://127.0.0.1:3000';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    created = false,
    admin,
    i,
    a,
    b,
    cookie,
    other,
    course,
    hidden,
    e,
    foreign,
    foreignAccount;
  const req = (path, method = 'GET', body, auth = admin, headers = {}) =>
    fetch(origin + '/api/v1/' + path, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: web,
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
    const r = await req('identity/login', 'POST', { email, password }, '');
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
  const invite = (name, email) =>
    req('students/accounts', 'POST', { name, email }).then((r) => json(r, 201));
  const state = (r, active) => ({ active, version: r.version });
  before(async () => {
    const ou = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL),
      ru = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ou.href });
    await maintenance.connect();
    assert.match(db, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ou.pathname, '/' + db);
    await maintenance.query(`CREATE DATABASE "${db}"`);
    created = true;
    ou.pathname = ru.pathname = '/' + db;
    await migrate(ou.href);
    owner = new Client({ connectionString: ou.href });
    runtime = new Client({ connectionString: ru.href });
    await owner.connect();
    await runtime.connect();
    Object.assign(process.env, {
      DATABASE_URL: ru.href,
      SETUP_TOKEN: key,
      WEB_ORIGIN: web,
      NODE_ENV: 'test',
    });
    await start();
    await json(
      await req(
        'installation/institution',
        'POST',
        { name: 'Student test', code: 'student-test' },
        '',
        { Authorization: 'Bearer ' + key },
      ),
      201,
    );
    await json(
      await req(
        'identity/administrator',
        'POST',
        { name: 'Admin', email: 'admin@example.test', password },
        '',
        { Authorization: 'Bearer ' + key },
      ),
      201,
    );
    admin = await login('admin@example.test');
    i = (await json(await req('identity/session'), 200)).institution.id;
    for (const email of ['student@example.test', 'other@example.test']) {
      const r = await invite('Estudiante 世界', email);
      await json(
        await req('students/activate', 'POST', { token: r.invitation.token, password }, ''),
        200,
      );
      if (email.startsWith('student')) a = r.account;
      else b = r.account;
    }
    cookie = await login(a.email);
    other = await login(b.email);
    const make = (code) =>
      req('courses', 'POST', { name: 'Course ' + code, code, description: '' })
        .then((r) => json(r, 201))
        .then((r) => r.course);
    course = await make('learning');
    hidden = await make('private');
    const fi = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-student') RETURNING id",
      )
    ).rows[0].id;
    foreign = (
      await owner.query(
        "INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,'Secret foreign','private') RETURNING id",
        [fi],
      )
    ).rows[0].id;
    const fu = (
      await owner.query(
        "INSERT INTO auluniva.users(name,email,password_hash) VALUES('Foreign','foreign@example.test','bad') RETURNING id",
      )
    ).rows[0].id;
    await owner.query(
      "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role) VALUES($1,$2,'student')",
      [fi, fu],
    );
    foreignAccount = (
      await owner.query(
        'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
        [fi, fu],
      )
    ).rows[0].id;
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(db))
      await maintenance.query(`DROP DATABASE "${db}"`);
    await maintenance?.end();
  });
  test('sesión no concede administración ni cursos sin matrícula', async () => {
    const s = await json(await req('identity/session', 'GET', undefined, cookie), 200);
    assert.equal(s.role, 'student');
    assert.deepEqual(s.permissions, ['session:read', 'course:read', 'submission:write']);
    assert.deepEqual(s.responsibilities, []);
    assert.equal(
      (await json(await req('courses', 'GET', undefined, cookie), 200)).courses.length,
      0,
    );
    for (const p of [
      'students/accounts',
      'students/enrollments?courseId=' + course.id,
      'teaching/accounts',
      'organization/units',
      'subjects',
    ])
      assert.equal((await req(p, 'GET', undefined, cookie)).status, 403);
    assert.equal((await req('students/accounts', 'GET', undefined, '')).status, 401);
    assert.equal((await req('courses/' + course.id, 'GET', undefined, cookie)).status, 404);
  });
  test('campos estrictos y CSRF; no altera identidad existente por correo', async () => {
    for (const extra of [
      { name: 'x' },
      { name: 'Bad\nname' },
      { name: 'Bad\u202e' },
      { email: 'bad' },
      { role: 'administrator' },
      { institutionId: i },
      { password },
    ])
      assert.equal(
        (
          await req('students/accounts', 'POST', {
            name: 'Valid name',
            email: 'new@example.test',
            ...extra,
          })
        ).status,
        400,
      );
    for (const h of [{ Origin: '' }, { Origin: 'https://evil.test' }, { 'X-Auluniva-Client': '' }])
      assert.equal(
        (
          await req(
            'students/accounts',
            'POST',
            { name: 'Valid name', email: 'new@example.test' },
            admin,
            h,
          )
        ).status,
        403,
      );
    const before = (
      await owner.query("SELECT password_hash FROM auluniva.users WHERE email='admin@example.test'")
    ).rows[0];
    assert.equal(
      (await req('students/accounts', 'POST', { name: 'Different', email: 'admin@example.test' }))
        .status,
      409,
    );
    assert.deepEqual(
      (
        await owner.query(
          "SELECT password_hash FROM auluniva.users WHERE email='admin@example.test'",
        )
      ).rows[0],
      before,
    );
    for (const q of ['?q=x&q=y', '?after=bad', '?role=student'])
      assert.equal((await req('students/accounts' + q)).status, 400);
  });
  test('hash, rotación, vencimiento, activación única y matrícula pendiente', async () => {
    const p = await invite('Pending', 'pending@example.test');
    assert.equal(
      (await req('identity/login', 'POST', { email: p.account.email, password }, '')).status,
      401,
    );
    assert.equal(
      (
        await owner.query(
          'SELECT token_hash FROM auluniva.student_invitations WHERE account_id=$1',
          [p.account.id],
        )
      ).rows[0].token_hash,
      digest(p.invitation.token),
    );
    const en = (
      await json(
        await req('students/enrollments', 'POST', { accountId: p.account.id, courseId: course.id }),
        201,
      )
    ).enrollment;
    assert.equal(en.effective, false);
    const r = await json(
      await req('students/accounts/' + p.account.id + '/invitation', 'POST', {
        version: p.account.version,
      }),
      200,
    );
    const old = await json(
      await req('students/activate', 'POST', { token: p.invitation.token, password }, ''),
      400,
    );
    await owner.query(
      "UPDATE auluniva.student_invitations SET expires_at=now()-interval '1 second' WHERE account_id=$1",
      [p.account.id],
    );
    assert.deepEqual(
      await json(
        await req('students/activate', 'POST', { token: r.invitation.token, password }, ''),
        400,
      ),
      old,
    );
    const last = await json(
      await req('students/accounts/' + p.account.id + '/invitation', 'POST', {
        version: r.account.version,
      }),
      200,
    );
    const results = await Promise.all([
      req('students/activate', 'POST', { token: last.invitation.token, password }, ''),
      req('students/activate', 'POST', { token: last.invitation.token, password }, ''),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
    assert.equal(
      (
        await req('students/accounts/' + p.account.id + '/invitation', 'POST', {
          version: last.account.version,
        })
      ).status,
      409,
    );
    assert.equal(
      (await req('courses/' + course.id, 'GET', undefined, await login(p.account.email))).status,
      200,
    );
  });
  test('acceso aislado; no directorio de pares, preview, creación o edición', async () => {
    e = (
      await json(
        await req('students/enrollments', 'POST', { accountId: a.id, courseId: course.id }),
        201,
      )
    ).enrollment;
    assert.equal(e.effective, true);
    assert.equal(
      (await req('students/enrollments', 'POST', { accountId: a.id, courseId: course.id })).status,
      409,
    );
    const r = await req('courses/' + course.id, 'GET', undefined, cookie);
    assert.match(r.headers.get('cache-control'), /no-store/);
    assert.deepEqual((await json(r, 200)).course.permissions, ['course:read']);
    for (const id of [hidden.id, foreign, randomUUID()])
      assert.equal((await req('courses/' + id, 'GET', undefined, cookie)).status, 404);
    assert.equal((await req('courses/' + course.id, 'GET', undefined, other)).status, 404);
    assert.equal(
      (await req('courses/' + course.id + '/student-preview', 'GET', undefined, cookie)).status,
      403,
    );
    for (const p of [
      'courses',
      'students/enrollments',
      'courses/' + course.id + '/assignments',
      'courses/' + course.id + '/announcements',
    ])
      assert.equal((await req(p, 'POST', {}, cookie)).status, 403);
    assert.equal((await req('courses/' + course.id, 'PATCH', {}, cookie)).status, 403);
  });
  test('solo contenido publicado incluso sin publishedOnly', async () => {
    const ar = (
      await json(
        await req('courses/' + course.id + '/announcements', 'POST', {
          title: 'Private news',
          body: 'Private archived',
        }),
        201,
      )
    ).announcement;
    await json(
      await req('courses/' + course.id + '/announcements/' + ar.id, 'PATCH', {
        title: ar.title,
        body: ar.body,
        active: false,
        version: ar.version,
      }),
      200,
    );
    await json(
      await req('courses/' + course.id + '/announcements', 'POST', {
        title: 'Public news',
        body: 'Published',
      }),
      201,
    );
    for (const st of ['draft', 'published'])
      await json(
        await req('courses/' + course.id + '/assignments', 'POST', {
          title: st + ' task',
          instructions: st,
          dueDate: null,
          state: st,
        }),
        201,
      );
    const tasks = await json(
      await req('courses/' + course.id + '/assignments', 'GET', undefined, cookie),
      200,
    );
    assert.deepEqual(
      tasks.assignments.map((r) => r.title),
      ['published task'],
    );
    assert.deepEqual(
      (
        await json(
          await req('courses/' + course.id + '/announcements', 'GET', undefined, cookie),
          200,
        )
      ).announcements.map((r) => r.title),
      ['Public news'],
    );
    assert.equal(
      (
        await req(
          'courses/' + course.id + '/assignments?publishedOnly=false',
          'GET',
          undefined,
          cookie,
        )
      ).status,
      400,
    );
  });
  test('inicio: búsqueda, favoritos y conteo filtran acceso; las fechas no revelan borradores ni cursos ajenos', async () => {
    const privateUnit = (
      await json(
        await req('courses/' + course.id + '/units', 'POST', {
          title: 'Dashboard private unit',
          content: 'Private',
          state: 'draft',
        }),
        201,
      )
    ).unit;
    const tasks = [
      ['Visible upcoming', course.id, 'published', null, '2099-01-02'],
      ['Past task', course.id, 'published', null, '2000-01-01'],
      ['Private draft', course.id, 'draft', null, '2099-01-01'],
      ['Private unit task', course.id, 'published', privateUnit.id, '2099-01-01'],
      ['Unenrolled upcoming', hidden.id, 'published', null, '2099-01-01'],
    ];
    for (const [title, courseId, state, unitId, dueDate] of tasks)
      await json(
        await req('courses/' + courseId + '/assignments', 'POST', {
          title,
          instructions: 'Body',
          dueDate,
          state,
          unitId,
        }),
        201,
      );
    const response = await req('courses/overview', 'GET', undefined, cookie);
    assert.match(response.headers.get('cache-control'), /no-store/);
    const result = await json(response, 200);
    assert.equal(result.total, 1);
    assert.deepEqual(
      result.courses.map((c) => c.id),
      [course.id],
    );
    assert.deepEqual(
      result.upcoming.map((a) => a.title),
      ['Visible upcoming'],
    );
    assert.equal(result.upcoming[0].dueDate, '2099-01-02');
    assert.deepEqual(Object.keys(result.upcoming[0]).sort(), [
      'at',
      'courseId',
      'courseName',
      'dueDate',
      'id',
      'kind',
      'timeZone',
      'title',
    ]);
    const filtered = await json(
      await req('courses/overview?q=nomatch&favorites=' + hidden.id, 'GET', undefined, cookie),
      200,
    );
    assert.equal(filtered.total, 0);
    assert.equal(filtered.courses.length, 0);
    assert.deepEqual(filtered.upcoming, result.upcoming);
    const picked = await json(
      await req(
        'courses/overview?favorites=' + [course.id, hidden.id, foreign].join(','),
        'GET',
        undefined,
        cookie,
      ),
      200,
    );
    assert.deepEqual(
      picked.courses.map((c) => c.id),
      [course.id],
    );
    const empty = await json(await req('courses/overview', 'GET', undefined, other), 200);
    assert.equal(empty.total, 0);
    assert.deepEqual(empty.upcoming, []);
    await owner.query('UPDATE auluniva.course_enrollments SET active=false WHERE id=$1', [e.id]);
    try {
      const revoked = await json(await req('courses/overview', 'GET', undefined, cookie), 200);
      assert.equal(revoked.total, 0);
      assert.deepEqual(revoked.upcoming, []);
    } finally {
      await owner.query('UPDATE auluniva.course_enrollments SET active=true WHERE id=$1', [e.id]);
    }
  });
  test('ámbito institucional y contexto inmutable de matrícula', async () => {
    for (const v of [
      { accountId: foreignAccount, courseId: course.id },
      { accountId: a.id, courseId: foreign },
      { accountId: randomUUID(), courseId: course.id },
    ])
      assert.equal((await req('students/enrollments', 'POST', v)).status, 404);
    assert.equal((await req('students/enrollments?courseId=' + foreign)).status, 404);
    for (const extra of [
      { accountId: b.id },
      { courseId: hidden.id },
      { version: 0 },
      { active: 'false' },
    ])
      assert.equal(
        (await req('students/enrollments/' + e.id, 'PATCH', { ...state(e, true), ...extra }))
          .status,
        400,
      );
    assert.equal(
      (
        await req('students/enrollments', 'POST', {
          accountId: a.id,
          courseId: hidden.id,
          capabilities: ['course:update'],
        })
      ).status,
      400,
    );
    await assert.rejects(
      owner.query(
        'INSERT INTO auluniva.course_enrollments(institution_id,account_id,course_id) VALUES($1,$2,$3)',
        [i, foreignAccount, course.id],
      ),
      (x) => x.code === '23503',
    );
  });
  test('revocar un curso conserva otros; concurrentes una escritura y un conflicto', async () => {
    await json(
      await req('students/enrollments', 'POST', { accountId: a.id, courseId: hidden.id }),
      201,
    );
    const results = await Promise.all([
      req('students/enrollments/' + e.id, 'PATCH', state(e, false)),
      req('students/enrollments/' + e.id, 'PATCH', state(e, false)),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    e = (await json(await req('students/enrollments?courseId=' + course.id), 200)).enrollments.find(
      (r) => r.id === e.id,
    );
    assert.equal((await req('courses/' + course.id, 'GET', undefined, cookie)).status, 404);
    assert.equal((await req('courses/' + hidden.id, 'GET', undefined, cookie)).status, 200);
    e = (await json(await req('students/enrollments/' + e.id, 'PATCH', state(e, true)), 200))
      .enrollment;
    assert.equal((await req('courses/' + course.id, 'GET', undefined, cookie)).status, 200);
  });
  test('suspender cuenta elimina sesión; restaurar conserva matrícula sin revivir sesión', async () => {
    a = (await json(await req('students/accounts/' + a.id, 'PATCH', state(a, false)), 200)).account;
    assert.equal((await req('identity/session', 'GET', undefined, cookie)).status, 401);
    assert.equal(
      (await req('identity/login', 'POST', { email: a.email, password }, '')).status,
      401,
    );
    assert.equal((await req('students/enrollments/' + e.id, 'PATCH', state(e, true))).status, 409);
    a = (await json(await req('students/accounts/' + a.id, 'PATCH', state(a, true)), 200)).account;
    assert.equal((await req('identity/session', 'GET', undefined, cookie)).status, 401);
    cookie = await login(a.email);
    assert.equal((await req('courses/' + course.id, 'GET', undefined, cookie)).status, 200);
    const p = await invite('Suspended pending', 'suspended@example.test');
    let ac = (
      await json(
        await req('students/accounts/' + p.account.id, 'PATCH', state(p.account, false)),
        200,
      )
    ).account;
    await json(await req('students/accounts/' + ac.id, 'PATCH', state(ac, true)), 200);
    assert.equal(
      (await req('students/activate', 'POST', { token: p.invitation.token, password }, '')).status,
      400,
    );
  });
  test('revocación durante espera real de lectura no revela contenido', async () => {
    const locker = new Client(owner.connectionParameters);
    await locker.connect();
    try {
      await locker.query('BEGIN');
      await locker.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        i,
      ]);
      const pending = req('courses/' + course.id + '/assignments', 'GET', undefined, cookie);
      let blocked = false;
      for (let n = 0; n < 100; n++) {
        blocked =
          (await locker.query("SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted"))
            .rowCount > 0;
        if (blocked) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      assert.ok(blocked);
      await locker.query('UPDATE auluniva.course_enrollments SET active=false WHERE id=$1', [e.id]);
      await locker.query('COMMIT');
      assert.equal((await pending).status, 404);
      await owner.query('UPDATE auluniva.course_enrollments SET active=true WHERE id=$1', [e.id]);
    } finally {
      await locker.query('ROLLBACK');
      await locker.end();
    }
  });
  test('privilegios SQL e historial sin secretos; fallo de evento revierte también usuario', async () => {
    for (const sql of [
      'DELETE FROM auluniva.student_accounts',
      'UPDATE auluniva.course_enrollments SET course_id=course_id',
      'SELECT * FROM auluniva.student_events',
      "UPDATE auluniva.users SET password_hash='bad'",
    ])
      await assert.rejects(runtime.query(sql), (x) => x.code === '42501');
    assert.equal(
      (await runtime.query("SELECT auluniva.activate_student('bad','bad') AS ok")).rows[0].ok,
      false,
    );
    assert.doesNotMatch(
      JSON.stringify((await owner.query('SELECT changes FROM auluniva.student_events')).rows),
      /email|password|token|世界/,
    );
    await owner.query(
      "CREATE FUNCTION auluniva.reject_student_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'reject test'; END; $$",
    );
    await owner.query(
      'CREATE TRIGGER reject_student_event BEFORE INSERT ON auluniva.student_events FOR EACH ROW EXECUTE FUNCTION auluniva.reject_student_event()',
    );
    try {
      assert.equal(
        (
          await req('students/accounts', 'POST', {
            name: 'Rollback',
            email: 'rollback@example.test',
          })
        ).status,
        503,
      );
      assert.equal(
        (await owner.query("SELECT 1 FROM auluniva.users WHERE email='rollback@example.test'"))
          .rowCount,
        0,
      );
      const before = (
        await owner.query('SELECT active,version FROM auluniva.course_enrollments WHERE id=$1', [
          e.id,
        ])
      ).rows[0];
      assert.equal(
        (await req('students/enrollments/' + e.id, 'PATCH', state(e, false))).status,
        503,
      );
      assert.deepEqual(
        (
          await owner.query('SELECT active,version FROM auluniva.course_enrollments WHERE id=$1', [
            e.id,
          ])
        ).rows[0],
        before,
      );
    } finally {
      await owner.query('DROP TRIGGER reject_student_event ON auluniva.student_events');
      await owner.query('DROP FUNCTION auluniva.reject_student_event()');
    }
  });
  test('paginación filtrada, búsqueda literal, servicio directo y persistencia tras reinicio', async () => {
    for (let n = 0; n < 22; n++) {
      const co = (
        await owner.query(
          'INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,$2,$3) RETURNING id',
          [i, 'Enrolled ' + n, 'enrolled-' + n],
        )
      ).rows[0];
      await owner.query(
        'INSERT INTO auluniva.course_enrollments(institution_id,account_id,course_id) VALUES($1,$2,$3)',
        [i, a.id, co.id],
      );
    }
    const first = await json(await req('courses', 'GET', undefined, cookie), 200);
    assert.equal(first.courses.length, 20);
    assert.ok(first.nextCursor);
    const next = await json(
      await req('courses?after=' + first.nextCursor, 'GET', undefined, cookie),
      200,
    );
    assert.equal(next.courses.length, 4);
    assert.equal(new Set([...first.courses, ...next.courses].map((r) => r.id)).size, 24);
    assert.equal((await json(await req('students/accounts?q=%25'), 200)).accounts.length, 0);
    assert.equal(
      (await json(await req('students/accounts?q=' + encodeURIComponent('世界')), 200)).accounts
        .length,
      2,
    );
    await app.close();
    await start();
    assert.equal((await req('courses/' + course.id, 'GET', undefined, cookie)).status, 200);
    const { StudentsService } = await import('../dist/modules/students/students.service.js');
    await assert.rejects(
      app.get(StudentsService).listAccounts(cookie.split('=')[1], { q: '', after: null }),
      (x) => x.getStatus() === 403,
    );
    await owner.query(
      "UPDATE auluniva.sessions SET created_at=now()-interval '9 hours',expires_at=now()-interval '1 second' WHERE token_hash=$1",
      [digest(cookie.split('=')[1])],
    );
    assert.equal((await req('courses/' + course.id, 'GET', undefined, cookie)).status, 401);
  });
  test('directorio y matrículas paginan20 sin incluir cuentas extranjeras', async () => {
    for (let n = 0; n < 22; n++) {
      const u = (
        await owner.query(
          'INSERT INTO auluniva.users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id',
          ['Paging ' + n, 'paging-' + n + '@example.test', 'not-an-activated-password'],
        )
      ).rows[0].id;
      await owner.query(
        "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'student',NULL)",
        [i, u],
      );
      const account = (
        await owner.query(
          'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
          [i, u],
        )
      ).rows[0].id;
      await owner.query(
        'INSERT INTO auluniva.course_enrollments(institution_id,account_id,course_id) VALUES($1,$2,$3)',
        [i, account, course.id],
      );
    }
    const first = await json(await req('students/accounts?q=Paging'), 200);
    assert.equal(first.accounts.length, 20);
    assert.ok(first.nextCursor);
    const next = await json(await req('students/accounts?q=Paging&after=' + first.nextCursor), 200);
    assert.equal(next.accounts.length, 2);
    assert.equal(new Set([...first.accounts, ...next.accounts].map((r) => r.id)).size, 22);
    assert.ok([...first.accounts, ...next.accounts].every((r) => !r.activated));
    const e1 = await json(await req('students/enrollments?courseId=' + course.id), 200);
    assert.equal(e1.enrollments.length, 20);
    const e2 = await json(
      await req('students/enrollments?courseId=' + course.id + '&after=' + e1.nextCursor),
      200,
    );
    assert.equal(e2.enrollments.length, 4);
    assert.equal(new Set([...e1.enrollments, ...e2.enrollments].map((r) => r.id)).size, 24);
    assert.ok([...e1.enrollments, ...e2.enrollments].every((r) => r.accountId !== foreignAccount));
  });
});
