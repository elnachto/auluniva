import 'reflect-metadata';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { NestFactory } from '@nestjs/core';
import { corsOptions } from '../dist/config/cors.js';

const web = 'http://127.0.0.1:3000';
const evil = 'https://evil.test';

describe('CORS limitado a WEB_ORIGIN', { concurrency: false }, () => {
  let app, base;

  before(async () => {
    Object.assign(process.env, {
      DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/auluniva_test',
      NODE_ENV: 'test',
      WEB_ORIGIN: web,
      SETUP_TOKEN: '',
    });
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    app.enableCors(corsOptions(web));
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });
  after(async () => {
    await app?.close();
  });

  const preflight = (origin) =>
    fetch(base + '/api/v1/courses', {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,x-auluniva-client',
      },
    });

  test('el origen web recibe permiso con credenciales y las cabeceras que usa', async () => {
    const response = await preflight(web);
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), web);
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
    const allowed = response.headers.get('access-control-allow-headers');
    for (const header of ['X-Auluniva-Client', 'X-File-Name', 'X-File-Purpose'])
      assert.ok(allowed.includes(header), header);
    assert.match(response.headers.get('access-control-allow-methods'), /PATCH/);
  });

  test('otro origen no recibe permiso, ni en la consulta previa ni en la respuesta', async () => {
    for (const response of [
      await preflight(evil),
      await fetch(base + '/api/v1/health/live', { headers: { Origin: evil } }),
    ]) {
      assert.equal(response.headers.get('access-control-allow-origin'), null);
    }
  });

  test('CORS no sustituye la comprobación de Origin, cliente ni sesión', async () => {
    for (const headers of [
      { Origin: evil, 'X-Auluniva-Client': 'web' },
      { Origin: web },
      { 'X-Auluniva-Client': 'web' },
    ]) {
      const response = await fetch(base + '/api/v1/identity/logout', { method: 'POST', headers });
      assert.equal(response.status, 403);
    }
    const anonymous = await fetch(base + '/api/v1/courses', { headers: { Origin: web } });
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.headers.get('access-control-allow-origin'), web);
  });
});
