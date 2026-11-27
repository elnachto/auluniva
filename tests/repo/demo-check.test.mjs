import assert from 'node:assert/strict';
import test from 'node:test';
import { checkDemo, demoOrigin } from '../../scripts/demo-check.mjs';

const token = 'A'.repeat(43);
function fixture({
  fail = '',
  role = 'student',
  emptyCourses = false,
  loginBody = { signedIn: true },
} = {}) {
  const calls = [];
  const logs = [];
  return {
    calls,
    logs,
    options: {
      baseUrl: 'https://demo.example.test',
      log: (line) => logs.push(line),
      fetchImpl: async (url, options) => {
        calls.push({ url, ...options });
        const path = new URL(url).pathname;
        if (path === fail)
          return Response.json({ detail: 'No imprimir cuerpos privados' }, { status: 503 });
        if (path === '/api/v1/health/ready')
          return Response.json({ api: 'available', database: 'available' });
        if (['/', '/acceso'].includes(path)) return new Response('<html></html>');
        if (path === '/api/v1/identity/login')
          return Response.json(loginBody, {
            headers: { 'Set-Cookie': `__Host-auluniva_session=${token}; Path=/; HttpOnly; Secure` },
          });
        if (path === '/api/v1/identity/session')
          return Response.json({ role, user: { email: 'ana.quispe@demo.auluniva.test' } });
        if (path === '/api/v1/courses')
          return Response.json({
            courses: emptyCourses
              ? []
              : [
                  {
                    id: '12345678-1234-4234-8234-123456789abc',
                    name: 'Curso demo',
                    code: 'sis-112',
                  },
                ],
            nextCursor: null,
          });
        if (path === '/api/v1/identity/logout') return Response.json({ signedOut: true });
        throw new Error('Ruta inesperada');
      },
    },
  };
}

test('recorrido correcto usa CSRF real y cookie, lee cursos y revoca la sesión sin exponer secretos', async () => {
  const { options, calls, logs } = fixture();
  const result = await checkDemo(options);
  assert.equal(result.ok, true);
  assert.equal(result.checks.length, 7);
  const login = calls.find((call) => call.url.endsWith('/login'));
  assert.equal(login.headers.Origin, 'https://demo.example.test');
  assert.equal(login.headers['X-Auluniva-Client'], 'web');
  assert.equal(JSON.parse(login.body).email, 'ana.quispe@demo.auluniva.test');
  const courses = calls.find((call) => call.url.endsWith('/courses'));
  assert.equal(courses.headers.Cookie, `__Host-auluniva_session=${token}`);
  assert.ok(calls.at(-1).url.endsWith('/logout'));
  assert.ok(calls.every((call) => call.redirect === 'error' && call.signal));
  assert.ok(!logs.join('\n').includes(token));
  assert.ok(!logs.join('\n').includes('EstudianteDemo2026!'));
  assert.match(logs.at(-1), /DEMO VALIDADA/);
});

test('fallos públicos, matrícula vacía o sesión de otro rol invalidan la demo y cierran sesión', async () => {
  for (const settings of [
    { fail: '/api/v1/health/ready' },
    { fail: '/' },
    { fail: '/acceso' },
    { fail: '/api/v1/courses' },
    { emptyCourses: true },
    { role: 'administrator' },
  ]) {
    const { options, calls } = fixture(settings);
    assert.equal((await checkDemo(options)).ok, false);
    assert.ok(calls.at(-1).url.endsWith('/logout'));
    if (settings.role) assert.ok(!calls.some((call) => call.url.endsWith('/courses')));
  }
});

test('login fallido no consulta cursos; respuesta inválida tras emitir cookie intenta cerrarla', async () => {
  const denied = fixture({ fail: '/api/v1/identity/login' });
  assert.equal((await checkDemo(denied.options)).ok, false);
  assert.ok(!denied.calls.some((call) => call.url.endsWith('/courses')));
  const invalid = fixture({ loginBody: { signedIn: false } });
  assert.equal((await checkDemo(invalid.options)).ok, false);
  assert.ok(invalid.calls.at(-1).url.endsWith('/logout'));
});

test('no informa éxito si no puede cerrar sesión y no imprime errores de transporte privados', async () => {
  const failedLogout = fixture({ fail: '/api/v1/identity/logout' });
  assert.equal((await checkDemo(failedLogout.options)).ok, false);
  const logs = [];
  assert.equal(
    (
      await checkDemo({
        log: (line) => logs.push(line),
        fetchImpl: async () => {
          throw new Error('secret-token');
        },
      })
    ).ok,
    false,
  );
  assert.ok(!logs.join('\n').includes('secret-token'));
});

test('URL por defecto local, URL remota HTTPS y rechazo previo de redirección o credenciales en URL', async () => {
  assert.equal(demoOrigin(), 'http://127.0.0.1:3000');
  assert.equal(demoOrigin('https://auluniva.org/'), 'https://auluniva.org');
  for (const baseUrl of [
    'https://user:secret@auluniva.org',
    'http://auluniva.org',
    'https://auluniva.org/path',
    'https://auluniva.org?secret=x',
    'file:///tmp/a',
  ]) {
    let called = false;
    await assert.rejects(
      checkDemo({
        baseUrl,
        fetchImpl: async () => {
          called = true;
        },
      }),
    );
    assert.equal(called, false);
  }
});
