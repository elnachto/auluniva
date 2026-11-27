import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { validateEnvironment } from '../dist/config/environment.js';
import {
  cookieName,
  sessionCookie,
  requireBrowserOrigin,
} from '../dist/modules/identity/identity.security.js';

const base = { DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/auluniva_test', SETUP_TOKEN: '' };
test('Swagger habilitado en desarrollo y apagado por defecto en producción', () => {
  assert.equal(validateEnvironment(base).SWAGGER_ENABLED, true);
  assert.equal(
    validateEnvironment({ ...base, NODE_ENV: 'production', WEB_ORIGIN: 'https://auluniva.org' })
      .SWAGGER_ENABLED,
    false,
  );
  assert.equal(
    validateEnvironment({
      ...base,
      NODE_ENV: 'production',
      WEB_ORIGIN: 'https://auluniva.org',
      SWAGGER_ENABLED: 'true',
    }).SWAGGER_ENABLED,
    true,
  );
  assert.equal(validateEnvironment({ ...base, SWAGGER_ENABLED: 'false' }).SWAGGER_ENABLED, false);
  assert.throws(() => validateEnvironment({ ...base, SWAGGER_ENABLED: 'yes' }));
});

test('HTTPS de auluniva.org usa cookie __Host- y conserva la defensa CSRF', () => {
  const config = new ConfigService({ NODE_ENV: 'production', WEB_ORIGIN: 'https://auluniva.org' });
  assert.equal(cookieName(config), '__Host-auluniva_session');
  const cookie = sessionCookie(config, 'test');
  for (const attribute of ['Path=/', 'Secure', 'HttpOnly', 'SameSite=Lax'])
    assert.ok(cookie.includes(attribute));
  assert.ok(!cookie.includes('Domain='));
  assert.doesNotThrow(() =>
    requireBrowserOrigin(config, {
      headers: { origin: 'https://auluniva.org', 'x-auluniva-client': 'web' },
    }),
  );
  for (const headers of [
    { origin: 'http://auluniva.org', 'x-auluniva-client': 'web' },
    { origin: 'https://auluniva.org' },
    { origin: 'https://evil.test', 'x-auluniva-client': 'web' },
  ])
    assert.throws(() => requireBrowserOrigin(config, { headers }));
  assert.throws(() =>
    validateEnvironment({ ...base, NODE_ENV: 'production', WEB_ORIGIN: 'http://auluniva.org' }),
  );
});

test('OpenAPI real enumera módulos y distingue sesión de rutas públicas sin PostgreSQL', async () => {
  Object.assign(process.env, {
    ...base,
    NODE_ENV: 'test',
    SWAGGER_ENABLED: 'true',
    WEB_ORIGIN: 'http://127.0.0.1:3000',
  });
  const { AppModule } = await import('../dist/app.module.js');
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api/v1');
  try {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Auluniva')
        .setVersion('0.1.0')
        .addCookieAuth('auluniva_session', { type: 'apiKey', in: 'cookie' }, 'aulunivaSession')
        .build(),
    );
    assert.ok(Object.keys(document.paths).length > 50);
    assert.ok(!document.paths['/api/v1/identity/login'].post.security?.length);
    assert.deepEqual(document.paths['/api/v1/identity/session'].get.security, [
      { aulunivaSession: [] },
    ]);
    for (const [path, tag] of [
      ['/api/v1/courses', 'courses'],
      ['/api/v1/courses/{courseId}/quizzes', 'quizzes'],
      ['/api/v1/courses/{courseId}/files', 'files'],
      ['/api/v1/notifications', 'notifications'],
      ['/api/v1/calendar/events', 'calendar'],
    ]) {
      const operation = document.paths[path].get ?? document.paths[path].post;
      assert.ok(operation.tags.includes(tag));
      assert.ok(operation.security.some((scheme) => 'aulunivaSession' in scheme));
    }
  } finally {
    await app.close();
  }
});
