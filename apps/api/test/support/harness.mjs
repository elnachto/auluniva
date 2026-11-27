import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes } from 'node:crypto';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../../scripts/migrate.mjs';

export const password = 'Una cuenta de prueba aislada 2026!';
export const web = 'http://127.0.0.1:3000';
const temporaryName = /^auluniva_test_[a-f0-9]{12}$/;

export async function createHarness(label, extraEnvironment = {}) {
  const db = 'auluniva_test_' + randomBytes(6).toString('hex');
  const key = randomBytes(32).toString('base64url');
  const ou = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL);
  const ru = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
  assert.match(db, temporaryName);
  const server = new URL(ou);
  server.pathname = '/postgres';
  const maintenance = new Client({ connectionString: server.href });
  await maintenance.connect();
  let owner;
  let app;
  const close = async () => {
    await app?.close();
    await owner?.end();
    if (temporaryName.test(db))
      await maintenance.query(`DROP DATABASE IF EXISTS "${db}" WITH (FORCE)`);
    await maintenance.end();
  };
  try {
    await maintenance.query(`CREATE DATABASE "${db}"`);
    ou.pathname = ru.pathname = '/' + db;
    await migrate(ou.href);
    owner = new Client({ connectionString: ou.href });
    await owner.connect();
    Object.assign(process.env, {
      DATABASE_URL: ru.href,
      SETUP_TOKEN: key,
      WEB_ORIGIN: web,
      NODE_ENV: 'test',
      ...extraEnvironment,
    });
    const { AppModule } = await import('../../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    const origin = await app.getUrl();
    const h = {
      database: db,
      origin,
      owner,
      admin: null,
      institution: null,
      close,
      req(path, method = 'GET', body, auth = h.admin, headers = {}) {
        return fetch(origin + '/api/v1/' + path, {
          method,
          signal: AbortSignal.timeout(15000),
          headers: {
            'Content-Type': 'application/json',
            Origin: web,
            'X-Auluniva-Client': 'web',
            Cookie: auth ?? '',
            ...headers,
          },
          ...(body === undefined
            ? {}
            : { body: Buffer.isBuffer(body) ? body : JSON.stringify(body) }),
        });
      },
      async json(r, status) {
        assert.equal(r.status, status, await r.clone().text());
        return r.json();
      },
      async login(email, secret = password) {
        const r = await h.req('identity/login', 'POST', { email, password: secret }, '');
        await h.json(r, 200);
        return r.headers.get('set-cookie').split(';')[0];
      },
    };
    const setup = { Authorization: 'Bearer ' + key };
    await h.json(
      await h.req(
        'installation/institution',
        'POST',
        { name: label, code: 'admin-test' },
        '',
        setup,
      ),
      201,
    );
    await h.json(
      await h.req(
        'identity/administrator',
        'POST',
        { name: 'Admin', email: 'admin@example.test', password },
        '',
        setup,
      ),
      201,
    );
    h.admin = await h.login('admin@example.test');
    h.institution = (await h.json(await h.req('identity/session'), 200)).institution.id;
    return h;
  } catch (error) {
    await close();
    throw error;
  }
}
