import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { parseEnv } from 'node:util';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createPrompt } from '../scripts/reset-password.mjs';
import { createHarness, password } from './support/harness.mjs';

const next = 'Recuperada desde la consola 2027!';

describe('Recuperación por consola: pnpm admin:reset-password', { concurrency: false }, () => {
  let h, ownerUrl, student;

  before(async () => {
    const url = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL);
    h = await createHarness('Admin reset test');
    url.pathname = '/' + h.database;
    ownerUrl = url.href;
    const created = await h.json(
      await h.req('students/accounts', 'POST', { name: 'Ana Prueba', email: 'ana@example.test' }),
      201,
    );
    student = created.account;
    await h.json(
      await h.req('students/activate', 'POST', { token: created.invitation.token, password }, ''),
      200,
    );
  });
  beforeEach(async () => {
    await h.owner.query('DELETE FROM auluniva.auth_attempts');
  });
  after(async () => {
    await h?.close();
  });

  async function command(...answers) {
    const child = spawn(process.execPath, ['scripts/reset-password.mjs'], {
      env: { ...process.env, MIGRATION_DATABASE_URL: ownerUrl },
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (chunk) => (output += chunk));
    child.stdin.end(answers.map((answer) => answer + '\n').join(''));
    const [code] = await once(child, 'close');
    return { code, output };
  }
  const status = async (cookie) =>
    (await h.req('identity/session', 'GET', undefined, cookie)).status;
  const loginStatus = async (email, secret) =>
    (await h.req('identity/login', 'POST', { email, password: secret }, '')).status;
  const hashes = async () =>
    (await h.owner.query('SELECT email,password_hash FROM auluniva.users ORDER BY email')).rows;

  test('cambia la clave de la administración y revoca solo sus sesiones', async () => {
    const adminOne = await h.login('admin@example.test');
    const adminTwo = await h.login('admin@example.test');
    const other = await h.login('ana@example.test');
    const result = await command(' ADMIN@example.test ', next, next);
    assert.equal(result.code, 0, result.output);
    assert.match(result.output, /admin@example\.test/);
    assert.match(result.output, /Contraseña actualizada\. Sesiones cerradas: \d+/);
    assert.ok(!result.output.includes(next), 'la clave no se imprime');
    assert.ok(!result.output.includes('scrypt-v1'), 'el hash no se imprime');
    for (const cookie of [h.admin, adminOne, adminTwo]) assert.equal(await status(cookie), 401);
    assert.equal(await status(other), 200);
    assert.equal(await loginStatus('admin@example.test', password), 401);
    assert.equal(await loginStatus('admin@example.test', next), 200);
    h.admin = await h.login('admin@example.test', next);
  });

  test('anula los enlaces de restablecimiento pendientes de esa cuenta', async () => {
    const link = (
      await h.json(await h.req(`students/accounts/${student.id}/password-reset`, 'POST', {}), 200)
    ).reset;
    assert.equal((await command('ana@example.test', next, next)).code, 0);
    const consumed = await h.req(
      'identity/password-reset',
      'POST',
      { token: link.token, password, confirmation: password },
      '',
    );
    assert.equal(consumed.status, 400);
    assert.equal(await loginStatus('ana@example.test', next), 200);
  });

  test('un dato incorrecto o una cancelación no cambian nada', async () => {
    const before = await hashes();
    const cookie = await h.login('admin@example.test', next);
    for (const [answers, message] of [
      [['nadie@example.test', password, password], /No existe una cuenta/],
      [['admin@example.test', 'corta', 'corta'], /entre 15 y 128/],
      [['admin@example.test', password, password + 'x'], /no coinciden/],
      [['admin@example.test'], /cancelada/],
    ]) {
      const result = await command(...answers);
      assert.equal(result.code, 1, result.output);
      assert.match(result.output, message);
    }
    assert.deepEqual(await hashes(), before);
    assert.equal(await status(cookie), 200);
  });

  test('en una terminal la contraseña no se muestra al escribirla', async () => {
    const input = Object.assign(new PassThrough(), { isTTY: true });
    const output = new PassThrough();
    let shown = '';
    output.on('data', (chunk) => (shown += chunk));
    const prompt = createPrompt(input, output);
    const visible = prompt.ask('Correo: ');
    input.write('persona@example.test\r');
    assert.equal(await visible, 'persona@example.test');
    const hidden = prompt.ask('Clave: ', { hidden: true });
    input.write('secreto-que-no-se-ve\r');
    assert.equal(await hidden, 'secreto-que-no-se-ve');
    prompt.close();
    assert.match(shown, /persona@example\.test/);
    assert.match(shown, /Clave: /);
    assert.ok(!shown.includes('secreto'));
  });
});
