import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Responsables: invitaciones, alcance y revocación reales', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000';
  const password = 'Una contraseña de prueba extensa 2026!';
  const digest = (v) => createHash('sha256').update(v).digest('hex');
  const read = ['organization:read'];
  const edit = [...read, 'organization:update'];
  const manage = [...edit, 'organization:create'];
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    admin,
    institution,
    top,
    areaA,
    childA,
    areaB,
    foreignUnit,
    pending,
    accountA,
    accountB,
    cookieA,
    cookieB,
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
  const json = async (response, status) => {
    assert.equal(response.status, status, await response.clone().text());
    return response.json();
  };
  const invite = async (email, unitId = areaA.id, caps = manage, descendants = true) =>
    json(
      await request('responsibilities', 'POST', {
        name: 'Responsable de prueba',
        email,
        unitId,
        title: 'Director · عنوان',
        capabilities: caps,
        includeDescendants: descendants,
      }),
      201,
    );
  const login = async (email) => {
    const r = await request('identity/login', 'POST', { email, password }, '');
    await json(r, 200);
    return r.headers.get('set-cookie').split(';')[0];
  };
  const update = (row, overrides = {}) =>
    request('responsibilities/' + row.id, 'PATCH', {
      unitId: row.unitId,
      title: row.title,
      capabilities: row.capabilities,
      includeDescendants: row.includeDescendants,
      active: row.active,
      version: row.version,
      ...overrides,
    });
  const unitEdit = (u, changes = {}) => ({
    name: u.name,
    code: u.code,
    kind: u.kind,
    version: u.version,
    ...changes,
  });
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
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
    await json(
      await request(
        'installation/institution',
        'POST',
        { name: 'Institución de prueba', code: 'roles-test' },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    await json(
      await request(
        'identity/administrator',
        'POST',
        { name: 'Admin de prueba', email: 'admin@example.test', password },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    admin = await login('admin@example.test');
    institution = (await json(await request('identity/session'), 200)).institution.id;
    const create = async (name, code, parentId = null) =>
      (
        await json(
          await request('organization/units', 'POST', { name, code, kind: 'Área', parentId }),
          201,
        )
      ).unit;
    top = await create('Raíz privada', 'root');
    areaA = await create('Área Uno', 'area-one', top.id);
    childA = await create('Equipo Uno', 'child-one', areaA.id);
    areaB = await create('Área Dos', 'area-two', top.id);
    const foreign = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES ('Ajena','foreign-roles') RETURNING id",
      )
    ).rows[0].id;
    foreignUnit = (
      await owner.query(
        "INSERT INTO auluniva.organizational_units(institution_id,name,code,kind) VALUES ($1,'Privada ajena','foreign','Área') RETURNING id",
        [foreign],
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

  test('invitación restringida: sesión, CSRF, campos, capacidades y pertenencia', async () => {
    const input = {
      name: 'Cuenta pendiente',
      email: 'pending@example.test',
      unitId: areaA.id,
      title: 'Director',
      capabilities: manage,
      includeDescendants: true,
    };
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.example' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request('responsibilities', 'POST', input, admin, headers)).status, 403);
    assert.equal((await request('responsibilities', 'POST', input, '')).status, 401);
    for (const extra of [
      { role: 'administrator' },
      { institutionId: institution },
      { userId: randomUUID() },
      { capabilities: ['organization:read', 'grades:write'] },
      { capabilities: [] },
      { capabilities: manage, includeDescendants: false },
      { title: 'X' },
    ])
      assert.equal((await request('responsibilities', 'POST', { ...input, ...extra })).status, 400);
    const errors = await Promise.all(
      [foreignUnit, randomUUID()].map((unitId) =>
        request('responsibilities', 'POST', { ...input, unitId }),
      ),
    );
    assert.deepEqual(
      errors.map((r) => r.status),
      [404, 404],
    );
    assert.deepEqual(await errors[0].json(), await errors[1].json());
    pending = await invite('pending@example.test');
    assert.match(pending.invitation.token, /^[A-Za-z0-9_-]{43}$/);
    const stored = (
      await owner.query(
        'SELECT token_hash,expires_at FROM auluniva.member_invitations WHERE user_id=$1',
        [pending.responsibility.user.id],
      )
    ).rows[0];
    assert.equal(stored.token_hash, digest(pending.invitation.token));
    assert.ok(Date.parse(stored.expires_at) - Date.now() > 71 * 3600000);
    const list = await json(await request('responsibilities?unitId=' + areaA.id), 200);
    assert.doesNotMatch(JSON.stringify(list), /token_hash|password_hash|"token"/);
    assert.equal((await request('responsibilities', 'POST', input)).status, 409);
    assert.equal(
      (await request('identity/login', 'POST', { email: input.email, password }, '')).status,
      401,
    );
  });
  test('activación no expone identidad, requiere origen, invalida tokens usados y rotados', async () => {
    const old = pending.invitation.token;
    assert.equal(
      (
        await request('responsibilities/activate', 'POST', { token: old, password }, '', {
          Origin: '',
        })
      ).status,
      403,
    );
    assert.equal(
      (await request('responsibilities/activate', 'POST', { token: old, password: 'corta' }, ''))
        .status,
      400,
    );
    assert.equal((await request('responsibilities/activate', 'GET', undefined, '')).status, 404);
    pending = await json(
      await request('responsibilities/' + pending.responsibility.id + '/invitation', 'POST', {
        version: 1,
      }),
      200,
    );
    assert.equal(
      (await request('responsibilities/activate', 'POST', { token: old, password }, '')).status,
      400,
    );
    const responses = await Promise.all(
      [1, 2].map(() =>
        request(
          'responsibilities/activate',
          'POST',
          { token: pending.invitation.token, password },
          '',
        ),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 400]);
    assert.equal(
      (
        await request(
          'responsibilities/activate',
          'POST',
          { token: pending.invitation.token, password },
          '',
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await request('responsibilities/' + pending.responsibility.id + '/invitation', 'POST', {
          version: 2,
        })
      ).status,
      409,
    );
    const activated = (
      await owner.query(
        'SELECT activated_at FROM auluniva.institution_memberships WHERE user_id=$1',
        [pending.responsibility.user.id],
      )
    ).rows[0];
    assert.ok(activated.activated_at);
  });
  test('dos cuentas reales reciben cargos libres y solo sus capacidades explícitas', async () => {
    accountA = await invite('one@example.test');
    accountB = await invite('two@example.test', areaB.id, read, false);
    for (const account of [accountA, accountB])
      await json(
        await request(
          'responsibilities/activate',
          'POST',
          { token: account.invitation.token, password },
          '',
        ),
        200,
      );
    // Cada caso posterior mantiene aislada su cuota de acceso; no se cambia la configuración global.
    cookieA = await login('one@example.test');
    cookieB = await login('two@example.test');
    const s = await json(await request('identity/session', 'GET', undefined, cookieA), 200);
    assert.equal(s.role, 'staff');
    assert.deepEqual(s.permissions.sort(), [...manage, 'session:read'].sort());
    assert.equal(s.responsibilities[0].title, 'Director · عنوان');
    assert.equal(s.responsibilities.length, 1);
    assert.doesNotMatch(JSON.stringify(s), /two@example|Área Dos|Raíz privada/);
    for (const path of [
      'courses',
      'appearance/manage',
      'responsibilities?unitId=' + areaA.id,
      'teachers?unitId=' + areaA.id,
    ])
      assert.equal((await request(path, 'GET', undefined, cookieA)).status, 403);
    assert.equal((await request('responsibilities', 'POST', {}, cookieA)).status, 403);
  });
  test('lecturas filtran antes de paginar y ocultan ancestros, hermanos y otra institución', async () => {
    const roots = await json(
      await request('organization/units?parent=root', 'GET', undefined, cookieA),
      200,
    );
    assert.deepEqual(
      roots.units.map((u) => u.id),
      [areaA.id],
    );
    assert.equal(roots.units[0].parentId, null);
    const all = await json(await request('organization/units', 'GET', undefined, cookieA), 200);
    assert.deepEqual(all.units.map((u) => u.id).sort(), [areaA.id, childA.id].sort());
    const failures = await Promise.all(
      [top.id, areaB.id, foreignUnit, randomUUID()].map((id) =>
        request('organization/units/' + id, 'GET', undefined, cookieA),
      ),
    );
    assert.ok(failures.every((r) => r.status === 404));
    assert.deepEqual(await failures[0].json(), await failures[3].json());
    assert.equal(
      (await request('organization/units?parent=' + areaB.id, 'GET', undefined, cookieA)).status,
      404,
    );
    const ownB = await json(
      await request('organization/units?parent=root', 'GET', undefined, cookieB),
      200,
    );
    assert.deepEqual(
      ownB.units.map((u) => u.id),
      [areaB.id],
    );
    const values = [];
    for (let i = 0; i < 23; i++) values.push(`($1,'Equipo ${i}','team-${i}','Área',$2)`);
    await owner.query(
      'INSERT INTO auluniva.organizational_units(institution_id,name,code,kind,parent_id) VALUES ' +
        values.join(','),
      [institution, areaA.id],
    );
    let cursor = null;
    const ids = [];
    do {
      const page = await json(
        await request(
          'organization/units?parent=' + areaA.id + (cursor ? '&after=' + cursor : ''),
          'GET',
          undefined,
          cookieA,
        ),
        200,
      );
      assert.ok(page.units.length <= 20);
      ids.push(...page.units.map((u) => u.id));
      cursor = page.nextCursor;
    } while (cursor);
    assert.equal(ids.length, 24);
    assert.equal(new Set(ids).size, 24);
    assert.ok(!ids.includes(areaB.id));
  });
  test('escrituras comprueban objeto, acción y descendencia sin permitir mover o elevar rol', async () => {
    assert.equal(
      (
        await request(
          'organization/units',
          'POST',
          { name: 'Fuera', code: 'outside', kind: 'Área' },
          cookieA,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(
          'organization/units',
          'POST',
          { name: 'Fuera', code: 'outside', kind: 'Área', parentId: areaB.id },
          cookieA,
        )
      ).status,
      404,
    );
    assert.equal(
      (
        await request(
          'organization/units',
          'POST',
          { name: 'Fuera', code: 'outside', kind: 'Área', parentId: areaB.id },
          cookieB,
        )
      ).status,
      403,
    );
    assert.equal(
      (await request('organization/units/' + areaB.id, 'PATCH', unitEdit(areaB), cookieA)).status,
      404,
    );
    assert.equal(
      (await request('organization/units/' + areaB.id, 'PATCH', unitEdit(areaB), cookieB)).status,
      403,
    );
    assert.equal(
      (
        await request(
          'organization/units/' + areaA.id,
          'PATCH',
          unitEdit(areaA, { parentId: null }),
          cookieA,
        )
      ).status,
      403,
    );
    areaA = (
      await json(
        await request(
          'organization/units/' + areaA.id,
          'PATCH',
          unitEdit(areaA, { name: 'Área Uno editada' }),
          cookieA,
        ),
        200,
      )
    ).unit;
    assert.equal(areaA.parentId, null);
    assert.equal(
      (
        await owner.query('SELECT parent_id FROM auluniva.organizational_units WHERE id=$1', [
          areaA.id,
        ])
      ).rows[0].parent_id,
      top.id,
    );
    const saved = (
      await json(
        await request(
          'organization/units',
          'POST',
          { name: 'Equipo nuevo', code: 'team-new', kind: 'Equipo', parentId: areaA.id },
          cookieA,
        ),
        201,
      )
    ).unit;
    assert.equal(saved.parentId, areaA.id);
    assert.equal((await request('appearance', 'PATCH', {}, cookieA)).status, 403);
  });
  test('ediciones versionadas reducen permisos también en una sesión abierta', async () => {
    const initial = accountA.responsibility;
    const changed = await json(
      await update(initial, { capabilities: edit, includeDescendants: false }),
      200,
    );
    accountA.responsibility = changed.responsibility;
    assert.equal((await update(initial)).status, 409);
    assert.equal(
      (await request('organization/units/' + childA.id, 'GET', undefined, cookieA)).status,
      404,
    );
    assert.equal(
      (
        await request(
          'organization/units',
          'POST',
          { name: 'Nuevo', code: 'blocked', kind: 'Área', parentId: areaA.id },
          cookieA,
        )
      ).status,
      403,
    );
    areaA = (
      await json(
        await request(
          'organization/units/' + areaA.id,
          'PATCH',
          unitEdit(areaA, { name: 'Área Uno limitada' }),
          cookieA,
        ),
        200,
      )
    ).unit;
    const s = await json(await request('identity/session', 'GET', undefined, cookieA), 200);
    assert.ok(!s.permissions.includes('organization:create'));
  });
  test('mover un sector no amplía silenciosamente responsabilidades activas', async () => {
    const own = (await json(await request('organization/units/' + areaA.id), 200)).unit;
    assert.equal(
      (await request('organization/units/' + own.id, 'PATCH', unitEdit(own, { parentId: null })))
        .status,
      409,
    );
    // Un sector que no tenga responsable tampoco puede entrar en un alcance heredado sin revisión.
    const restored = await json(
      await update(accountA.responsibility, { includeDescendants: true }),
      200,
    );
    accountA.responsibility = restored.responsibility;
    const fresh = (
      await json(
        await request('organization/units', 'POST', {
          name: 'Independiente',
          code: 'independent',
          kind: 'Área',
        }),
        201,
      )
    ).unit;
    const r = await request(
      'organization/units/' + fresh.id,
      'PATCH',
      unitEdit(fresh, { parentId: areaA.id }),
    );
    assert.equal(r.status, 409);
    assert.equal((await r.json()).errorCode, 'RESPONSIBILITY_MOVE_CONFLICT');
  });
  test('revocación invalida sesión y servicios; restaurar conserva contraseña y requiere acceso nuevo', async () => {
    accountA.responsibility = (
      await json(await update(accountA.responsibility, { active: false }), 200)
    ).responsibility;
    for (const path of ['identity/session', 'organization/units', 'organization/units/' + areaA.id])
      assert.equal((await request(path, 'GET', undefined, cookieA)).status, 401);
    const { OrganizationService } =
      await import('../dist/modules/organization/organization.service.js');
    await assert.rejects(
      app.get(OrganizationService).read(cookieA.split('=')[1], areaA.id),
      (e) => e.getStatus() === 401,
    );
    assert.equal(
      (await request('identity/login', 'POST', { email: 'one@example.test', password }, '')).status,
      401,
    );
    pending.responsibility = (
      await json(await update(pending.responsibility, { active: false }), 200)
    ).responsibility;
    const own = (await json(await request('organization/units/' + areaA.id), 200)).unit;
    assert.equal(
      (await request('organization/units/' + own.id, 'PATCH', unitEdit(own, { parentId: null })))
        .status,
      200,
    );
    accountA.responsibility = (
      await json(await update(accountA.responsibility, { active: true }), 200)
    ).responsibility;
    assert.equal((await request('identity/session', 'GET', undefined, cookieA)).status, 401);
    cookieA = await login('one@example.test');
    assert.equal(
      (await request('organization/units/' + areaA.id, 'GET', undefined, cookieA)).status,
      200,
    );
  });
  test('invitación vencida o revocada falla igual; nueva emisión permite activar después de restaurar', async () => {
    const p = await invite('expire@example.test', areaB.id, read, false);
    await owner.query(
      "UPDATE auluniva.member_invitations SET expires_at=now()-interval '1 second' WHERE user_id=$1",
      [p.responsibility.user.id],
    );
    const expired = await request(
      'responsibilities/activate',
      'POST',
      { token: p.invitation.token, password },
      '',
    );
    const fake = await request(
      'responsibilities/activate',
      'POST',
      { token: randomBytes(32).toString('base64url'), password },
      '',
    );
    assert.equal(expired.status, 400);
    assert.deepEqual(await expired.json(), await fake.json());
    let row = (await json(await update(p.responsibility, { active: false }), 200)).responsibility;
    row = (await json(await update(row, { active: true }), 200)).responsibility;
    assert.equal(
      (
        await request(
          'responsibilities/activate',
          'POST',
          { token: p.invitation.token, password },
          '',
        )
      ).status,
      400,
    );
    const issued = await json(
      await request('responsibilities/' + row.id + '/invitation', 'POST', { version: row.version }),
      200,
    );
    await json(
      await request(
        'responsibilities/activate',
        'POST',
        { token: issued.invitation.token, password },
        '',
      ),
      200,
    );
  });
  test('dos ediciones concurrentes no sobrescriben permisos y revocar serializa escrituras', async () => {
    const r = accountA.responsibility;
    const responses = await Promise.all([
      update(r, { title: 'Director A' }),
      update(r, { title: 'Director B' }),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    accountA.responsibility = (await responses.find((r) => r.status === 200).json()).responsibility;
    const fresh = (
      await json(await request('organization/units/' + areaA.id, 'GET', undefined, cookieA), 200)
    ).unit;
    const actions = await Promise.all([
      update(accountA.responsibility, { active: false }),
      request(
        'organization/units/' + fresh.id,
        'PATCH',
        unitEdit(fresh, { name: 'Edición serializada' }),
        cookieA,
      ),
    ]);
    await json(actions[0], 200);
    assert.ok([200, 401].includes(actions[1].status));
    assert.equal(
      (await request('organization/units/' + fresh.id, 'PATCH', unitEdit(fresh), cookieA)).status,
      401,
    );
  });
  test('fallo de auditoría durante activación revierte contraseña, pertenencia y consumo', async () => {
    await owner.query('DELETE FROM auluniva.auth_attempts');
    const p = await invite('activate-rollback@example.test', areaB.id, read, false);
    const previous = (
      await owner.query('SELECT password_hash FROM auluniva.users WHERE id=$1', [
        p.responsibility.user.id,
      ])
    ).rows[0].password_hash;
    await owner.query(
      "CREATE FUNCTION auluniva.test_reject_activation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='account.activated' THEN RAISE EXCEPTION 'test audit unavailable'; END IF; RETURN NEW; END $$; CREATE TRIGGER test_activation_audit BEFORE INSERT ON auluniva.responsibility_events FOR EACH ROW EXECUTE FUNCTION auluniva.test_reject_activation()",
    );
    try {
      const response = await request(
        'responsibilities/activate',
        'POST',
        { token: p.invitation.token, password },
        '',
      );
      assert.equal(response.status, 503);
      assert.doesNotMatch(await response.text(), /test audit|password_hash|token_hash/);
      assert.equal(
        (
          await owner.query(
            'SELECT activated_at FROM auluniva.institution_memberships WHERE user_id=$1',
            [p.responsibility.user.id],
          )
        ).rows[0].activated_at,
        null,
      );
      assert.equal(
        (
          await owner.query(
            'SELECT consumed_at FROM auluniva.member_invitations WHERE user_id=$1',
            [p.responsibility.user.id],
          )
        ).rows[0].consumed_at,
        null,
      );
      assert.equal(
        (
          await owner.query('SELECT password_hash FROM auluniva.users WHERE id=$1', [
            p.responsibility.user.id,
          ])
        ).rows[0].password_hash,
        previous,
      );
    } finally {
      await owner.query(
        'DROP TRIGGER test_activation_audit ON auluniva.responsibility_events; DROP FUNCTION auluniva.test_reject_activation()',
      );
    }
    await json(
      await request(
        'responsibilities/activate',
        'POST',
        { token: p.invitation.token, password },
        '',
      ),
      200,
    );
  });
  test('auditoría atómica no almacena secretos; rol SQL no altera contraseñas, cargos ni historial', async () => {
    await owner.query('REVOKE INSERT ON auluniva.responsibility_events FROM auluniva_app');
    try {
      assert.equal((await inviteResponse()).status, 503);
      assert.equal(
        (
          await owner.query(
            "SELECT count(*)::int AS n FROM auluniva.users WHERE email='rollback@example.test'",
          )
        ).rows[0].n,
        0,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.responsibility_events TO auluniva_app');
    }
    const audit = (await owner.query('SELECT changes FROM auluniva.responsibility_events')).rows;
    assert.doesNotMatch(JSON.stringify(audit), /token|password|@example/);
    assert.ok(audit.length > 10);
    await assert.rejects(
      runtime.query("UPDATE auluniva.users SET password_hash='bad' WHERE id=$1", [
        accountA.responsibility.user.id,
      ]),
      (e) => e.code === '42501',
    );
    await assert.rejects(
      runtime.query(
        "UPDATE auluniva.institution_memberships SET role='administrator' WHERE user_id=$1",
        [accountA.responsibility.user.id],
      ),
      (e) => e.code === '42501',
    );
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.responsibility_events'),
      (e) => e.code === '42501',
    );
    await assert.rejects(
      runtime.query(
        "INSERT INTO auluniva.responsibilities(institution_id,user_id,unit_id,title,capabilities) VALUES ($1,$2,$3,'Ajena',ARRAY['organization:read'])",
        [institution, accountA.responsibility.user.id, foreignUnit],
      ),
      (e) => e.code === '23503',
    );
    const acl = (
      await owner.query(
        "SELECT proacl::text FROM pg_proc WHERE oid='auluniva.activate_member(text,text)'::regprocedure",
      )
    ).rows[0].proacl;
    assert.doesNotMatch(acl, /(?:\{|,)=X/);
    async function inviteResponse() {
      return request('responsibilities', 'POST', {
        name: 'Rollback',
        email: 'rollback@example.test',
        unitId: areaA.id,
        title: 'Director',
        capabilities: read,
        includeDescendants: false,
      });
    }
  });
  test('asignaciones superpuestas unen solo alcances activos y revocar una conserva la otra', async () => {
    await owner.query('DELETE FROM auluniva.auth_attempts');
    const p = await invite('union@example.test', areaA.id, read, false);
    await json(
      await request(
        'responsibilities/activate',
        'POST',
        { token: p.invitation.token, password },
        '',
      ),
      200,
    );
    // Fixture SQL del modelo de varias asignaciones; vincular cuentas existentes aún no es una ruta pública.
    const second = (
      await owner.query(
        "INSERT INTO auluniva.responsibilities(institution_id,user_id,unit_id,title,capabilities) VALUES ($1,$2,$3,'Coordinación',ARRAY['organization:read']) RETURNING id",
        [institution, p.responsibility.user.id, areaB.id],
      )
    ).rows[0].id;
    const actor = await login('union@example.test');
    const roots = await json(
      await request('organization/units?parent=root', 'GET', undefined, actor),
      200,
    );
    assert.deepEqual(roots.units.map((u) => u.id).sort(), [areaA.id, areaB.id].sort());
    assert.ok(roots.units.every((u) => u.parentId === null));
    assert.equal(
      (await request('organization/units/' + childA.id, 'GET', undefined, actor)).status,
      404,
    );
    await json(await update(p.responsibility, { active: false }), 200);
    assert.equal((await request('identity/session', 'GET', undefined, actor)).status, 200);
    assert.equal(
      (await request('organization/units/' + areaA.id, 'GET', undefined, actor)).status,
      404,
    );
    assert.equal(
      (await request('organization/units/' + areaB.id, 'GET', undefined, actor)).status,
      200,
    );
    const row = (
      await json(await request('responsibilities?unitId=' + areaB.id), 200)
    ).responsibilities.find((r) => r.id === second);
    await json(await update(row, { active: false }), 200);
    assert.equal((await request('identity/session', 'GET', undefined, actor)).status, 401);
  });
  test('activación limita intentos persistentes antes del coste de contraseña', async () => {
    await owner.query('DELETE FROM auluniva.auth_attempts');
    const token = randomBytes(32).toString('base64url');
    for (let i = 0; i < 10; i++)
      assert.equal(
        (await request('responsibilities/activate', 'POST', { token, password }, '')).status,
        400,
      );
    assert.equal(
      (await request('responsibilities/activate', 'POST', { token, password }, '')).status,
      429,
    );
    const count = (
      await owner.query('SELECT attempts FROM auluniva.auth_attempts WHERE key_hash=$1', [
        digest('account:activation:' + digest(token)),
      ])
    ).rows[0].attempts;
    assert.equal(count, 11);
  });
});
