import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Periodos y grupos institucionales', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`,
    setupKey = randomBytes(32).toString('base64url'),
    webOrigin = 'http://127.0.0.1:3000',
    password = 'Una contraseña de grupos de prueba 2026!';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    admin,
    staff,
    institution,
    subject,
    period,
    course,
    group,
    foreign,
    created = false;
  const request = (path, method = 'GET', body, cookie = admin, headers = {}) =>
    fetch(`${origin}/api/v1/${path}`, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        Cookie: cookie ?? '',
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
  const pd = (code = 'period-2028') => ({
    name: 'Period Ω 学期',
    code,
    startsOn: '2028-02-29',
    endsOn: '2028-06-30',
  });
  const gd = (code = 'group-01', changes = {}) => ({
    name: 'Group Ω مجموعة',
    code,
    subjectId: subject.id,
    periodId: period.id,
    courseId: null,
    ...changes,
  });
  const pe = (r, changes = {}) => ({
    name: r.name,
    code: r.code,
    startsOn: r.startsOn,
    endsOn: r.endsOn,
    active: r.active,
    version: r.version,
    ...changes,
  });
  const ge = (r, changes = {}) => ({
    name: r.name,
    code: r.code,
    courseId: r.course?.id ?? null,
    active: r.active,
    version: r.version,
    ...changes,
  });
  before(async () => {
    const ownerUrl = new URL(
        parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL,
      ),
      runtimeUrl = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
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
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
    await json(
      await request(
        'installation/institution',
        'POST',
        { name: 'Academic test', code: 'academic-test' },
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
    subject = (
      await json(
        await request('subjects', 'POST', {
          name: 'Research methods',
          code: 'research',
          description: '',
        }),
        201,
      )
    ).subject;
    course = (
      await json(
        await request('courses', 'POST', {
          name: 'Shared research course',
          code: 'research-course',
          description: 'Existing content',
        }),
        201,
      )
    ).course;
    const unit = (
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
    const invitation = await json(
      await request('responsibilities', 'POST', {
        name: 'Director',
        email: 'staff@example.test',
        unitId: unit.id,
        title: 'Academic director',
        capabilities: ['organization:read', 'teacher:read', 'teacher:manage'],
        includeDescendants: true,
      }),
      201,
    );
    await json(
      await request(
        'responsibilities/activate',
        'POST',
        { token: invitation.invitation.token, password },
        '',
      ),
      200,
    );
    staff = await login('staff@example.test');
    const fi = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-academics') RETURNING id",
      )
    ).rows[0].id;
    const insert = async (table, cols, values) =>
      (
        await owner.query(
          `INSERT INTO auluniva.${table}(institution_id,${cols}) VALUES(${values.map((_, i) => '$' + (i + 2)).reduce((a, b) => a + ',' + b, '$1')}) RETURNING id`,
          [fi, ...values],
        )
      ).rows[0].id;
    foreign = {
      subject: await insert('subjects', 'name,code', ['Private subject', 'private']),
      period: await insert('academic_periods', 'name,code', ['Private period', 'private']),
      course: await insert('courses', 'name,code,description', [
        'Private course',
        'private',
        'Secret',
      ]),
    };
    foreign.group = await insert('teaching_groups', 'name,code,subject_id,period_id,course_id', [
      'Private group',
      'private',
      foreign.subject,
      foreign.period,
      foreign.course,
    ]);
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  test('sesión, CSRF y permisos explícitos: responsables docentes no administran ofertas', async () => {
    for (const path of [
      'academics/periods',
      'academics/groups',
      'academics/references?kind=subjects',
    ]) {
      assert.equal((await request(path, 'GET', undefined, '')).status, 401);
      assert.equal((await request(path, 'GET', undefined, staff)).status, 403);
    }
    assert.equal((await request('academics/periods', 'POST', pd(), staff)).status, 403);
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request('academics/periods', 'POST', pd(), admin, headers)).status, 403);
    const { AcademicsService } = await import('../dist/modules/academics/academics.service.js');
    await assert.rejects(
      app.get(AcademicsService).createPeriod(staff.split('=').slice(1).join('='), pd()),
      (e) => e.getStatus() === 403,
    );
  });
  test('valida fechas reales, rango, Unicode, forma, UUID y campos no autorizados', async () => {
    for (const changes of [
      { institutionId: institution },
      { name: 'X' },
      { code: 'a' },
      { startsOn: '2027-02-29' },
      { startsOn: '2028-04-31' },
      { startsOn: '2028-07-01' },
      { startsOn: '2028-2-01' },
      { startsOn: '0000-01-01' },
      { startsOn: null },
      { startsOn: 123 },
      { active: false },
    ])
      assert.equal(
        (await request('academics/periods', 'POST', { ...pd(), ...changes })).status,
        400,
      );
    for (const query of ['after=wrong', 'institutionId=' + institution])
      assert.equal((await request('academics/periods?' + query)).status, 400);
    for (const query of [
      'kind=users',
      'kind=subjects&q=' + encodeURIComponent('\u0000'),
      'kind=subjects&after=wrong',
      'kind=subjects&role=administrator',
    ])
      assert.equal((await request('academics/references?' + query)).status, 400);
    period = (
      await json(await request('academics/periods', 'POST', { ...pd(' PERIOD-2028 ') }), 201)
    ).period;
    assert.equal(period.code, 'period-2028');
    assert.equal(period.startsOn, '2028-02-29');
    assert.equal(period.endsOn, '2028-06-30');
    assert.equal(period.version, 1);
    const undated = (
      await json(
        await request('academics/periods', 'POST', {
          ...pd('undated'),
          startsOn: null,
          endsOn: null,
        }),
        201,
      )
    ).period;
    assert.equal(undated.startsOn, null);
    for (const changes of [
      { subjectId: 'bad' },
      { periodId: 'bad' },
      { courseId: 'bad' },
      { teacherId: randomUUID() },
      { institutionId: institution },
      { role: 'administrator' },
    ])
      assert.equal(
        (await request('academics/groups', 'POST', gd('bad-group', changes))).status,
        400,
      );
  });
  test('grupos reales con periodo/curso opcionales, sin cuentas, curso o matrículas implícitos', async () => {
    const count = (await owner.query('SELECT count(*)::int AS n FROM auluniva.courses')).rows[0].n;
    group = (await json(await request('academics/groups', 'POST', gd()), 201)).group;
    assert.equal(group.subject.id, subject.id);
    assert.equal(group.period.id, period.id);
    assert.equal(group.course, null);
    const continuous = (
      await json(
        await request(
          'academics/groups',
          'POST',
          gd('continuous', { periodId: null, courseId: course.id }),
        ),
        201,
      )
    ).group;
    assert.equal(continuous.period, null);
    assert.equal(continuous.course.id, course.id);
    const shared = (
      await json(
        await request('academics/groups', 'POST', gd('shared', { courseId: course.id })),
        201,
      )
    ).group;
    assert.equal(shared.course.id, course.id);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.courses')).rows[0].n,
      count,
    );
    const event = (
      await owner.query('SELECT * FROM auluniva.academic_events WHERE group_id=$1', [group.id])
    ).rows[0];
    assert.equal(event.action, 'group.created');
    assert.equal(event.changes.after.subjectId, subject.id);
    assert.doesNotMatch(JSON.stringify(event.changes), /password|token|institution_id/);
  });
  test('referencias activas se comprueban; IDs ajenos y ausentes no revelan registros', async () => {
    for (const [field, foreignId] of [
      ['subjectId', foreign.subject],
      ['periodId', foreign.period],
      ['courseId', foreign.course],
    ]) {
      const a = await json(
        await request('academics/groups', 'POST', gd('foreign-ref', { [field]: foreignId })),
        404,
      );
      const b = await json(
        await request('academics/groups', 'POST', gd('missing-ref', { [field]: randomUUID() })),
        404,
      );
      assert.deepEqual(a, b);
    }
    for (const [kind, id] of [
      ['groups', foreign.group],
      ['periods', foreign.period],
    ]) {
      const a = await json(await request('academics/' + kind + '/' + id), 404),
        b = await json(await request('academics/' + kind + '/' + randomUUID()), 404);
      assert.deepEqual(a, b);
      assert.doesNotMatch(
        JSON.stringify(await json(await request('academics/' + kind), 200)),
        /Private|Secret|institution_id/,
      );
    }
    period = (
      await json(
        await request('academics/periods/' + period.id, 'PATCH', pe(period, { active: false })),
        200,
      )
    ).period;
    assert.equal((await request('academics/groups', 'POST', gd('inactive-period'))).status, 409);
    subject = (
      await json(
        await request('subjects/' + subject.id, 'PATCH', {
          name: subject.name,
          code: subject.code,
          description: subject.description,
          active: false,
          version: subject.version,
        }),
        200,
      )
    ).subject;
    assert.equal(
      (await request('academics/groups', 'POST', gd('inactive-subject', { periodId: null })))
        .status,
      409,
    );
    assert.equal(
      (await json(await request('academics/references?kind=subjects&q=research'), 200)).options
        .length,
      0,
    );
    assert.equal(
      (await json(await request('academics/references?kind=periods&q=period-2028'), 200)).options
        .length,
      0,
    );
    assert.equal(
      (await json(await request('academics/groups/' + group.id), 200)).group.id,
      group.id,
    );
    period = (
      await json(
        await request('academics/periods/' + period.id, 'PATCH', pe(period, { active: true })),
        200,
      )
    ).period;
    subject = (
      await json(
        await request('subjects/' + subject.id, 'PATCH', {
          name: subject.name,
          code: subject.code,
          description: subject.description,
          active: true,
          version: subject.version,
        }),
        200,
      )
    ).subject;
  });
  test('código único y ediciones concurrentes: conserva IDs y versiones', async () => {
    assert.equal((await request('academics/periods', 'POST', pd('PERIOD-2028'))).status, 409);
    assert.equal((await request('academics/groups', 'POST', gd('GROUP-01'))).status, 409);
    const responses = await Promise.all(
      ['One', 'Two'].map((name) =>
        request('academics/groups/' + group.id, 'PATCH', ge(group, { name, active: false })),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    group = (await json(await request('academics/groups/' + group.id), 200)).group;
    assert.equal(group.version, 2);
    assert.equal(group.active, false);
    assert.equal(
      (await request('academics/groups/' + group.id, 'PATCH', ge(group, { version: 1 }))).status,
      409,
    );
    const ps = await Promise.all(
      ['Period one', 'Period two'].map((name) =>
        request('academics/periods/' + period.id, 'PATCH', pe(period, { name })),
      ),
    );
    assert.deepEqual(ps.map((r) => r.status).sort(), [200, 409]);
    period = (await json(await request('academics/periods/' + period.id), 200)).period;
    assert.equal(
      (await request('academics/periods/' + period.id, 'PATCH', pe(period, { version: 1 }))).status,
      409,
    );
    assert.equal(
      (await request('academics/groups/' + group.id, 'PATCH', ge(group, { subjectId: subject.id })))
        .status,
      400,
    );
  });
  test('vincular curso conserva curso/contenido; no lo sustituye ni mueve el grupo', async () => {
    group = (
      await json(
        await request(
          'academics/groups/' + group.id,
          'PATCH',
          ge(group, { courseId: course.id, active: true }),
        ),
        200,
      )
    ).group;
    assert.equal(group.course.id, course.id);
    assert.equal(group.subject.id, subject.id);
    assert.equal(group.period.id, period.id);
    assert.equal(
      (await request('academics/groups/' + group.id, 'PATCH', ge(group, { courseId: null })))
        .status,
      409,
    );
    const saved = (await json(await request('courses/' + course.id), 200)).course;
    assert.deepEqual(saved, course);
    for (const change of [
      { periodId: null },
      { institutionId: institution },
      { version: 0 },
      { active: 'true' },
    ])
      assert.equal(
        (await request('academics/groups/' + group.id, 'PATCH', ge(group, change))).status,
        400,
      );
  });
  test('listados y selectores filtrados antes de paginar, búsqueda literal y sin duplicados', async () => {
    for (let i = 0; i < 23; i++) {
      await owner.query(
        'INSERT INTO auluniva.academic_periods(institution_id,name,code) VALUES($1,$2,$3)',
        [institution, 'Page period ' + i, 'page-' + i],
      );
      await owner.query(
        'INSERT INTO auluniva.teaching_groups(institution_id,subject_id,name,code) VALUES($1,$2,$3,$4)',
        [institution, subject.id, 'Page group ' + i, 'page-' + i],
      );
    }
    for (const [kind, count] of [
      ['periods', 25],
      ['groups', 26],
    ]) {
      const ids = [];
      let after = null;
      do {
        const p = await json(
          await request('academics/' + kind + (after ? '?after=' + after : '')),
          200,
        );
        assert.ok(p[kind].length <= 20);
        ids.push(...p[kind].map((r) => r.id));
        after = p.nextCursor;
      } while (after);
      assert.equal(ids.length, count);
      assert.equal(new Set(ids).size, count);
    }
    const ids = [];
    let after = null;
    do {
      const p = await json(
        await request(
          'academics/references?kind=periods&q=Page' + (after ? '&after=' + after : ''),
        ),
        200,
      );
      assert.ok(p.options.length <= 20);
      ids.push(...p.options.map((r) => r.id));
      after = p.nextCursor;
    } while (after);
    assert.equal(ids.length, 23);
    assert.equal(new Set(ids).size, 23);
    const courseOptions = await json(
      await request('academics/references?kind=courses&q=RESEARCH'),
      200,
    );
    assert.equal(courseOptions.options.length, 1);
    assert.equal(courseOptions.options[0].id, course.id);
    assert.equal(
      (
        await json(
          await request(
            'academics/references?kind=periods&q=' + encodeURIComponent("%' OR true --"),
          ),
          200,
        )
      ).options.length,
      0,
    );
  });
  test('auditoría atómica de creación/edición, privilegios SQL y FK institucionales', async () => {
    await owner.query('REVOKE INSERT ON auluniva.academic_events FROM auluniva_app');
    try {
      for (const [kind, body] of [
        ['periods', pd('rollback')],
        ['groups', gd('rollback')],
      ])
        assert.equal((await request('academics/' + kind, 'POST', body)).status, 503);
      assert.equal(
        (await request('academics/groups/' + group.id, 'PATCH', ge(group, { name: 'Lost edit' })))
          .status,
        503,
      );
      assert.equal(
        (
          await request(
            'academics/periods/' + period.id,
            'PATCH',
            pe(period, { name: 'Lost period' }),
          )
        ).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.academic_events TO auluniva_app');
    }
    assert.deepEqual((await json(await request('academics/groups/' + group.id), 200)).group, group);
    assert.deepEqual(
      (await json(await request('academics/periods/' + period.id), 200)).period,
      period,
    );
    for (const table of ['academic_periods', 'teaching_groups'])
      assert.equal(
        (
          await owner.query(
            'SELECT count(*)::int AS n FROM auluniva.' + table + " WHERE code='rollback'",
          )
        ).rows[0].n,
        0,
      );
    for (const sql of [
      'DELETE FROM auluniva.academic_periods',
      'DELETE FROM auluniva.teaching_groups',
      'UPDATE auluniva.teaching_groups SET subject_id=subject_id',
      'UPDATE auluniva.teaching_groups SET period_id=period_id',
      'UPDATE auluniva.academic_periods SET institution_id=institution_id',
      'SELECT * FROM auluniva.academic_events',
      'UPDATE auluniva.academic_events SET action=action',
    ])
      await assert.rejects(runtime.query(sql), (e) => e.code === '42501');
    for (const [subjectId, periodId, courseId] of [
      [foreign.subject, null, null],
      [subject.id, foreign.period, null],
      [subject.id, null, foreign.course],
    ])
      await assert.rejects(
        owner.query(
          "INSERT INTO auluniva.teaching_groups(institution_id,subject_id,period_id,course_id,name,code) VALUES($1,$2,$3,$4,'Bad','bad-cross')",
          [institution, subjectId, periodId, courseId],
        ),
        (e) => e.code === '23503',
      );
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.academic_periods(institution_id,name,code,starts_on,ends_on) VALUES($1,'Bad','bad-range','2028-07-01','2028-02-29')",
        [institution],
      ),
      (e) => e.code === '23514',
    );
  });
  test('revocación durante espera del bloqueo impide guardar; reiniciar conserva datos', async () => {
    await owner.query('BEGIN');
    let response;
    try {
      await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      response = request(
        'academics/groups/' + group.id,
        'PATCH',
        ge(group, { name: 'Blocked write' }),
      );
      let waiting = false;
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline) {
        waiting = Boolean(
          (
            await owner.query(
              "SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted AND database=(SELECT oid FROM pg_database WHERE datname=current_database())",
            )
          ).rowCount,
        );
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 25));
      }
      assert.equal(waiting, true);
      await owner.query('DELETE FROM auluniva.sessions');
      await owner.query('COMMIT');
      assert.equal((await response).status, 401);
    } finally {
      await owner.query('ROLLBACK');
      if (response) await response;
    }
    await app.close();
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
    admin = await login('admin@example.test');
    assert.deepEqual((await json(await request('academics/groups/' + group.id), 200)).group, group);
    assert.deepEqual(
      (await json(await request('academics/periods/' + period.id), 200)).period,
      period,
    );
  });
});
