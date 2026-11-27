import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Module, SetMetadata } from '@nestjs/common';
import { migrate } from '../scripts/migrate.mjs';

describe('Organización y autorización con PostgreSQL aislado', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000';
  const credentials = {
    name: 'Cuenta aislada',
    email: 'organization@example.test',
    password: 'Una institución y muchas formas de aprender!',
  };
  const unitInput = { name: 'Campus Central', code: 'central', kind: 'Campus' };
  const hash = (value) => createHash('sha256').update(value).digest('hex');
  let maintenance,
    owner,
    runtime,
    app,
    TestModule,
    origin,
    cookie,
    activeId,
    userId,
    foreignId,
    foreignUnitId,
    unitId,
    created = false;

  const request = (path = 'organization/units', method = 'GET', body, headers = {}) =>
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
    app = await NestFactory.create(TestModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  }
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
    const { AppModule } = await import('../dist/app.module.js');
    // Rutas exclusivamente de prueba: una sin política y otra con permiso desconocido.
    class UndeclaredController {
      forgotten() {
        return { leaked: true };
      }
      unknown() {
        return { leaked: true };
      }
    }
    Controller('test-access')(UndeclaredController);
    Get('forgotten')(
      UndeclaredController.prototype,
      'forgotten',
      Object.getOwnPropertyDescriptor(UndeclaredController.prototype, 'forgotten'),
    );
    Get('unknown')(
      UndeclaredController.prototype,
      'unknown',
      Object.getOwnPropertyDescriptor(UndeclaredController.prototype, 'unknown'),
    );
    SetMetadata('auluniva:access', 'grades:write')(
      UndeclaredController.prototype,
      'unknown',
      Object.getOwnPropertyDescriptor(UndeclaredController.prototype, 'unknown'),
    );
    TestModule = class {};
    Module({ imports: [AppModule], controllers: [UndeclaredController] })(TestModule);
    await start();
    let response = await request(
      'installation/institution',
      'POST',
      { name: 'Institución aislada', code: 'organization-test' },
      { Authorization: `Bearer ${setupKey}` },
    );
    assert.equal(response.status, 201);
    response = await request('identity/administrator', 'POST', credentials, {
      Authorization: `Bearer ${setupKey}`,
    });
    assert.equal(response.status, 201);
    response = await request('identity/login', 'POST', {
      email: credentials.email,
      password: credentials.password,
    });
    assert.equal(response.status, 200);
    cookie = response.headers.get('set-cookie').split(';')[0];
    const session = await (await request('identity/session')).json();
    activeId = session.institution.id;
    userId = session.user.id;
    foreignId = (
      await owner.query(
        "INSERT INTO auluniva.institutions (name, code) VALUES ('Otra aislada', 'foreign') RETURNING id",
      )
    ).rows[0].id;
    foreignUnitId = (
      await owner.query(
        "INSERT INTO auluniva.organizational_units (institution_id, name, code, kind) VALUES ($1, 'Unidad privada ajena', 'central', 'Campus') RETURNING id",
        [foreignId],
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

  test('sesión ausente o inventada no lee ni crea, aunque afirme un rol', async () => {
    for (const headers of [
      { Cookie: '' },
      {
        Cookie: 'auluniva_session=' + randomBytes(32).toString('base64url'),
        'X-Role': 'administrator',
      },
    ]) {
      for (const [method, body] of [
        ['GET', undefined],
        ['POST', unitInput],
      ]) {
        const response = await request(undefined, method, body, headers);
        assert.equal(response.status, 401);
        assert.match(response.headers.get('cache-control'), /no-store/);
        assert.doesNotMatch(
          await response.text(),
          /Unidad privada|password_hash|token_hash|organization@example/,
        );
      }
    }
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.organizational_units WHERE institution_id = $1',
          [activeId],
        )
      ).rows[0].n,
      0,
    );
  });

  test('rutas sin política y permisos desconocidos se rechazan incluso a administradores', async () => {
    for (const path of ['test-access/forgotten', 'test-access/unknown']) {
      for (const headers of [{}, { Cookie: '' }]) {
        const response = await request(path, 'GET', undefined, headers);
        assert.ok([401, 403].includes(response.status));
        assert.doesNotMatch(await response.text(), /leaked/);
      }
    }
    const { permits } = await import('../dist/modules/identity/access.policy.js');
    assert.equal(permits('student', 'organization:create'), false);
    assert.equal(permits('administrator', 'grades:write'), false);
  });

  test('mutaciones rechazan CSRF y campos que intentan asignar institución, usuario o permisos', async () => {
    for (const headers of [
      { Origin: 'https://ajena.example' },
      { Origin: '' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request(undefined, 'POST', unitInput, headers)).status, 403);
    for (const field of ['institutionId', 'institution_id', 'userId', 'role', 'id', 'createdAt'])
      assert.equal(
        (await request(undefined, 'POST', { ...unitInput, [field]: foreignId })).status,
        400,
      );
    for (const input of [
      { ...unitInput, code: '../privado' },
      { ...unitInput, name: 'x'.repeat(161) },
      { ...unitInput, kind: 'x' },
      { ...unitInput, name: 'Mal\u0000nombre' },
      [],
    ])
      assert.equal((await request(undefined, 'POST', input)).status, 400);
  });

  test('creación persistente y auditoría atómica con actor e institución del servidor', async () => {
    const response = await request(undefined, 'POST', unitInput);
    assert.equal(response.status, 201);
    const data = await response.json();
    unitId = data.unit.id;
    assert.equal(data.unit.kind, 'Campus');
    assert.deepEqual(Object.keys(data.unit).sort(), [
      'code',
      'createdAt',
      'id',
      'kind',
      'name',
      'parentId',
      'updatedAt',
      'version',
    ]);
    assert.equal(data.unit.parentId, null);
    assert.equal(data.unit.version, 1);
    assert.equal(data.unit.createdAt, data.unit.updatedAt);
    const events = await owner.query(
      'SELECT institution_id, actor_user_id, unit_id, action FROM auluniva.organization_events',
    );
    assert.deepEqual(events.rows, [
      { institution_id: activeId, actor_user_id: userId, unit_id: unitId, action: 'unit.created' },
    ]);
    const visible = await (await request()).json();
    assert.equal(visible.units.length, 1);
    assert.equal(visible.units[0].id, unitId);
    assert.equal((await request('organization/units/' + unitId)).status, 200);
    await app.close();
    await start();
    assert.equal((await request('organization/units/' + unitId)).status, 200);
  });

  test('identificadores ajenos e inexistentes responden igual y no filtran existencia', async () => {
    const responses = await Promise.all([
      request('organization/units/' + foreignUnitId),
      request('organization/units/' + randomUUID()),
    ]);
    assert.deepEqual(
      responses.map((r) => r.status),
      [404, 404],
    );
    assert.deepEqual(await responses[0].json(), await responses[1].json());
    assert.equal((await request('organization/units?institutionId=' + foreignId)).status, 400);
    assert.equal((await request('organization/units/not-a-uuid')).status, 400);
  });

  test('sesión legítima de otra institución no puede actuar en esta instalación', async () => {
    await owner.query(
      "INSERT INTO auluniva.institution_memberships (institution_id, user_id, role) VALUES ($1, $2, 'administrator')",
      [foreignId, userId],
    );
    const token = randomBytes(32).toString('base64url');
    await owner.query(
      "INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, expires_at) VALUES ($1, $2, $3, now() + interval '1 hour')",
      [hash(token), foreignId, userId],
    );
    for (const [method, body] of [
      ['GET', undefined],
      ['POST', unitInput],
    ])
      assert.equal(
        (await request(undefined, method, body, { Cookie: 'auluniva_session=' + token })).status,
        401,
      );
    assert.equal(
      (
        await request(
          'organization/units/' + unitId,
          'PATCH',
          { ...unitInput, version: 1 },
          { Cookie: 'auluniva_session=' + token },
        )
      ).status,
      401,
    );
  });

  test('código repetido y creaciones concurrentes guardan solo una unidad y un evento', async () => {
    assert.equal((await request(undefined, 'POST', unitInput)).status, 409);
    const responses = await Promise.all([
      request(undefined, 'POST', { ...unitInput, code: 'concurrent' }),
      request(undefined, 'POST', { ...unitInput, code: 'concurrent' }),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.organization_events')).rows[0].n,
      2,
    );
  });

  test('si falla la auditoría, no queda una unidad parcialmente creada ni un error SQL público', async () => {
    await owner.query('REVOKE INSERT ON auluniva.organization_events FROM auluniva_app');
    try {
      const response = await request(undefined, 'POST', { ...unitInput, code: 'rollback' });
      assert.equal(response.status, 503);
      assert.doesNotMatch(
        await response.text(),
        /permission denied|auluniva_app|INSERT INTO|organization_events/,
      );
      assert.equal(
        (
          await owner.query(
            "SELECT count(*)::int AS n FROM auluniva.organizational_units WHERE code = 'rollback'",
          )
        ).rows[0].n,
        0,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.organization_events TO auluniva_app');
    }
  });

  test('la API solo edita columnas permitidas y no borra ni lee/altera auditoría; relaciones cruzadas fallan', async () => {
    for (const sql of [
      'UPDATE auluniva.organizational_units SET institution_id = institution_id',
      'UPDATE auluniva.organizational_units SET id = id',
      'UPDATE auluniva.organizational_units SET created_at = now()',
      'DELETE FROM auluniva.organizational_units',
      'SELECT * FROM auluniva.organization_events',
      "UPDATE auluniva.organization_events SET action = 'unit.created'",
      'DELETE FROM auluniva.organization_events',
    ])
      await assert.rejects(runtime.query(sql), { code: '42501' });
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.organization_events (institution_id, actor_user_id, unit_id, action) VALUES ($1, $2, $3, 'unit.created')",
        [activeId, userId, foreignUnitId],
      ),
      { code: '23503' },
    );
    for (const method of ['PUT', 'DELETE'])
      assert.equal((await request('organization/units/' + unitId, method, unitInput)).status, 404);
  });

  test('edición verifica sesión, permiso, origen, campos y alcance de objeto', async () => {
    const body = { ...unitInput, version: 1 };
    assert.equal((await request('organization/units/invalid', 'PATCH', body)).status, 400);
    for (const headers of [
      { Cookie: '' },
      {
        Cookie: 'auluniva_session=' + randomBytes(32).toString('base64url'),
        'X-Role': 'administrator',
      },
    ])
      assert.equal(
        (await request('organization/units/' + unitId, 'PATCH', body, headers)).status,
        401,
      );
    for (const headers of [
      { Origin: 'https://ajena.example' },
      { Origin: '' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (await request('organization/units/' + unitId, 'PATCH', body, headers)).status,
        403,
      );
    for (const input of [
      { ...body, institutionId: foreignId },
      { ...body, role: 'administrator' },
      { ...body, id: unitId },
      { ...body, updatedAt: new Date().toISOString() },
      { ...body, version: 0 },
      { ...body, version: '1' },
      { ...body, version: 1.5 },
      unitInput,
      { ...body, name: 'Mal\u0000nombre' },
      { ...body, kind: 'x' },
      { ...body, code: '../privado' },
    ])
      assert.equal((await request('organization/units/' + unitId, 'PATCH', input)).status, 400);
    const responses = await Promise.all([
      request('organization/units/' + foreignUnitId, 'PATCH', body),
      request('organization/units/' + randomUUID(), 'PATCH', body),
    ]);
    assert.deepEqual(
      responses.map((r) => r.status),
      [404, 404],
    );
    assert.deepEqual(await responses[0].json(), await responses[1].json());
    const { permits } = await import('../dist/modules/identity/access.policy.js');
    assert.equal(permits('student', 'organization:update'), false);
    assert.equal(permits('administrator', 'organization:update'), true);
  });

  test('edición persistente con historial anterior/nuevo, versión y actor del servidor', async () => {
    const before = (await (await request('organization/units/' + unitId)).json()).unit;
    const input = {
      name: 'Campus 北 · المركز <b>literal</b>',
      kind: 'Centro académico',
      code: 'CENTRAL-EDIT',
      version: before.version,
    };
    const response = await request('organization/units/' + unitId, 'PATCH', input);
    assert.equal(response.status, 200);
    const { unit } = await response.json();
    assert.equal(unit.id, unitId);
    assert.equal(unit.code, 'central-edit');
    assert.equal(unit.version, 2);
    assert.equal(unit.name, input.name);
    assert.equal(unit.createdAt, before.createdAt);
    assert.ok(Date.parse(unit.updatedAt) >= Date.parse(before.updatedAt));
    const event = (
      await owner.query(
        "SELECT institution_id, actor_user_id, unit_id, changes FROM auluniva.organization_events WHERE action = 'unit.updated' AND unit_id = $1",
        [unitId],
      )
    ).rows[0];
    assert.deepEqual(event, {
      institution_id: activeId,
      actor_user_id: userId,
      unit_id: unitId,
      changes: {
        before: { name: before.name, kind: before.kind, code: before.code, version: 1 },
        after: { name: unit.name, kind: unit.kind, code: unit.code, version: 2 },
      },
    });
    await app.close();
    await start();
    assert.deepEqual((await (await request('organization/units/' + unitId)).json()).unit, unit);
  });

  test('versión obsoleta y código duplicado no cambian datos ni crean eventos', async () => {
    const before = (await (await request('organization/units/' + unitId)).json()).unit;
    const count = (await owner.query('SELECT count(*)::int AS n FROM auluniva.organization_events'))
      .rows[0].n;
    let response = await request('organization/units/' + unitId, 'PATCH', {
      ...unitInput,
      version: 1,
    });
    assert.equal(response.status, 409);
    assert.equal((await response.json()).errorCode, 'VERSION_CONFLICT');
    response = await request('organization/units/' + unitId, 'PATCH', {
      ...unitInput,
      code: 'concurrent',
      version: before.version,
    });
    assert.equal(response.status, 409);
    assert.equal((await response.json()).errorCode, 'DUPLICATE_CODE');
    assert.deepEqual((await (await request('organization/units/' + unitId)).json()).unit, before);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.organization_events')).rows[0].n,
      count,
    );
  });

  test('dos ediciones simultáneas de la misma versión guardan una sola y auditan una sola', async () => {
    const before = (await (await request('organization/units/' + unitId)).json()).unit;
    const count = (await owner.query('SELECT count(*)::int AS n FROM auluniva.organization_events'))
      .rows[0].n;
    const responses = await Promise.all(
      ['Edición primera', 'Edición segunda'].map((name) =>
        request('organization/units/' + unitId, 'PATCH', {
          name,
          kind: before.kind,
          code: before.code,
          version: before.version,
        }),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    const saved = (await (await request('organization/units/' + unitId)).json()).unit;
    assert.equal(saved.version, before.version + 1);
    assert.ok(['Edición primera', 'Edición segunda'].includes(saved.name));
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.organization_events')).rows[0].n,
      count + 1,
    );
  });

  test('si falla auditoría de edición, se revierten los campos y versión sin filtrar SQL', async () => {
    const before = (await (await request('organization/units/' + unitId)).json()).unit;
    await owner.query('REVOKE INSERT ON auluniva.organization_events FROM auluniva_app');
    try {
      const response = await request('organization/units/' + unitId, 'PATCH', {
        name: 'No debe quedar',
        code: before.code,
        kind: before.kind,
        version: before.version,
      });
      assert.equal(response.status, 503);
      assert.doesNotMatch(
        await response.text(),
        /permission denied|auluniva_app|UPDATE|organization_events/,
      );
      assert.deepEqual((await (await request('organization/units/' + unitId)).json()).unit, before);
    } finally {
      await owner.query('GRANT INSERT ON auluniva.organization_events TO auluniva_app');
    }
  });

  test('tipo personalizado, SQL parametrizado y páginas acotadas sin datos ajenos', async () => {
    const input = {
      name: "Centro O'Hara <b>literal</b>",
      kind: 'Laboratorio interdisciplinario',
      code: 'custom',
    };
    assert.equal((await request(undefined, 'POST', input)).status, 201);
    for (let i = 0; i < 22; i++)
      await owner.query(
        "INSERT INTO auluniva.organizational_units (institution_id, name, code, kind) VALUES ($1, 'Paginada', $2, 'Unidad')",
        [activeId, 'page-' + i],
      );
    let cursor = null;
    const ids = [];
    do {
      const page = await (
        await request('organization/units' + (cursor ? '?after=' + cursor : ''))
      ).json();
      assert.ok(page.units.length <= 20);
      ids.push(...page.units.map((unit) => unit.id));
      cursor = page.nextCursor;
    } while (cursor);
    assert.equal(ids.length, 25);
    assert.equal(new Set(ids).size, 25);
    assert.equal(ids.includes(foreignUnitId), false);
    assert.equal((await request('organization/units?after=invalid')).status, 400);
  });

  test('caducidad y pérdida de rol rechazan lecturas y escrituras sin depender de la interfaz', async () => {
    const expired = randomBytes(32).toString('base64url');
    await owner.query(
      "INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, created_at, expires_at) VALUES ($1, $2, $3, now() - interval '2 days', now() - interval '1 day')",
      [hash(expired), activeId, userId],
    );
    for (const [method, body] of [
      ['GET', undefined],
      ['POST', unitInput],
    ])
      assert.equal(
        (await request(undefined, method, body, { Cookie: 'auluniva_session=' + expired })).status,
        401,
      );
    assert.equal(
      (
        await request(
          'organization/units/' + unitId,
          'PATCH',
          { ...unitInput, version: 1 },
          { Cookie: 'auluniva_session=' + expired },
        )
      ).status,
      401,
    );
    // Solo la base temporal admite este rol de prueba; la migración real sigue cerrada.
    await owner.query(
      'ALTER TABLE auluniva.institution_memberships DROP CONSTRAINT institution_memberships_role_check',
    );
    await owner.query(
      "UPDATE auluniva.institution_memberships SET role = 'student' WHERE institution_id = $1 AND user_id = $2",
      [activeId, userId],
    );
    try {
      for (const [method, body] of [
        ['GET', undefined],
        ['POST', unitInput],
      ])
        assert.equal((await request(undefined, method, body)).status, 401);
      assert.equal(
        (await request('organization/units/' + unitId, 'PATCH', { ...unitInput, version: 1 }))
          .status,
        401,
      );
    } finally {
      await owner.query(
        "UPDATE auluniva.institution_memberships SET role = 'administrator' WHERE institution_id = $1 AND user_id = $2",
        [activeId, userId],
      );
    }
  });

  test('cierre revoca acceso y servicio de creación también verifica sesión', async () => {
    const { OrganizationService } =
      await import('../dist/modules/organization/organization.service.js');
    assert.equal((await request('identity/logout', 'POST', {})).status, 200);
    for (const [method, body] of [
      ['GET', undefined],
      ['POST', { ...unitInput, code: 'revoked' }],
    ])
      assert.equal((await request(undefined, method, body)).status, 401);
    await assert.rejects(
      app.get(OrganizationService).create(cookie.split('=')[1], { ...unitInput, code: 'direct' }),
      (error) => error.getStatus() === 401,
    );
    assert.equal(
      (await request('organization/units/' + unitId, 'PATCH', { ...unitInput, version: 1 })).status,
      401,
    );
    await assert.rejects(
      app
        .get(OrganizationService)
        .update(cookie.split('=')[1], unitId, { ...unitInput, version: 1 }),
      (error) => error.getStatus() === 401,
    );
    const response = await request('health/live', 'GET', undefined, { Cookie: '' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('x-powered-by'), null);
  });
});
