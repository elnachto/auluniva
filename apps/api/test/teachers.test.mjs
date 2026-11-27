import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Docentes por área: datos reales y permisos por objeto', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupKey = randomBytes(32).toString('base64url'),
    webOrigin = 'http://127.0.0.1:3000',
    password = 'Una contraseña docente de prueba 2026!';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    admin,
    institution,
    areaA,
    childA,
    areaB,
    foreignUnit,
    foreignTeacher,
    grant,
    staff,
    reader,
    teacher,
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
  const profile = (unitId = areaA.id) => ({
    unitId,
    name: 'Docente Ω 教師',
    email: 'Teacher@Example.test',
    category: 'Visiting · زائر',
  });
  const edit = (r, changes = {}) => ({
    name: r.name,
    email: r.email,
    category: r.category,
    active: r.active,
    version: r.version,
    ...changes,
  });
  const assignment = (r, changes = {}) => ({
    unitId: r.unitId,
    title: r.title,
    capabilities: r.capabilities,
    includeDescendants: r.includeDescendants,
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
        { name: 'Prueba docente', code: 'teachers-test' },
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
    const unit = async (name, code, parentId = null) =>
      (
        await json(
          await request('organization/units', 'POST', { name, code, kind: 'Department', parentId }),
          201,
        )
      ).unit;
    areaA = await unit('Area A', 'area-a');
    childA = await unit('Team A', 'team-a', areaA.id);
    areaB = await unit('Area B', 'area-b');
    const foreign = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-teachers') RETURNING id",
      )
    ).rows[0].id;
    foreignUnit = (
      await owner.query(
        "INSERT INTO auluniva.organizational_units(institution_id,name,code,kind) VALUES($1,'Foreign','foreign','Area') RETURNING id",
        [foreign],
      )
    ).rows[0].id;
    foreignTeacher = (
      await owner.query(
        "INSERT INTO auluniva.teachers(institution_id,unit_id,name,email,category) VALUES($1,$2,'Private','private@example.test','Private') RETURNING id",
        [foreign, foreignUnit],
      )
    ).rows[0].id;
    async function responsible(email, capabilities, descendants) {
      const invitation = await json(
        await request('responsibilities', 'POST', {
          name: 'Director',
          email,
          unitId: areaA.id,
          title: 'Director',
          capabilities,
          includeDescendants: descendants,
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
      return { cookie: await login(email), row: invitation.responsibility };
    }
    const full = await responsible(
      'staff@example.test',
      ['organization:read', 'teacher:read', 'teacher:manage'],
      true,
    );
    staff = full.cookie;
    grant = full.row;
    reader = (
      await responsible('reader@example.test', ['organization:read', 'teacher:read'], false)
    ).cookie;
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  test('guardia, origen y validación estricta sin asignar cuentas ni autoridad', async () => {
    assert.equal((await request('teachers?unitId=' + areaA.id, 'GET', undefined, '')).status, 401);
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.example' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request('teachers', 'POST', profile(), admin, headers)).status, 403);
    for (const changes of [
      { role: 'administrator' },
      { institutionId: institution },
      { userId: randomUUID() },
      { capabilities: ['grades:write'] },
      { name: 'X' },
      { name: 'Control\u0000' },
      { email: 'invalid' },
      { category: 'x'.repeat(101) },
      { active: false },
    ])
      assert.equal((await request('teachers', 'POST', { ...profile(), ...changes })).status, 400);
    for (const query of [
      'unitId=wrong',
      'unitId=' + areaA.id + '&after=wrong',
      'unitId=' + areaA.id + '&institutionId=' + institution,
    ])
      assert.equal((await request('teachers?' + query)).status, 400);
    const bad = {
      unitId: areaA.id,
      title: 'Director',
      name: 'Bad',
      email: 'bad@example.test',
      capabilities: ['organization:read', 'teacher:manage'],
      includeDescendants: false,
    };
    assert.equal((await request('responsibilities', 'POST', bad)).status, 400);
    await assert.rejects(
      runtime.query(
        "INSERT INTO auluniva.responsibilities(institution_id,user_id,unit_id,title,capabilities) VALUES($1,$2,$3,'Bad',ARRAY['organization:read','teacher:manage'])",
        [institution, grant.user.id, areaA.id],
      ),
      (e) => e.code === '23514',
    );
  });
  test('registro normalizado, sin cuenta; auditoría atómica sin repetir datos personales', async () => {
    const before = (await owner.query('SELECT count(*)::int AS n FROM auluniva.users')).rows[0].n;
    teacher = (await json(await request('teachers', 'POST', profile(), staff), 201)).teacher;
    assert.equal(teacher.name, 'Docente Ω 教師');
    assert.equal(teacher.email, 'teacher@example.test');
    assert.equal(teacher.category, 'Visiting · زائر');
    assert.equal(teacher.version, 1);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.users')).rows[0].n,
      before,
    );
    const event = (
      await owner.query('SELECT * FROM auluniva.teacher_events WHERE teacher_id=$1', [teacher.id])
    ).rows[0];
    assert.equal(event.actor_user_id, grant.user.id);
    assert.equal(event.action, 'teacher.created');
    assert.doesNotMatch(JSON.stringify(event.changes), /example|Docente|password|token/);
    const empty = (
      await json(
        await request('teachers', 'POST', {
          unitId: areaA.id,
          name: 'Sin contacto',
          email: null,
          category: '',
        }),
        201,
      )
    ).teacher;
    assert.equal(empty.email, null);
    assert.equal(empty.category, '');
  });
  test('lecturas por objeto: hermanos, ajenos e inexistentes indistinguibles', async () => {
    const hidden = (await json(await request('teachers', 'POST', profile(areaB.id)), 201)).teacher;
    const failures = await Promise.all(
      [hidden.id, foreignTeacher, randomUUID()].map((id) =>
        request('teachers/' + id, 'GET', undefined, staff),
      ),
    );
    assert.deepEqual(
      failures.map((r) => r.status),
      [404, 404, 404],
    );
    const bodies = await Promise.all(failures.map((r) => r.json()));
    assert.deepEqual(bodies[0], bodies[1]);
    assert.deepEqual(bodies[1], bodies[2]);
    for (const id of [areaB.id, foreignUnit, randomUUID()])
      assert.equal((await request('teachers?unitId=' + id, 'GET', undefined, staff)).status, 404);
    const page = await json(
      await request('teachers?unitId=' + areaA.id, 'GET', undefined, reader),
      200,
    );
    assert.ok(page.teachers.some((r) => r.id === teacher.id));
    assert.doesNotMatch(
      JSON.stringify(page),
      /private@example|Private|institution_id|password_hash/,
    );
    assert.equal(
      (await request('teachers?unitId=' + childA.id, 'GET', undefined, reader)).status,
      404,
    );
    await json(await request('teachers?unitId=' + childA.id, 'GET', undefined, staff), 200);
  });
  test('permisos independientes; la categoría y gestionar docentes no delegan ni mueven', async () => {
    assert.equal((await request('teachers', 'POST', profile(), reader)).status, 403);
    assert.equal(
      (await request('teachers/' + teacher.id, 'PATCH', edit(teacher), reader)).status,
      403,
    );
    for (const id of [areaB.id, foreignUnit, randomUUID()])
      assert.equal((await request('teachers', 'POST', profile(id), staff)).status, 404);
    assert.equal(
      (await request('teachers/' + teacher.id, 'PATCH', edit(teacher, { unitId: areaB.id }), staff))
        .status,
      400,
    );
    teacher = (
      await json(
        await request(
          'teachers/' + teacher.id,
          'PATCH',
          edit(teacher, { category: 'Administrator', active: false }),
          staff,
        ),
        200,
      )
    ).teacher;
    assert.equal(teacher.active, false);
    assert.equal(teacher.category, 'Administrator');
    for (const path of ['responsibilities?unitId=' + areaA.id, 'courses', 'appearance/manage'])
      assert.equal((await request(path, 'GET', undefined, staff)).status, 403);
    assert.equal(
      (
        await request(
          'organization/units',
          'POST',
          { name: 'Forbidden', code: 'forbidden', kind: 'Area', parentId: areaA.id },
          staff,
        )
      ).status,
      403,
    );
    assert.equal(
      (await request('identity/login', 'POST', { email: teacher.email, password }, '')).status,
      401,
    );
  });
  test('versiones, concurrencia y reactivación del registro sin sobrescritura silenciosa', async () => {
    const responses = await Promise.all(
      ['One', 'Two'].map((name) =>
        request('teachers/' + teacher.id, 'PATCH', edit(teacher, { name, active: true }), staff),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    teacher = (await json(await request('teachers/' + teacher.id, 'GET', undefined, staff), 200))
      .teacher;
    assert.equal(teacher.version, 3);
    assert.equal(teacher.active, true);
    assert.equal(
      (await request('teachers/' + teacher.id, 'PATCH', edit(teacher, { version: 1 }), staff))
        .status,
      409,
    );
    const events = (
      await owner.query(
        'SELECT changes FROM auluniva.teacher_events WHERE teacher_id=$1 ORDER BY occurred_at',
        [teacher.id],
      )
    ).rows;
    assert.equal(events.length, 3);
    assert.ok(events.some((e) => e.changes.fields?.includes('category')));
  });
  test('paginación acotada dentro de la propia área sin incluir descendientes automáticamente', async () => {
    for (let i = 0; i < 23; i++)
      await owner.query(
        "INSERT INTO auluniva.teachers(institution_id,unit_id,name,category) VALUES($1,$2,$3,'')",
        [institution, childA.id, 'Teacher ' + i],
      );
    const ids = [];
    let after = null;
    do {
      const page = await json(
        await request(
          'teachers?unitId=' + childA.id + (after ? '&after=' + after : ''),
          'GET',
          undefined,
          staff,
        ),
        200,
      );
      assert.ok(page.teachers.length <= 20);
      ids.push(...page.teachers.map((r) => r.id));
      after = page.nextCursor;
    } while (after);
    assert.equal(ids.length, 23);
    assert.equal(new Set(ids).size, 23);
    assert.ok(!ids.includes(teacher.id));
  });
  test('fallo de auditoría revierte creación y edición; SQL mantiene privilegios limitados', async () => {
    await owner.query('REVOKE INSERT ON auluniva.teacher_events FROM auluniva_app');
    const before = (await owner.query('SELECT count(*)::int AS n FROM auluniva.teachers')).rows[0]
      .n;
    try {
      assert.equal((await request('teachers', 'POST', profile(), staff)).status, 503);
      assert.equal(
        (
          await request(
            'teachers/' + teacher.id,
            'PATCH',
            edit(teacher, { name: 'Lost edit' }),
            staff,
          )
        ).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.teacher_events TO auluniva_app');
    }
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.teachers')).rows[0].n,
      before,
    );
    const saved = (
      await json(await request('teachers/' + teacher.id, 'GET', undefined, staff), 200)
    ).teacher;
    assert.equal(saved.name, teacher.name);
    assert.equal(saved.version, teacher.version);
    for (const sql of [
      'DELETE FROM auluniva.teachers',
      'UPDATE auluniva.teachers SET unit_id=unit_id',
      'UPDATE auluniva.teachers SET institution_id=institution_id',
      'SELECT * FROM auluniva.teacher_events',
      'DELETE FROM auluniva.teacher_events',
      'UPDATE auluniva.teacher_events SET action=action',
    ])
      await assert.rejects(runtime.query(sql), (e) => e.code === '42501');
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.teachers(institution_id,unit_id,name) VALUES($1,$2,'Cross institution')",
        [institution, foreignUnit],
      ),
      (e) => e.code === '23503',
    );
  });
  test('revalida permisos tras esperar el bloqueo: una retirada concurrente impide guardar', async () => {
    await owner.query('BEGIN');
    let response;
    try {
      await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      response = request(
        'teachers/' + teacher.id,
        'PATCH',
        edit(teacher, { name: 'Blocked change' }),
        staff,
      );
      const deadline = Date.now() + 3000;
      let waiting = false;
      while (Date.now() < deadline) {
        waiting = Boolean(
          (
            await owner.query(
              "SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted AND database=(SELECT oid FROM pg_database WHERE datname=current_database())",
            )
          ).rowCount,
        );
        if (waiting) break;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      assert.equal(waiting, true, 'La escritura debe estar esperando el bloqueo institucional.');
      await owner.query(
        "UPDATE auluniva.responsibilities SET capabilities=ARRAY['organization:read','teacher:read'] WHERE id=$1",
        [grant.id],
      );
      await owner.query('COMMIT');
      assert.equal((await response).status, 403);
      const saved = (await json(await request('teachers/' + teacher.id), 200)).teacher;
      assert.equal(saved.name, teacher.name);
      assert.equal(saved.version, teacher.version);
    } finally {
      await owner.query('ROLLBACK');
      await owner.query(
        "UPDATE auluniva.responsibilities SET capabilities=ARRAY['organization:read','teacher:read','teacher:manage'] WHERE id=$1",
        [grant.id],
      );
      if (response) await response;
    }
  });
  test('reducción viva del alcance y revocación: servicio directo tampoco puede escribir', async () => {
    grant = (
      await json(
        await request(
          'responsibilities/' + grant.id,
          'PATCH',
          assignment(grant, { includeDescendants: false }),
        ),
        200,
      )
    ).responsibility;
    assert.equal(
      (await request('teachers?unitId=' + childA.id, 'GET', undefined, staff)).status,
      404,
    );
    grant = (
      await json(
        await request(
          'responsibilities/' + grant.id,
          'PATCH',
          assignment(grant, { capabilities: ['organization:read', 'teacher:read'] }),
        ),
        200,
      )
    ).responsibility;
    assert.equal(
      (await request('teachers/' + teacher.id, 'PATCH', edit(teacher), staff)).status,
      403,
    );
    const { TeachersService } = await import('../dist/modules/teachers/teachers.service.js');
    const token = staff.split('=').slice(1).join('=');
    await assert.rejects(
      app.get(TeachersService).update(token, teacher.id, edit(teacher)),
      (e) => e.getStatus() === 403,
    );
    grant = (
      await json(
        await request(
          'responsibilities/' + grant.id,
          'PATCH',
          assignment(grant, { active: false }),
        ),
        200,
      )
    ).responsibility;
    assert.equal(
      (await request('teachers?unitId=' + areaA.id, 'GET', undefined, staff)).status,
      401,
    );
    await assert.rejects(
      app.get(TeachersService).create(token, profile()),
      (e) => e.getStatus() === 401,
    );
    assert.equal(
      (await json(await request('teachers/' + teacher.id), 200)).teacher.version,
      teacher.version,
    );
  });
});
