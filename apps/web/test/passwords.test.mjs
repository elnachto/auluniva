import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { es } from '../src/i18n/es.ts';
import { en } from '../src/i18n/en.ts';
import { destinationForRole, privateReturnPath } from '../src/lib/session-navigation.ts';
import { shellSessionState } from '../src/lib/shell-session.ts';
import {
  changePassword,
  createAccessReset,
  passwordErrorKey,
  resetPassword,
} from '../src/lib/password-client.ts';

const source = (name) =>
  readFileSync(new URL(`../src/components/${name}.tsx`, import.meta.url), 'utf8');
const visit = (role, hasSession = true) =>
  shellSessionState({
    access: false,
    pathname: '/cuenta',
    loading: false,
    role,
    hasSession,
    hasError: false,
  }).redirectTo;

function respond(context, status, body) {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  });
  return calls;
}

test('cualquier rol con sesión entra en /cuenta y sin sesión se pide acceso', () => {
  for (const role of ['administrator', 'staff', 'student']) {
    assert.equal(visit(role), null);
    assert.equal(destinationForRole('/cuenta', role), '/cuenta');
  }
  assert.equal(visit(null, false), '/acceso?returnTo=%2Fcuenta');
  assert.equal(privateReturnPath('/cuenta/../administracion'), '/administracion');
  assert.equal(destinationForRole('/administracion', 'student'), '/aula');
});

test('el nombre del encabezado enlaza a la cuenta, también en el menú móvil', () => {
  const links = source('institutional-shell').match(/href="\/cuenta"/g);
  assert.equal(links.length, 2);
});

test('Estudiantes y Docentes ofrecen restablecer solo a cuentas activas y activadas', () => {
  assert.match(
    source('student-directory'),
    /editor\.row\.activated && editor\.row\.active && \(\s*<AccessReset/,
  );
  const row = source('teacher-account-row');
  assert.match(row, /const resettable = usable && account\.activated;/);
  assert.match(row, /\{resettable && reset\.trigger\}/);
  assert.match(row, /\{resettable && reset\.result\}/);
  assert.match(source('invitation-link'), /reset: 'restablecer-acceso'/);
});

test('el cliente envía el cambio y el restablecimiento con la cabecera propia', async (context) => {
  const calls = respond(context, 200, { changed: true });
  const input = { currentPassword: 'a', newPassword: 'b', confirmation: 'b' };
  await changePassword(input);
  assert.equal(calls[0].url, '/api/v1/identity/password');
  assert.equal(calls[0].init.headers['X-Auluniva-Client'], 'web');
  assert.deepEqual(JSON.parse(calls[0].init.body), input);

  context.mock.restoreAll();
  const link = { token: 't'.repeat(43), expiresAt: '2027-01-01T00:00:00.000Z' };
  const issued = respond(context, 200, { reset: link });
  assert.deepEqual(await createAccessReset('teacher', 'abc'), link);
  assert.equal(issued[0].url, '/api/v1/teaching/accounts/abc/password-reset');
});

test('los rechazos llegan como mensajes propios y no como éxito', async (context) => {
  respond(context, 400, { errorCode: 'CURRENT_PASSWORD_INVALID' });
  await assert.rejects(
    changePassword({ currentPassword: 'a', newPassword: 'b', confirmation: 'b' }),
    { key: 'admin.password.wrongCurrent' },
  );
  context.mock.restoreAll();
  respond(context, 400, { errorCode: 'RESET_UNAVAILABLE' });
  await assert.rejects(resetPassword({ token: 't', password: 'p', confirmation: 'p' }), {
    key: 'admin.reset.unavailable',
  });
  context.mock.restoreAll();
  respond(context, 403, {});
  await assert.rejects(createAccessReset('student', 'abc'), { key: 'error.access' });
  context.mock.restoreAll();
  respond(context, 200, {});
  await assert.rejects(createAccessReset('student', 'abc'), { key: 'error.unconfirmed' });
  assert.equal(passwordErrorKey(429, null), 'error.rateLimit');
  assert.equal(passwordErrorKey(409, 'STUDENT_CONFLICT'), 'admin.reset.notAvailable');
});

test('los textos de cuenta y restablecimiento existen en es y en', () => {
  const keys = Object.keys(es).filter((key) => /^admin\.(password|reset)\./.test(key));
  assert.ok(keys.length >= 25);
  for (const key of keys) assert.ok(en[key] && en[key] !== es[key], key);
});

test('la pestaña se titula Mi cuenta al navegar a /cuenta', () => {
  assert.match(
    source('institutional-shell'),
    /pathname === '\/cuenta'\s*\?\s*'admin\.password\.pageTitle'/,
  );
  assert.equal(es['admin.password.pageTitle'], 'Mi cuenta');
  assert.equal(en['admin.password.pageTitle'], 'My account');
});
