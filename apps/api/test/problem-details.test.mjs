import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BadRequestException,
  ConflictException,
  Controller,
  Get,
  Module,
  ServiceUnavailableException,
} from '@nestjs/common';
import { APP_FILTER, NestFactory } from '@nestjs/core';
import { ProblemDetailsFilter } from '../dist/config/problem-details.filter.js';
import { problemFrom } from '../dist/config/problem-details.js';
import { withProblemResponses } from '../dist/config/openapi.js';

const secret = 'SELECT password_hash FROM auluniva.users WHERE email=$1';

test('conserva message y errorCode como extensiones del problema', () => {
  const problem = problemFrom(
    new ConflictException({ errorCode: 'SUBMISSION_FROZEN', message: 'La entrega está fijada.' }),
    '/api/v1/courses/:courseId',
  );
  assert.deepEqual(problem, {
    errorCode: 'SUBMISSION_FROZEN',
    message: 'La entrega está fijada.',
    type: 'about:blank',
    title: 'Conflict',
    status: 409,
    detail: 'La entrega está fijada.',
    instance: '/api/v1/courses/:courseId',
  });
});

test('conserva el cuerpo por defecto y el informe de disponibilidad', () => {
  const plain = problemFrom(new BadRequestException(), '/x');
  assert.equal(plain.statusCode, 400);
  assert.equal(plain.message, 'Bad Request');
  const ready = problemFrom(
    new ServiceUnavailableException({ api: 'available', database: 'unavailable', checkedAt: 'x' }),
    '/api/v1/health/ready',
  );
  assert.equal(ready.api, 'available');
  assert.equal(ready.database, 'unavailable');
  assert.equal(ready.detail, 'Service Unavailable');
});

test('un error inesperado nunca expone mensaje, SQL ni traza', () => {
  const failure = Object.assign(new Error(`syntax error near ${secret}`), {
    code: '42601',
    query: secret,
  });
  const problem = problemFrom(failure, '/x');
  assert.deepEqual(problem, {
    statusCode: 500,
    message: 'Internal server error',
    type: 'about:blank',
    title: 'Internal Server Error',
    status: 500,
    detail: 'Internal server error',
    instance: '/x',
  });
  const upstream = problemFrom(Object.assign(new Error(secret), { statusCode: 502 }), '/x');
  assert.equal(upstream.status, 500);
  assert.ok(!JSON.stringify(upstream).includes('password_hash'));
});

test('responde application/problem+json por HTTP, también ante fallos y rutas inexistentes', async () => {
  class Failing {
    boom() {
      throw new Error(secret);
    }
  }
  Controller('boom')(Failing);
  Get()(Failing.prototype, 'boom', Object.getOwnPropertyDescriptor(Failing.prototype, 'boom'));
  class TestModule {}
  Module({
    controllers: [Failing],
    providers: [{ provide: APP_FILTER, useClass: ProblemDetailsFilter }],
  })(TestModule);
  const app = await NestFactory.create(TestModule, { logger: false });
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    for (const [path, status] of [
      ['/boom', 500],
      ['/nada', 404],
    ]) {
      const response = await fetch(base + path);
      const text = await response.text();
      assert.equal(response.status, status);
      assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
      assert.doesNotMatch(text, /password_hash|at .*\(|node_modules/);
      const problem = JSON.parse(text);
      for (const member of ['type', 'title', 'status', 'detail'])
        assert.ok(problem[member], member);
      assert.equal(problem.instance, path === '/boom' ? '/boom' : undefined);
    }
  } finally {
    await app.close();
  }
});

test('la API real responde 401 y 403 como problema sin necesitar la base', async () => {
  Object.assign(process.env, {
    DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/auluniva_test',
    NODE_ENV: 'test',
    WEB_ORIGIN: 'http://127.0.0.1:3000',
    SETUP_TOKEN: '',
  });
  const { AppModule } = await import('../dist/app.module.js');
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api/v1');
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    for (const [path, init, status] of [
      ['/api/v1/courses', {}, 401],
      [
        '/api/v1/identity/logout',
        { method: 'POST', headers: { Origin: 'https://evil.test' } },
        403,
      ],
    ]) {
      const response = await fetch(base + path, init);
      assert.equal(response.status, status, path);
      assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const problem = await response.json();
      assert.equal(problem.status, status);
      assert.equal(problem.detail, problem.message);
      assert.equal(problem.instance, path);
    }
    const ids = ['11111111-1111-4111-8111-111111111111', 'no-existe'];
    const bodies = [];
    for (const id of ids) {
      const response = await fetch(`${base}/api/v1/courses/${id}?token=abc`);
      const text = await response.text();
      assert.ok(!text.includes(id) && !text.includes('abc'));
      bodies.push(JSON.parse(text));
    }
    assert.deepEqual(bodies[0], bodies[1]);
    assert.match(bodies[0].instance, /^[/]api[/]v1[/]courses[/]:[a-zA-Z]+$/);
  } finally {
    await app.close();
  }
});

test('la API real omite instance cuando ninguna ruta coincide', async () => {
  Object.assign(process.env, {
    DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/auluniva_test',
    NODE_ENV: 'test',
    WEB_ORIGIN: 'http://127.0.0.1:3000',
    SETUP_TOKEN: '',
  });
  const { AppModule } = await import('../dist/app.module.js');
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api/v1');
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    for (const [method, path] of [
      ['GET', '/api/v1/no-existe'],
      ['GET', '/api/v1/courses/11111111-1111-4111-8111-111111111111/no-existe?token=abc'],
      ['POST', '/api/v1/no-existe'],
    ]) {
      const response = await fetch(base + path, { method });
      const text = await response.text();
      assert.equal(response.status, 404, path);
      assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
      const problem = JSON.parse(text);
      assert.equal(problem.status, 404);
      assert.equal(problem.title, 'Not Found');
      assert.ok(!('instance' in problem), `${method} ${path}: ${problem.instance}`);
    }
  } finally {
    await app.close();
  }
});

test('cada operación documentada declara el problema como respuesta por defecto', () => {
  const kept = { description: 'propia' };
  const document = withProblemResponses({
    openapi: '3.0.0',
    info: { title: 't', version: '1' },
    paths: { '/a': { get: { responses: {} }, post: { responses: { default: kept } } } },
  });
  assert.equal(
    document.paths['/a'].get.responses.default.content['application/problem+json'].schema.$ref,
    '#/components/schemas/ProblemDetails',
  );
  assert.equal(document.paths['/a'].post.responses.default, kept);
});
