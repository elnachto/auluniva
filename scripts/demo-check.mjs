import { pathToFileURL } from 'node:url';

class CheckFailure extends Error {}

export function demoOrigin(value = 'http://127.0.0.1:3000') {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new CheckFailure('La URL base debe ser un origen HTTP o HTTPS válido.');
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new CheckFailure('Usa solo el origen, sin credenciales, ruta, consulta ni fragmento.');
  if (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
    throw new CheckFailure('Las demos remotas requieren HTTPS.');
  return url.origin;
}

function requireValue(condition, message) {
  if (!condition) throw new CheckFailure(message);
}

function sessionCookie(response) {
  const headers = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie') ?? ''];
  const matches = headers.filter((value) => /^(?:__Host-)?auluniva_session=/.test(value));
  requireValue(matches.length === 1, 'Login sin una cookie de sesión reconocida.');
  const cookie = matches[0].split(';')[0];
  requireValue(
    /^(?:__Host-)?auluniva_session=[A-Za-z0-9_-]{43}$/.test(cookie),
    'Cookie de sesión inválida.',
  );
  return cookie;
}

export async function checkDemo({
  baseUrl,
  email = 'ana.quispe@demo.auluniva.test',
  password = 'EstudianteDemo2026!',
  fetchImpl = fetch,
  log = console.log,
} = {}) {
  const origin = demoOrigin(baseUrl);
  requireValue(
    typeof email === 'string' && email.trim() && typeof password === 'string' && password,
    'La cuenta demo necesita correo y contraseña.',
  );
  const checks = [];
  let cookie;
  const request = (path, options = {}) =>
    fetchImpl(origin + path, { ...options, redirect: 'error', signal: AbortSignal.timeout(9000) });
  async function step(name, work) {
    try {
      const message = await work();
      checks.push({ name, ok: true });
      log(`OK · ${name}${message ? ': ' + message : ''}`);
      return true;
    } catch (error) {
      const message =
        error instanceof CheckFailure
          ? error.message
          : 'No se pudo confirmar la conexión o respuesta.';
      checks.push({ name, ok: false });
      log(`FALLO · ${name}: ${message}`);
      return false;
    }
  }
  const authHeaders = () => ({
    Origin: origin,
    'X-Auluniva-Client': 'web',
    ...(cookie ? { Cookie: cookie } : {}),
  });
  log(`Verificación de demo: ${origin}`);
  await step('API y PostgreSQL', async () => {
    const response = await request('/api/v1/health/ready');
    requireValue(response.status === 200, `HTTP ${response.status}, se esperaba 200.`);
    const body = await response.json();
    requireValue(
      body.api === 'available' && body.database === 'available',
      'La API o PostgreSQL no están disponibles.',
    );
  });
  for (const [name, path] of [
    ['Portada', '/'],
    ['Acceso', '/acceso'],
  ])
    await step(name, async () => {
      const response = await request(path);
      requireValue(response.status === 200, `HTTP ${response.status}, se esperaba 200.`);
      await response.body?.cancel();
    });
  try {
    const loggedIn = await step('Login de estudiante demo', async () => {
      const response = await request('/api/v1/identity/login', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      requireValue(response.status === 200, `HTTP ${response.status}, se esperaba 200.`);
      cookie = sessionCookie(response);
      requireValue((await response.json()).signedIn === true, 'El servidor no confirmó la sesión.');
    });
    if (loggedIn) {
      const student = await step('Sesión estudiantil', async () => {
        const response = await request('/api/v1/identity/session', { headers: authHeaders() });
        requireValue(response.status === 200, `HTTP ${response.status}, se esperaba 200.`);
        const body = await response.json();
        requireValue(
          body.role === 'student' && body.user?.email?.toLowerCase() === email.trim().toLowerCase(),
          'La sesión no pertenece al estudiante solicitado.',
        );
      });
      if (student)
        await step('Cursos del estudiante', async () => {
          const response = await request('/api/v1/courses', { headers: authHeaders() });
          requireValue(response.status === 200, `HTTP ${response.status}, se esperaba 200.`);
          const body = await response.json();
          requireValue(
            Array.isArray(body.courses) &&
              body.courses.length > 0 &&
              body.courses.every(
                (course) =>
                  typeof course.id === 'string' &&
                  typeof course.name === 'string' &&
                  typeof course.code === 'string',
              ),
            'No hay cursos o la respuesta no tiene el formato esperado.',
          );
          return `${body.courses.length} curso(s) accesible(s) en la primera página`;
        });
      else log('OMITIDO · Cursos: no se confirmó una sesión estudiantil.');
    } else log('OMITIDO · Sesión y cursos: el login no se confirmó.');
  } finally {
    if (cookie)
      await step('Cerrar sesión de comprobación', async () => {
        const response = await request('/api/v1/identity/logout', {
          method: 'POST',
          headers: authHeaders(),
        });
        requireValue(
          response.status === 200 && (await response.json()).signedOut === true,
          'No se confirmó el cierre de sesión.',
        );
      });
  }
  const failed = checks.filter((result) => !result.ok).length;
  log(
    `Resumen: ${checks.length - failed} comprobaciones correctas; ${failed} fallidas. ${failed ? 'DEMO NO VALIDADA.' : 'DEMO VALIDADA.'}`,
  );
  return { ok: failed === 0, checks };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (args[0] === '--') args.shift();
    requireValue(args.length <= 1, 'Uso: pnpm demo:check [URL_BASE]');
    const result = await checkDemo({
      baseUrl: args[0] ?? process.env.DEMO_BASE_URL,
      email: process.env.DEMO_EMAIL,
      password: process.env.DEMO_PASSWORD,
    });
    process.exitCode = result.ok ? 0 : 1;
  } catch (error) {
    console.error(
      error instanceof CheckFailure
        ? error.message
        : 'No se pudo completar la verificación de la demo.',
    );
    process.exitCode = 1;
  }
}
