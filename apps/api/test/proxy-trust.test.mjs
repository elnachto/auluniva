import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { after, before, describe, test } from 'node:test';
import { validateEnvironment } from '../dist/config/environment.js';
import { createHarness, password, web } from './support/harness.mjs';

const main = fileURLToPath(new URL('../dist/main.js', import.meta.url));
const bucket = (address) =>
  createHash('sha256')
    .update('ip:' + address)
    .digest('hex');
const client = '203.0.113.7';
const forged = '198.51.100.1';

async function unusedPort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

describe('IP del cliente detrás de un proxy', { concurrency: false }, () => {
  let h, folder, databaseUrl;

  before(async () => {
    const application = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    h = await createHarness('Proxy trust test');
    application.pathname = '/' + h.database;
    databaseUrl = application.href;
    folder = mkdtempSync(join(tmpdir(), 'auluniva-proxy-'));
  });
  after(async () => {
    await h?.close();
    if (folder) rmSync(folder, { recursive: true, force: true });
  });

  async function withServer(trust, work) {
    const port = await unusedPort();
    const environment = {
      ...process.env,
      PORT: String(port),
      HTTP_HOST: '127.0.0.1',
      NODE_ENV: 'test',
      WEB_ORIGIN: web,
      DATABASE_URL: databaseUrl,
      SETUP_TOKEN: '',
      SWAGGER_ENABLED: 'false',
      FILE_STORAGE_DIR: folder,
    };
    delete environment.TRUST_PROXY;
    if (trust !== undefined) environment.TRUST_PROXY = trust;
    const child = spawn(process.execPath, [main], {
      cwd: folder,
      env: environment,
      stdio: 'ignore',
      windowsHide: true,
    });
    const base = `http://127.0.0.1:${port}/api/v1/`;
    try {
      const deadline = Date.now() + 15000;
      for (;;) {
        assert.equal(child.exitCode, null, 'la API terminó antes de escuchar');
        try {
          await fetch(base + 'health/live');
          break;
        } catch (error) {
          if (Date.now() > deadline) throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      await h.owner.query('DELETE FROM auluniva.auth_attempts');
      await work((path, body, forwarded, cookie = '') =>
        fetch(base + path, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: web,
            'X-Auluniva-Client': 'web',
            'X-Forwarded-For': forwarded,
            Cookie: cookie,
          },
          body: JSON.stringify(body),
        }),
      );
    } finally {
      if (child.exitCode === null) {
        const exit = once(child, 'exit');
        child.kill();
        await exit;
      }
    }
  }

  const counted = async (address) =>
    (
      await h.owner.query('SELECT attempts FROM auluniva.auth_attempts WHERE key_hash=$1', [
        bucket(address),
      ])
    ).rows[0]?.attempts ?? 0;

  const everyFlow = async (send, forwarded) => {
    const login = await send(
      'identity/login',
      { email: 'admin@example.test', password },
      forwarded,
    );
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const change = await send(
      'identity/password',
      {
        currentPassword: 'no es la actual',
        newPassword: 'a'.repeat(20),
        confirmation: 'a'.repeat(20),
      },
      forwarded,
      cookie,
    );
    assert.equal(change.status, 400);
    const reset = await send(
      'identity/password-reset',
      { token: 'z'.repeat(43), password: 'a'.repeat(20), confirmation: 'a'.repeat(20) },
      forwarded,
    );
    assert.equal(reset.status, 400);
  };

  for (const trust of [undefined, 'false']) {
    test(`con TRUST_PROXY ${trust ?? 'sin definir'} se ignora X-Forwarded-For`, async () => {
      await withServer(trust, async (send) => {
        await everyFlow(send, client);
        assert.equal(await counted(client), 0);
        assert.equal(await counted('127.0.0.1'), 3);
        const statuses = [];
        for (let attempt = 0; attempt < 18; attempt += 1)
          statuses.push(
            (
              await send(
                'identity/login',
                { email: `nadie${attempt}@example.test`, password },
                `192.0.2.${attempt + 1}`,
              )
            ).status,
          );
        assert.deepEqual(
          statuses,
          [...Array(17).fill(401), 429],
          'falsear la IP no evita el límite',
        );
      });
    });
  }

  test('con TRUST_PROXY=true cuenta la dirección que añade el proxy y no la inventada', async () => {
    await withServer('true', async (send) => {
      await everyFlow(send, `${forged}, ${client}`);
      assert.equal(await counted(client), 3);
      assert.equal(await counted(forged), 0);
      assert.equal(await counted('127.0.0.1'), 0);
      for (let attempt = 0; attempt < 20; attempt += 1)
        await send(
          'identity/login',
          { email: `nadie${attempt}@example.test`, password },
          '192.0.2.200',
        );
      const other = await send(
        'identity/login',
        { email: 'admin@example.test', password },
        '192.0.2.201',
      );
      assert.equal(other.status, 200, 'el límite de una persona no bloquea a las demás');
    });
  });

  test('la variable está apagada por defecto y solo admite true o false', () => {
    const base = { DATABASE_URL: databaseUrl, WEB_ORIGIN: web };
    assert.equal(validateEnvironment(base).TRUST_PROXY, false);
    assert.equal(validateEnvironment({ ...base, TRUST_PROXY: 'true' }).TRUST_PROXY, true);
    for (const value of ['1', 'yes', 'loopback'])
      assert.throws(() => validateEnvironment({ ...base, TRUST_PROXY: value }));
  });
});
