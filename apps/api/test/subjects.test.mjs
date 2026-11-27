import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Catálogo institucional de asignaturas', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`,
    setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000',
    password = 'Una contraseña de asignaturas 2026!';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    admin,
    staff,
    institution,
    foreign,
    subject,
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
  const draft = (code = 'math-101') => ({
    name: 'Matemáticas · 数学',
    code,
    description: 'Conceptos y práctica\nمعرفة',
  });
  const edit = (row, changes = {}) => ({
    name: row.name,
    code: row.code,
    description: row.description,
    active: row.active,
    version: row.version,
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
        { name: 'Subject test', code: 'subjects-test' },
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
        title: 'Administrator of subjects',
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
    const foreignInstitution = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-subjects') RETURNING id",
      )
    ).rows[0].id;
    foreign = (
      await owner.query(
        "INSERT INTO auluniva.subjects(institution_id,name,code,description) VALUES($1,'Private','private','Private information') RETURNING id",
        [foreignInstitution],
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
  test('sesión, origen y entradas estrictas; gestionar docentes no da acceso', async () => {
    assert.equal((await request('subjects', 'GET', undefined, '')).status, 401);
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.example' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request('subjects', 'POST', draft(), admin, headers)).status, 403);
    for (const changes of [
      { institutionId: institution },
      { unitId: randomUUID() },
      { active: false },
      { name: 'X' },
      { name: 'Bad\u0000' },
      { code: 'a' },
      { code: 'bad code' },
      { description: 'x'.repeat(4001) },
      { description: 'Bad\u202e' },
    ])
      assert.equal((await request('subjects', 'POST', { ...draft(), ...changes })).status, 400);
    for (const query of ['after=invalid', 'institutionId=' + institution])
      assert.equal((await request('subjects?' + query)).status, 400);
    assert.equal((await request('subjects', 'GET', undefined, staff)).status, 403);
    assert.equal((await request('subjects', 'POST', draft(), staff)).status, 403);
    const { SubjectsService } = await import('../dist/modules/subjects/subjects.service.js');
    await assert.rejects(
      app.get(SubjectsService).create(staff.split('=').slice(1).join('='), draft()),
      (e) => e.getStatus() === 403,
    );
  });
  test('persistencia normalizada y auditoría; duplicado no crea un segundo registro', async () => {
    subject = (
      await json(
        await request('subjects', 'POST', { ...draft(' MATH-101 '), name: ' Matemáticas · 数学 ' }),
        201,
      )
    ).subject;
    assert.equal(subject.code, 'math-101');
    assert.equal(subject.name, 'Matemáticas · 数学');
    assert.equal(subject.version, 1);
    assert.equal(subject.active, true);
    const duplicate = await json(await request('subjects', 'POST', draft('MATH-101')), 409);
    assert.equal(duplicate.errorCode, 'SUBJECT_DUPLICATE_CODE');
    const events = (
      await owner.query('SELECT * FROM auluniva.subject_events WHERE subject_id=$1', [subject.id])
    ).rows;
    assert.equal(events.length, 1);
    assert.equal(events[0].changes.after.description, subject.description);
    assert.equal(events[0].institution_id, institution);
    assert.doesNotMatch(JSON.stringify(subject), /institution_id|password|token/);
  });
  test('IDs ajenos e inexistentes producen la misma respuesta; sin cuentas ni cursos implícitos', async () => {
    const failures = await Promise.all(
      [foreign, randomUUID()].map((id) => request('subjects/' + id)),
    );
    assert.deepEqual(
      failures.map((r) => r.status),
      [404, 404],
    );
    assert.deepEqual(await failures[0].json(), await failures[1].json());
    assert.equal((await request('subjects/' + foreign, 'PATCH', edit(subject))).status, 404);
    assert.equal(
      (await request('subjects/' + subject.id, 'PATCH', edit(subject), staff)).status,
      403,
    );
    const page = await json(await request('subjects'), 200);
    assert.doesNotMatch(JSON.stringify(page), /Private information/);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.courses')).rows[0].n,
      0,
    );
  });
  test('concurrencia, edición e inactividad conservan el ID y rechazan versiones antiguas', async () => {
    for (const change of [{ version: 0 }, { active: 'false' }, { role: 'admin' }, { version: 1.5 }])
      assert.equal(
        (await request('subjects/' + subject.id, 'PATCH', edit(subject, change))).status,
        400,
      );
    const responses = await Promise.all(
      ['One', 'Two'].map((name) =>
        request('subjects/' + subject.id, 'PATCH', edit(subject, { name, active: false })),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    subject = (await json(await request('subjects/' + subject.id), 200)).subject;
    assert.equal(subject.version, 2);
    assert.equal(subject.active, false);
    assert.equal(
      (await request('subjects/' + subject.id, 'PATCH', edit(subject, { version: 1 }))).status,
      409,
    );
    subject = (
      await json(
        await request('subjects/' + subject.id, 'PATCH', edit(subject, { active: true })),
        200,
      )
    ).subject;
    assert.equal(subject.version, 3);
    const other = (await json(await request('subjects', 'POST', draft('other')), 201)).subject;
    assert.equal(
      (await request('subjects/' + other.id, 'PATCH', edit(other, { code: subject.code }))).status,
      409,
    );
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.subject_events WHERE subject_id=$1',
          [subject.id],
        )
      ).rows[0].n,
      3,
    );
  });
  test('paginación acotada con filtro institucional previo', async () => {
    for (let i = 0; i < 23; i++)
      await owner.query(
        'INSERT INTO auluniva.subjects(institution_id,name,code) VALUES($1,$2,$3)',
        [institution, 'Subject ' + i, 'page-' + i],
      );
    const ids = [];
    let after = null;
    do {
      const p = await json(await request('subjects' + (after ? '?after=' + after : '')), 200);
      assert.ok(p.subjects.length <= 20);
      ids.push(...p.subjects.map((r) => r.id));
      after = p.nextCursor;
    } while (after);
    assert.equal(ids.length, 25);
    assert.equal(new Set(ids).size, 25);
    assert.ok(!ids.includes(foreign));
  });
  test('auditoría atómica, privilegios SQL y claves institucionales', async () => {
    await owner.query('REVOKE INSERT ON auluniva.subject_events FROM auluniva_app');
    try {
      assert.equal((await request('subjects', 'POST', draft('rollback'))).status, 503);
      assert.equal(
        (await request('subjects/' + subject.id, 'PATCH', edit(subject, { name: 'Lost edit' })))
          .status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.subject_events TO auluniva_app');
    }
    assert.equal(
      (await owner.query("SELECT count(*)::int AS n FROM auluniva.subjects WHERE code='rollback'"))
        .rows[0].n,
      0,
    );
    assert.deepEqual((await json(await request('subjects/' + subject.id), 200)).subject, subject);
    for (const sql of [
      'DELETE FROM auluniva.subjects',
      'UPDATE auluniva.subjects SET institution_id=institution_id',
      'SELECT * FROM auluniva.subject_events',
      'DELETE FROM auluniva.subject_events',
    ])
      await assert.rejects(runtime.query(sql), (e) => e.code === '42501');
    const actor = (await json(await request('identity/session'), 200)).user.id;
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.subject_events(institution_id,subject_id,actor_user_id,action,changes) VALUES($1,$2,$3,'subject.created','{}')",
        [institution, foreign, actor],
      ),
      (e) => e.code === '23503',
    );
  });
  test('revocación mientras una escritura espera el bloqueo impide guardar', async () => {
    await owner.query('BEGIN');
    let response;
    try {
      await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      response = request(
        'subjects/' + subject.id,
        'PATCH',
        edit(subject, { name: 'Blocked change' }),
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
      assert.equal(waiting, true);
      await owner.query('DELETE FROM auluniva.sessions');
      await owner.query('COMMIT');
      assert.equal((await response).status, 401);
    } finally {
      await owner.query('ROLLBACK');
      if (response) await response;
    }
    admin = await login('admin@example.test');
    assert.deepEqual((await json(await request('subjects/' + subject.id), 200)).subject, subject);
  });
});
