import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';

async function unusedPort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function listening(child, base) {
  const deadline = Date.now() + 60000;
  for (;;) {
    if (child.exitCode !== null)
      throw new Error(`API terminó antes del arranque: ${child.exitCode}`);
    try {
      await fetch(base + '/api/v1/health/live', { signal: AbortSignal.timeout(3000) });
      return;
    } catch (error) {
      if (error.cause?.code === 'EACCES' || Date.now() > deadline) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

async function assertNoDemoCredentials(base) {
  for (const path of [
    '/api/docs',
    '/api/docs/swagger-ui-init.js',
    '/api/docs/openapi.json',
    '/api/docs/openapi.yaml',
  ]) {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(3000) });
    assert.equal(response.status, 200, path);
    assert.doesNotMatch(
      await response.text(),
      /AdminDemo|DocenteDemo|EstudianteDemo|(admin|docente)@demo\.auluniva/,
      path,
    );
  }
}

test(
  'bootstrap real monta documentación solo si está habilitada y no omite CSRF',
  { timeout: 180000 },
  async (context) => {
    for (const enabled of ['false', 'true']) {
      const port = await unusedPort();
      const child = spawn(process.execPath, ['dist/main.js'], {
        cwd: fileURLToPath(new URL('../', import.meta.url)),
        env: {
          ...process.env,
          PORT: String(port),
          HTTP_HOST: '127.0.0.1',
          NODE_ENV: 'production',
          SWAGGER_ENABLED: enabled,
          WEB_ORIGIN: 'https://auluniva.org',
          DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/auluniva_test',
          SETUP_TOKEN: '',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });
      child.stdout.resume();
      child.stderr.resume();
      try {
        const base = `http://127.0.0.1:${port}`;
        await listening(child, base);
        const response = await fetch(base + '/api/docs', { signal: AbortSignal.timeout(3000) });
        assert.equal(response.status, enabled === 'true' ? 200 : 404);
        const schema = await fetch(base + '/api/docs/openapi.json', {
          signal: AbortSignal.timeout(3000),
        });
        assert.equal(schema.status, enabled === 'true' ? 200 : 404);
        if (schema.ok) {
          const document = await schema.json();
          assert.equal(
            document.components.securitySchemes.aulunivaSession.name,
            '__Host-auluniva_session',
          );
          assert.ok(document.paths['/api/v1/courses']);
          assert.deepEqual(document.components.schemas.ProblemDetails.required, [
            'type',
            'title',
            'status',
            'detail',
          ]);
          assert.ok(
            document.paths['/api/v1/courses'].get.responses.default.content[
              'application/problem+json'
            ],
          );
        }
        if (enabled === 'true') await assertNoDemoCredentials(base);
        const denied = await fetch(base + '/api/v1/identity/login', {
          method: 'POST',
          signal: AbortSignal.timeout(3000),
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://evil.test',
            'X-Auluniva-Client': 'web',
          },
          body: JSON.stringify({
            email: 'admin@demo.auluniva.test',
            password: 'AdminDemo2026!Auluniva',
          }),
        });
        assert.equal(denied.status, 403);
        assert.equal(denied.headers.get('access-control-allow-origin'), null);
        const preflight = await fetch(base + '/api/v1/identity/login', {
          method: 'OPTIONS',
          signal: AbortSignal.timeout(3000),
          headers: { Origin: 'https://auluniva.org', 'Access-Control-Request-Method': 'POST' },
        });
        assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://auluniva.org');
        assert.match(denied.headers.get('content-type'), /^application\/problem\+json/);
      } catch (error) {
        if (error.cause?.code === 'EACCES') {
          context.skip('El entorno impide conexiones TCP locales: ejecutar fuera del aislamiento.');
          return;
        }
        throw error;
      } finally {
        if (child.exitCode === null) {
          const exit = once(child, 'exit');
          child.kill();
          await exit;
        }
      }
    }
  },
);
