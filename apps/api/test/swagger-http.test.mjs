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

test(
  'bootstrap real monta documentación solo si está habilitada y no omite CSRF',
  { timeout: 30000 },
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
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('API no inició en 8 segundos')), 8000);
          child.stdout.on('data', (chunk) => {
            if (chunk.toString().includes('Nest application successfully started')) {
              clearTimeout(timer);
              resolve();
            }
          });
          child.once('error', (error) => {
            clearTimeout(timer);
            reject(error);
          });
          child.once('exit', (code) => {
            clearTimeout(timer);
            reject(new Error(`API terminó antes del arranque: ${code}`));
          });
        });
        const base = `http://127.0.0.1:${port}`;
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
        }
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
