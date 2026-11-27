import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Configuración institucional con PostgreSQL aislado', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`;
  const setupToken = randomBytes(32).toString('base64url');
  let maintenance,
    owner,
    runtime,
    app,
    AppModule,
    origin,
    created = false;
  const request = (method = 'GET', body, token) =>
    fetch(`${origin}/api/v1/installation/institution`, {
      method,
      signal: AbortSignal.timeout(6000),
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  async function startApp() {
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  }

  before(async () => {
    const credentials = parseEnv(readFileSync('.env.migration', 'utf8'));
    const ownerUrl = new URL(credentials.MIGRATION_DATABASE_URL);
    const appUrl = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ownerUrl.href });
    await maintenance.connect();
    assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ownerUrl.pathname, '/' + databaseName);
    await maintenance.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    ownerUrl.pathname = '/' + databaseName;
    appUrl.pathname = '/' + databaseName;
    await migrate(ownerUrl.href);
    owner = new Client({ connectionString: ownerUrl.href });
    runtime = new Client({ connectionString: appUrl.href });
    await owner.connect();
    await runtime.connect();
    process.env.DATABASE_URL = appUrl.href;
    process.env.SETUP_TOKEN = setupToken;
    process.env.PORT = '3009';
    ({ AppModule } = await import('../dist/app.module.js'));
    await startApp();
  });

  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName)) {
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    }
    await maintenance?.end();
  });

  test('migración repetible y rol de la API sin facultades de modificar esquema', async () => {
    const credentials = parseEnv(readFileSync('.env.migration', 'utf8'));
    const url = new URL(credentials.MIGRATION_DATABASE_URL);
    url.pathname = '/' + databaseName;
    assert.equal((await migrate(url.href)).length, 0);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM schema_migrations')).rows[0].total,
      readdirSync('migrations').filter((name) => /^\d+-.+\.js$/.test(name)).length,
    );
    await assert.rejects(runtime.query('CREATE TABLE auluniva.forbidden (id integer)'), {
      code: '42501',
    });
  });

  test('la instalación empieza sin institución, con lectura sin caché', async () => {
    const response = await request();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.deepEqual(await response.json(), { institution: null });
  });

  test('sin clave o con clave incorrecta no se escribe ningún registro', async () => {
    for (const token of [undefined, 'incorrecta']) {
      assert.equal((await request('POST', { name: 'Prueba', code: 'prueba' }, token)).status, 401);
    }
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM auluniva.institutions')).rows[0].total,
      0,
    );
  });

  test('rechaza entradas inválidas aunque el cliente omita su validación', async () => {
    for (const body of [
      [],
      { name: ' ', code: 'abc' },
      { name: 'Prueba', code: '../otra' },
      { name: 'Prueba', code: 'ab', institutionId: 'ajena' },
    ]) {
      assert.equal((await request('POST', body, setupToken)).status, 400);
    }
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM auluniva.institutions')).rows[0].total,
      0,
    );
  });

  test('dos registros simultáneos guardan uno y no dejan instituciones huérfanas', async () => {
    const results = await Promise.all([
      request('POST', { name: "Institución de prueba O'Brien", code: ' PRUEBA-A ' }, setupToken),
      request('POST', { name: "Institución de prueba O'Brien", code: 'prueba-b' }, setupToken),
    ]);
    assert.deepEqual(results.map((response) => response.status).sort(), [201, 409]);
    const saved = await results.find((response) => response.status === 201).json();
    assert.equal(saved.institution.name, "Institución de prueba O'Brien");
    assert.match(saved.institution.code, /^prueba-[ab]$/);
    assert.match(saved.institution.id, /^[a-f0-9-]{36}$/);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM auluniva.institutions')).rows[0].total,
      1,
    );
    assert.equal(
      (await owner.query('SELECT count(*)::int AS total FROM auluniva.installation_settings'))
        .rows[0].total,
      1,
    );
  });

  test('reiniciar la API conserva exactamente la institución guardada', async () => {
    const previous = await (await request()).json();
    await app.close();
    await startApp();
    const response = await request();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), previous);
    assert.equal(
      (await request('POST', { name: 'Otra institución', code: 'otra' }, setupToken)).status,
      409,
    );
  });

  test('la tabla admite otra institución y la instalación sigue resolviendo la original', async () => {
    const previous = await (await request()).json();
    await owner.query('INSERT INTO auluniva.institutions (name, code) VALUES ($1, $2)', [
      'Segunda institución de prueba',
      'segunda',
    ]);
    assert.deepEqual(await (await request()).json(), previous);
    await assert.rejects(
      runtime.query('UPDATE auluniva.installation_settings SET institution_id = gen_random_uuid()'),
      { code: '42501' },
    );
    await assert.rejects(
      owner.query('UPDATE auluniva.installation_settings SET institution_id = gen_random_uuid()'),
      { code: '23503' },
    );
  });

  test('un fallo de lectura produce error comprensible sin afirmar que no existe institución', async () => {
    await owner.query('REVOKE SELECT ON auluniva.institutions FROM auluniva_app');
    try {
      const response = await request();
      assert.equal(response.status, 503);
      const error = await response.json();
      assert.match(error.message, /No se pudo consultar/);
      assert.equal('institution' in error, false);
      assert.equal('stack' in error, false);
    } finally {
      await owner.query('GRANT SELECT ON auluniva.institutions TO auluniva_app');
    }
  });
});
