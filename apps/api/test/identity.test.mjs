import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createHash, randomBytes } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Identidad y sesiones con PostgreSQL aislado', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000';
  const account = {
    name: 'Administradora de prueba',
    email: 'admin@example.test',
    password: 'Un espacio abierto para aprender 2026!',
  };
  let maintenance,
    owner,
    runtime,
    app,
    AppModule,
    origin,
    cookie,
    created = false;

  const request = (path, method = 'GET', body, options = {}) =>
    fetch(`${origin}/api/v1/identity/${path}`, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        ...(options.key ? { Authorization: `Bearer ${options.key}` } : {}),
        ...(options.cookie ? { Cookie: options.cookie } : {}),
        ...options.headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const tokenOf = (header) => header.split(';')[0].split('=')[1];
  const hashOf = (value) => createHash('sha256').update(value).digest('hex');
  const signIn = (options) =>
    request('login', 'POST', { email: account.email, password: account.password }, options);

  async function start() {
    app = await NestFactory.create(AppModule, { logger: false });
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
    process.env.DATABASE_URL = runtimeUrl.href;
    process.env.SETUP_TOKEN = setupKey;
    process.env.WEB_ORIGIN = webOrigin;
    process.env.NODE_ENV = 'test';
    ({ AppModule } = await import('../dist/app.module.js'));
    await start();
  });

  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });

  test('requiere institución y no publica personas en el estado inicial', async () => {
    const status = await request('setup');
    assert.equal(status.status, 200);
    assert.match(status.headers.get('cache-control'), /no-store/);
    assert.deepEqual(await status.json(), {
      institutionConfigured: false,
      administratorConfigured: false,
      setupEnabled: true,
    });
    assert.equal((await request('administrator', 'POST', account, { key: setupKey })).status, 409);
    assert.equal((await request('session')).status, 401);
  });

  test('migraciones repetibles y permisos limitados del rol de ejecución', async () => {
    const url = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL);
    url.pathname = '/' + databaseName;
    assert.equal((await migrate(url.href)).length, 0);
    for (const sql of [
      'CREATE TABLE auluniva.forbidden(id int)',
      "UPDATE auluniva.users SET password_hash = 'incorrecto'",
      "UPDATE auluniva.institution_memberships SET role = 'administrator'",
      'UPDATE auluniva.installation_settings SET institution_id = gen_random_uuid()',
    ]) {
      await assert.rejects(runtime.query(sql), { code: '42501' });
    }
  });

  test('rechaza origen ajeno, cabecera ausente y clave incorrecta sin crear cuentas', async () => {
    assert.equal(
      (
        await request('administrator', 'POST', account, {
          key: setupKey,
          headers: { Origin: 'https://ajena.example' },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await request('administrator', 'POST', account, {
          key: setupKey,
          headers: { 'X-Auluniva-Client': '' },
        })
      ).status,
      403,
    );
    assert.equal((await request('administrator', 'POST', account)).status, 401);
    assert.equal(
      (await request('administrator', 'POST', account, { key: 'incorrecta' })).status,
      401,
    );
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM auluniva.users')).rows[0].total,
      0,
    );
  });

  test('rechaza contraseña corta y campos de rol o institución enviados por el navegador', async () => {
    for (const invalid of [
      { ...account, password: 'corta' },
      { ...account, email: 'invalido' },
      { ...account, name: ' ' },
      { ...account, role: 'administrator' },
      { ...account, institutionId: 'ajena' },
    ]) {
      assert.equal(
        (await request('administrator', 'POST', invalid, { key: setupKey })).status,
        400,
      );
    }
  });

  test('dos creaciones simultáneas producen una sola cuenta, pertenencia y hash', async () => {
    const saved = await fetch(`${origin}/api/v1/installation/institution`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${setupKey}` },
      body: JSON.stringify({ name: 'Institución aislada', code: 'aislada' }),
    });
    assert.equal(saved.status, 201);
    const results = await Promise.all([
      request('administrator', 'POST', account, { key: setupKey }),
      request('administrator', 'POST', account, { key: setupKey }),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    const users = await owner.query('SELECT id, password_hash FROM auluniva.users');
    assert.equal(users.rowCount, 1);
    assert.match(users.rows[0].password_hash, /^scrypt-v1:/);
    assert.notEqual(users.rows[0].password_hash, account.password);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM auluniva.institution_memberships'))
        .rows[0].total,
      1,
    );
    assert.equal(
      (await owner.query('SELECT administrator_user_id FROM auluniva.installation_settings'))
        .rows[0].administrator_user_id,
      users.rows[0].id,
    );
    assert.equal((await request('administrator', 'POST', account, { key: setupKey })).status, 409);
  });

  test('correo desconocido y contraseña incorrecta tienen el mismo rechazo', async () => {
    let messages = [];
    for (const credentials of [
      { email: 'desconocida@example.test', password: account.password },
      { email: account.email, password: 'incorrecta' },
    ]) {
      const response = await request('login', 'POST', credentials);
      assert.equal(response.status, 401);
      assert.equal(response.headers.get('set-cookie'), null);
      assert.match(response.headers.get('cache-control'), /no-store/);
      messages.push((await response.json()).message);
    }
    assert.equal(messages[0], messages[1]);
  });

  test('crea cookie HttpOnly y almacena únicamente el hash del token', async () => {
    const response = await signIn();
    assert.equal(response.status, 200);
    const header = response.headers.get('set-cookie');
    assert.match(header, /HttpOnly/);
    assert.match(header, /SameSite=Lax/);
    assert.match(header, /Max-Age=28800/);
    assert.match(header, /Path=\//);
    assert.deepEqual(await response.json(), { signedIn: true });
    cookie = header.split(';')[0];
    const rows = await owner.query('SELECT token_hash FROM auluniva.sessions');
    assert.equal(rows.rowCount, 1);
    assert.equal(rows.rows[0].token_hash, hashOf(tokenOf(header)));
    assert.notEqual(rows.rows[0].token_hash, tokenOf(header));
    const session = await request('session', 'GET', undefined, { cookie });
    assert.equal(session.status, 200);
    assert.match(session.headers.get('cache-control'), /no-store/);
    const data = await session.json();
    assert.equal(data.user.email, account.email);
    assert.equal(data.institution.code, 'aislada');
    assert.equal(data.role, 'administrator');
    assert.equal('password_hash' in data.user, false);
    assert.equal('token' in data, false);
  });

  test('no acepta tokens en URL, cookies malformadas ni una pertenencia de otra institución', async () => {
    assert.equal((await request(`session?token=${tokenOf(cookie)}`)).status, 401);
    assert.equal(
      (await request('session', 'GET', undefined, { cookie: 'auluniva_session=invalida' })).status,
      401,
    );
    assert.equal(
      (await request('session', 'GET', undefined, { cookie: `${cookie}; ${cookie}` })).status,
      401,
    );
    const user = (await owner.query('SELECT id FROM auluniva.users')).rows[0].id;
    const other = (
      await owner.query(
        "INSERT INTO auluniva.institutions (name, code) VALUES ('Otra institución aislada', 'otra') RETURNING id",
      )
    ).rows[0].id;
    await owner.query(
      "INSERT INTO auluniva.institution_memberships (institution_id, user_id, role) VALUES ($1, $2, 'administrator')",
      [other, user],
    );
    const foreignToken = randomBytes(32).toString('base64url');
    await owner.query(
      "INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, expires_at) VALUES ($1, $2, $3, now() + interval '1 hour')",
      [hashOf(foreignToken), other, user],
    );
    assert.equal(
      (await request('session', 'GET', undefined, { cookie: `auluniva_session=${foreignToken}` }))
        .status,
      401,
    );
  });

  test('otra entrada rota el token anterior y reiniciar la API conserva la nueva sesión', async () => {
    const old = cookie;
    const response = await signIn({ cookie });
    assert.equal(response.status, 200);
    cookie = response.headers.get('set-cookie').split(';')[0];
    assert.notEqual(cookie, old);
    assert.equal((await request('session', 'GET', undefined, { cookie: old })).status, 401);
    await app.close();
    await start();
    assert.equal((await request('session', 'GET', undefined, { cookie })).status, 200);
  });

  test('el servidor rechaza una sesión caducada y permite entrar nuevamente', async () => {
    await owner.query(
      "UPDATE auluniva.sessions SET created_at = now() - interval '2 days', expires_at = now() - interval '1 day' WHERE token_hash = $1",
      [hashOf(tokenOf(cookie))],
    );
    assert.equal((await request('session', 'GET', undefined, { cookie })).status, 401);
    const response = await signIn({ cookie });
    assert.equal(response.status, 200);
    cookie = response.headers.get('set-cookie').split(';')[0];
  });

  test('logout rechaza CSRF, revoca en servidor y borra la cookie de forma idempotente', async () => {
    assert.equal(
      (await request('logout', 'POST', {}, { cookie, headers: { Origin: 'null' } })).status,
      403,
    );
    assert.equal((await request('session', 'GET', undefined, { cookie })).status, 200);
    const response = await request('logout', 'POST', {}, { cookie });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
    assert.equal((await request('session', 'GET', undefined, { cookie })).status, 401);
    assert.equal((await request('logout', 'POST', {}, { cookie })).status, 200);
  });

  test('HTTPS y cookie __Host Secure son obligatorios en configuración de producción', async () => {
    const { validateEnvironment } = await import('../dist/config/environment.js');
    const { sessionCookie } = await import('../dist/modules/identity/identity.security.js');
    assert.throws(
      () =>
        validateEnvironment({
          DATABASE_URL: 'postgres://rol:clave@localhost/base',
          NODE_ENV: 'production',
          WEB_ORIGIN: 'http://auluniva.example',
        }),
      /HTTPS/,
    );
    assert.match(
      sessionCookie(
        { get: (key) => (key === 'NODE_ENV' ? 'production' : undefined) },
        randomBytes(32).toString('base64url'),
      ),
      /^__Host-auluniva_session=.*; Secure$/,
    );
  });

  test('limita intentos por cuenta, conserva el límite tras reiniciar y recupera al vencer', async () => {
    await owner.query('DELETE FROM auluniva.auth_attempts');
    for (let index = 0; index < 10; index++)
      assert.equal(
        (await request('login', 'POST', { email: 'limitada@example.test', password: 'incorrecta' }))
          .status,
        401,
      );
    assert.equal(
      (await request('login', 'POST', { email: 'limitada@example.test', password: 'incorrecta' }))
        .status,
      429,
    );
    await app.close();
    await start();
    assert.equal(
      (await request('login', 'POST', { email: 'limitada@example.test', password: 'incorrecta' }))
        .status,
      429,
    );
    await owner.query("UPDATE auluniva.auth_attempts SET resets_at = now() - interval '1 minute'");
    assert.equal(
      (await request('login', 'POST', { email: 'limitada@example.test', password: 'incorrecta' }))
        .status,
      401,
    );
  });

  test('el límite por dirección también bloquea intentos repartidos entre cuentas', async () => {
    await owner.query('DELETE FROM auluniva.auth_attempts');
    for (let index = 0; index < 20; index++)
      assert.equal(
        (
          await request('login', 'POST', {
            email: `intento-${index}@example.test`,
            password: 'incorrecta',
          })
        ).status,
        401,
      );
    assert.equal(
      (await request('login', 'POST', { email: 'otra@example.test', password: 'incorrecta' }))
        .status,
      429,
    );
  });
});
