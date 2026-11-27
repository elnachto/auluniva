import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Estructura flexible y límites institucionales', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000';
  const credentials = {
    name: 'Responsable de prueba',
    email: 'structure@example.test',
    password: 'Cada área conserva un alcance propio y limitado!',
  };
  let maintenance,
    owner,
    runtime,
    runtimeUrl,
    app,
    origin,
    cookie,
    institutionId,
    foreignId,
    foreignUnit,
    root,
    child,
    leaf,
    created = false;
  const request = (path = '', method = 'GET', body, headers = {}) =>
    fetch(`${origin}/api/v1/organization/units${path}`, {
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
  const input = (code, parentId = null) => ({
    name: 'Área ' + code,
    code,
    kind: 'Equipo propio',
    parentId,
  });
  async function create(code, parentId = null) {
    const response = await request('', 'POST', input(code, parentId));
    assert.equal(response.status, 201, await response.clone().text());
    return (await response.json()).unit;
  }
  async function read(id) {
    const response = await request('/' + id);
    assert.equal(response.status, 200);
    return (await response.json()).unit;
  }
  async function move(unit, parentId) {
    return request('/' + unit.id, 'PATCH', {
      ...input(unit.code, parentId),
      name: unit.name,
      kind: unit.kind,
      version: unit.version,
    });
  }
  const eventCount = async () =>
    (await owner.query('SELECT count(*)::int AS n FROM auluniva.organization_events')).rows[0].n;

  before(async () => {
    const ownerUrl = new URL(
      parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL,
    );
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
    const setup = (path, body, token = false) =>
      fetch(`${origin}/api/v1/${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: webOrigin,
          'X-Auluniva-Client': 'web',
          ...(token ? { Authorization: `Bearer ${setupKey}` } : {}),
        },
        body: JSON.stringify(body),
      });
    assert.equal(
      (
        await setup(
          'installation/institution',
          { name: 'Institución temporal', code: 'structure' },
          true,
        )
      ).status,
      201,
    );
    assert.equal((await setup('identity/administrator', credentials, true)).status, 201);
    const login = await setup('identity/login', {
      email: credentials.email,
      password: credentials.password,
    });
    assert.equal(login.status, 200);
    cookie = login.headers.get('set-cookie').split(';')[0];
    institutionId = (
      await owner.query("SELECT id FROM auluniva.institutions WHERE code = 'structure'")
    ).rows[0].id;
    foreignId = (
      await owner.query(
        "INSERT INTO auluniva.institutions (name, code) VALUES ('Privada ajena', 'foreign') RETURNING id",
      )
    ).rows[0].id;
    foreignUnit = (
      await owner.query(
        "INSERT INTO auluniva.organizational_units (institution_id, name, code, kind) VALUES ($1, 'Nombre confidencial ajeno', 'foreign', 'Sector') RETURNING id",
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

  test('tipos libres, varias raíces y tres niveles sin imponer campus/facultad/carrera', async () => {
    root = await create('raiz');
    child = await create('equipo', root.id);
    leaf = await create('subequipo', child.id);
    await create('segunda-raiz');
    assert.equal(root.parentId, null);
    assert.equal(child.parentId, root.id);
    assert.equal(leaf.parentId, child.id);
    const top = await (await request('?parent=root')).json();
    assert.equal(top.units.length, 2);
    assert.deepEqual(
      (await (await request('?parent=' + root.id)).json()).units.map((unit) => unit.id),
      [child.id],
    );
    assert.equal((await (await request()).json()).units.length, 4);
  });

  test('parentId y filtro admiten solo UUID o raíz explícita, sin campos de privilegios', async () => {
    for (const value of ['', 'root', 'not-uuid', [], 123, {}])
      assert.equal(
        (await request('', 'POST', { ...input('invalid'), parentId: value })).status,
        400,
      );
    for (const query of [
      'parent=invalid',
      'parent=',
      'parent=root&parent=root',
      'parent=root&institutionId=' + foreignId,
      'parent=root&after=invalid',
    ])
      assert.equal((await request('?' + query)).status, 400);
    for (const field of ['role', 'permissions', 'includeDescendants', 'institutionId'])
      assert.equal(
        (await request('', 'POST', { ...input('invalid'), [field]: 'administrator' })).status,
        400,
      );
    assert.equal(
      (
        await request('/' + child.id, 'PATCH', {
          ...input(child.code),
          version: child.version,
          parentId: [],
        })
      ).status,
      400,
    );
  });

  test('ubicaciones ajenas e inexistentes son indistinguibles al crear, editar o consultar', async () => {
    for (const method of ['POST', 'PATCH', 'GET']) {
      const responses = await Promise.all(
        [foreignUnit, randomUUID()].map((id) =>
          method === 'GET'
            ? request('?parent=' + id)
            : request(method === 'PATCH' ? '/' + child.id : '', method, {
                ...input('not-saved', id),
                ...(method === 'PATCH' ? { version: child.version } : {}),
              }),
        ),
      );
      assert.deepEqual(
        responses.map((r) => r.status),
        [404, 404],
      );
      assert.deepEqual(await responses[0].json(), await responses[1].json());
    }
    assert.equal((await read(child.id)).parentId, root.id);
    await assert.rejects(
      runtime.query('UPDATE auluniva.organizational_units SET parent_id = $1 WHERE id = $2', [
        foreignUnit,
        child.id,
      ]),
      { code: '23503' },
    );
  });

  test('ciclos de uno y varios niveles se rechazan sin alterar datos, versiones ni historial', async () => {
    const count = await eventCount();
    for (const parentId of [root.id, child.id, leaf.id]) {
      const response = await move(root, parentId);
      assert.equal(response.status, 409);
      assert.equal((await response.json()).errorCode, 'ORGANIZATION_CYCLE');
      assert.deepEqual(await read(root.id), root);
    }
    assert.equal(await eventCount(), count);
    await assert.rejects(
      runtime.query('UPDATE auluniva.organizational_units SET parent_id = $1 WHERE id = $2', [
        leaf.id,
        root.id,
      ]),
      { code: '23514' },
    );
  });

  test('el trigger también evita un ciclo creado por una sola inserción SQL de varias filas', async () => {
    const a = randomUUID(),
      b = randomUUID();
    await assert.rejects(
      runtime.query(
        "INSERT INTO auluniva.organizational_units (id, institution_id, name, code, kind, parent_id) VALUES ($1, $3, 'Ciclo A', 'cycle-a', 'Equipo', $2), ($2, $3, 'Ciclo B', 'cycle-b', 'Equipo', $1)",
        [a, b, institutionId],
      ),
      { code: '23514' },
    );
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.organizational_units WHERE id = ANY($1::uuid[])',
          [[a, b]],
        )
      ).rows[0].n,
      0,
    );
  });

  test('mover conserva identidad y descendientes, incrementa versión y registra ambas ubicaciones', async () => {
    const destination = await create('destino');
    const response = await move(child, destination.id);
    assert.equal(response.status, 200);
    const saved = (await response.json()).unit;
    assert.equal(saved.id, child.id);
    assert.equal(saved.parentId, destination.id);
    assert.equal(saved.version, 2);
    assert.equal(saved.createdAt, child.createdAt);
    assert.equal((await read(leaf.id)).parentId, child.id);
    const event = (
      await owner.query(
        "SELECT changes FROM auluniva.organization_events WHERE action = 'unit.updated' AND unit_id = $1",
        [child.id],
      )
    ).rows[0].changes;
    assert.equal(event.before.parentId, root.id);
    assert.equal(event.after.parentId, destination.id);
    assert.equal((await move(child, null)).status, 409);
    child = saved;
    // Un cliente anterior que omite parentId no devuelve accidentalmente la parte a la raíz.
    const oldBody = {
      name: child.name,
      code: child.code,
      kind: child.kind,
      version: child.version,
    };
    assert.equal((await request('/' + child.id, 'PATCH', oldBody)).status, 200);
    child = await read(child.id);
    assert.equal(child.parentId, destination.id);
    assert.equal((await move(child, null)).status, 200);
    child = await read(child.id);
    assert.equal(child.parentId, null);
  });

  test('auditoría y movimiento son atómicos ante un fallo de escritura', async () => {
    const count = await eventCount();
    await owner.query('REVOKE INSERT ON auluniva.organization_events FROM auluniva_app');
    try {
      const response = await move(child, root.id);
      assert.equal(response.status, 503);
      assert.doesNotMatch(await response.text(), /UPDATE|permission denied|organization_events/);
      assert.deepEqual(await read(child.id), child);
      assert.equal(await eventCount(), count);
    } finally {
      await owner.query('GRANT INSERT ON auluniva.organization_events TO auluniva_app');
    }
  });

  test('dos movimientos cruzados concurrentes producen una sola relación y ningún ciclo', async () => {
    const a = await create('concurrent-a'),
      b = await create('concurrent-b');
    const count = await eventCount();
    const responses = await Promise.all([move(a, b.id), move(b, a.id)]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    const aa = await read(a.id),
      bb = await read(b.id);
    assert.equal(aa.parentId === b.id && bb.parentId === a.id, false);
    assert.equal(await eventCount(), count + 1);
  });

  test('escrituras SQL concurrentes del rol de API tampoco consolidan un ciclo', async () => {
    const a = await create('sql-a'),
      b = await create('sql-b');
    const peer = new Client({ connectionString: runtimeUrl.href });
    await peer.connect();
    try {
      const results = await Promise.allSettled([
        runtime.query('UPDATE auluniva.organizational_units SET parent_id = $1 WHERE id = $2', [
          b.id,
          a.id,
        ]),
        peer.query('UPDATE auluniva.organizational_units SET parent_id = $1 WHERE id = $2', [
          a.id,
          b.id,
        ]),
      ]);
      assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
      const failure = results.find((result) => result.status === 'rejected');
      assert.ok(['23514', '40P01'].includes(failure.reason.code));
      const aa = await read(a.id),
        bb = await read(b.id);
      assert.equal(aa.parentId === b.id && bb.parentId === a.id, false);
    } finally {
      await peer.end();
    }
  });

  test('páginas de una rama tienen como máximo 20 filas y no mezclan hermanos o raíces', async () => {
    const parent = await create('paginado');
    for (let index = 0; index < 22; index++) await create('pagina-' + index, parent.id);
    let cursor = null;
    const ids = [];
    do {
      const page = await (
        await request('?parent=' + parent.id + (cursor ? '&after=' + cursor : ''))
      ).json();
      assert.ok(page.units.length <= 20);
      assert.ok(page.units.every((unit) => unit.parentId === parent.id));
      ids.push(...page.units.map((unit) => unit.id));
      cursor = page.nextCursor;
    } while (cursor);
    assert.equal(ids.length, 22);
    assert.equal(new Set(ids).size, 22);
    assert.equal(ids.includes(foreignUnit), false);
  });

  test('mover requiere sesión, origen y permiso explícito; el cargo declarado por el cliente no autoriza', async () => {
    for (const headers of [
      { Cookie: '', 'X-Role': 'director' },
      { Cookie: 'auluniva_session=invented', 'X-Role': 'administrator' },
    ])
      assert.equal(
        (
          await request(
            '/' + child.id,
            'PATCH',
            { ...input(child.code, root.id), version: child.version },
            headers,
          )
        ).status,
        401,
      );
    assert.equal(
      (
        await request(
          '/' + child.id,
          'PATCH',
          { ...input(child.code, root.id), version: child.version },
          { Origin: 'https://foreign.example' },
        )
      ).status,
      403,
    );
    const { permits } = await import('../dist/modules/identity/access.policy.js');
    assert.equal(permits('administrator', 'organization:reparent'), true);
    for (const role of ['director', 'dean', 'teacher', 'student'])
      assert.equal(permits(role, 'organization:reparent'), false);
    assert.equal(permits('administrator', 'grades:write'), false);
  });

  test('servicio revalida una sesión revocada también al mover, sin depender del controlador', async () => {
    const token = cookie.slice(cookie.indexOf('=') + 1);
    const { OrganizationService } =
      await import('../dist/modules/organization/organization.service.js');
    const response = await fetch(`${origin}/api/v1/identity/logout`, {
      method: 'POST',
      headers: {
        Cookie: cookie,
        Origin: webOrigin,
        'Content-Type': 'application/json',
        'X-Auluniva-Client': 'web',
      },
      body: '{}',
    });
    assert.equal(response.status, 200);
    await assert.rejects(
      app
        .get(OrganizationService)
        .update(token, child.id, { ...input(child.code, root.id), version: child.version }),
      (error) => error.getStatus() === 401,
    );
    assert.equal((await request('?parent=root')).status, 401);
  });
});
