import { writeFile } from 'node:fs/promises';
import { cpus, totalmem, platform, release, arch } from 'node:os';
import { pathToFileURL } from 'node:url';
import { demoOrigin } from './demo-check.mjs';

export function perfOptions(args) {
  const values = args.filter((arg) => arg !== '--');
  const options = { baseUrl: 'http://127.0.0.1:3400', connections: 20, duration: 15 };
  let baseSet = false;
  let remote = false;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (value === '--allow-remote') remote = true;
    else if (value === '--connections' || value === '--duration') {
      const number = Number(values[++i]);
      const max = value === '--duration' ? 300 : 1000;
      if (!Number.isInteger(number) || number < 1 || number > max)
        throw new Error(`Valor inválido para ${value}: entero entre 1 y ${max}.`);
      options[value.slice(2)] = number;
    } else if (!baseSet && !value.startsWith('-')) {
      options.baseUrl = value;
      baseSet = true;
    } else
      throw new Error(
        'Uso: pnpm perf:check [URL_BASE] [--connections 20] [--duration 15] [--allow-remote]',
      );
  }
  options.baseUrl = demoOrigin(options.baseUrl);
  if (!remote && !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(options.baseUrl).hostname))
    throw new Error('Carga remota bloqueada. Requiere --allow-remote explícito.');
  return options;
}

export function percentile(histogram, percent) {
  const count = [...histogram.values()].reduce((sum, n) => sum + n, 0);
  if (!count) return null;
  const rank = Math.ceil((count * percent) / 100);
  let cumulative = 0;
  for (const [value, n] of [...histogram].sort((a, b) => a[0] - b[0])) {
    cumulative += n;
    if (cumulative >= rank) return value / 100;
  }
  return null;
}

export function measure(autocannon, options) {
  return new Promise((resolve, reject) => {
    const histogram = new Map();
    let badStatus = 0;
    const instance = autocannon({ ...options, pipelining: 1 }, (error, result) => {
      if (error) return reject(error);
      resolve({
        p50: percentile(histogram, 50),
        p95: percentile(histogram, 95),
        p99: percentile(histogram, 99),
        rps: result.requests.average,
        requests: result.requests.total,
        errors: result.errors,
        timeouts: result.timeouts,
        badStatus,
        statuses: result.statusCodeStats,
        seconds: result.duration,
      });
    });
    instance.on('response', (_client, status, _bytes, milliseconds) => {
      if (status !== 200) {
        badStatus++;
        return;
      }
      const bucket = Math.round(milliseconds * 100);
      histogram.set(bucket, (histogram.get(bucket) ?? 0) + 1);
    });
  });
}

const endpoints = [
  ['Disponibilidad', '/api/v1/health/ready', false],
  ['Portada', '/', false],
  ['Cursos del estudiante', '/api/v1/courses', true],
  ['Inicio del estudiante (HTML)', '/aula', true],
  ['Datos del inicio', '/api/v1/courses/overview', true],
];

export function renderReport(options, rows, failure) {
  const cell = (value) => String(value).replace(/[|\r\n]/g, ' ');
  const metric = (n) => (n == null ? 'sin muestras' : n.toFixed(2));
  return (
    `# Rendimiento de Auluniva\n\nFecha UTC: ${new Date().toISOString()}\n\n` +
    `Generador: ${cell(platform())} ${cell(release())}, ${arch()}, Node ${process.version}; ` +
    `${cell(cpus()[0]?.model ?? 'CPU desconocida')}, ${cpus().length} CPU lógicas, ${(totalmem() / 2 ** 30).toFixed(1)} GiB RAM.\n\n` +
    `Destino: ${options.baseUrl}. Conexiones: ${options.connections}. Duración solicitada: ${options.duration} s por ruta. ` +
    `HTTP/1.1, pipelining 1, rutas secuenciales, una sesión demo compartida.\n\n` +
    `Estado: ${failure ? cell(failure) : 'completado sin errores HTTP o de conexión'}.\n\n` +
    '| Ruta | p50 ms | p95 ms | p99 ms | req/s | Respuestas | Errores | Timeouts | HTTP distinto de 200 | Duración real s |\n' +
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |\n' +
    rows
      .map(
        (r) =>
          `| ${r.path} | ${metric(r.p50)} | ${metric(r.p95)} | ${metric(r.p99)} | ${metric(r.rps)} | ${r.requests} | ${r.errors} | ${r.timeouts} | ${r.badStatus} | ${metric(r.seconds)} |`,
      )
      .join('\n') +
    '\n\nPercentiles de respuestas HTTP 200 observadas por el evento response de autocannon, con resolución de 0,01 ms y rango más próximo. ' +
    'No se sustituye p95 por p97,5. req/s incluye todas las respuestas; los timeouts son un subconjunto de errores.\n\n' +
    'Se hace una petición previa por ruta; no hay calentamiento sostenido. No se siguen redirecciones en la comprobación previa. ' +
    'El HTML de /aula no incluye la ejecución de JavaScript: por eso se mide además /courses/overview. ' +
    'No mide renderizado, usuarios concurrentes distintos ni escrituras. El equipo descrito es el generador; ' +
    'si el servidor es remoto, su hardware no se puede deducir. Compartir equipo con el servidor afecta los resultados.\n\n' +
    'Referencia de la API: https://github.com/mcollina/autocannon#instance-events\n'
  );
}

export async function runPerf(
  options,
  { autocannon, fetchImpl = fetch, save = writeFile, log = console.log } = {},
) {
  const rows = [];
  let cookie;
  let failure;
  const request = (path, init = {}) =>
    fetchImpl(options.baseUrl + path, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
  const headers = () => ({
    Origin: options.baseUrl,
    'X-Auluniva-Client': 'web',
    ...(cookie ? { Cookie: cookie } : {}),
  });
  try {
    if (!autocannon) ({ default: autocannon } = await import('autocannon'));
    const login = await request('/api/v1/identity/login', {
      method: 'POST',
      headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ana.quispe@demo.auluniva.test',
        password: process.env.DEMO_PASSWORD ?? 'EstudianteDemo2026!',
      }),
    });
    const cookies = login.headers.getSetCookie();
    cookie = cookies.find((c) => /^(?:__Host-)?auluniva_session=/.test(c))?.split(';')[0];
    if (login.status !== 200 || !cookie) throw new Error('login');
    if (!(await login.json()).signedIn) throw new Error('login');
    const session = await request('/api/v1/identity/session', { headers: headers() });
    if (session.status !== 200 || (await session.json()).role !== 'student')
      throw new Error('session');
    for (const [name, path, privateRoute] of endpoints) {
      const routeHeaders = privateRoute ? { Cookie: cookie } : {};
      const preflight = await request(path, { headers: routeHeaders });
      if (preflight.status !== 200) throw new Error(`preflight ${path}`);
      if (path === '/api/v1/courses') {
        const body = await preflight.json();
        if (!Array.isArray(body.courses) || !body.courses.length) throw new Error('courses');
      } else await preflight.arrayBuffer();
      log(`Midiendo ${name}: ${path} (${options.connections} conexiones, ${options.duration} s)`);
      const result = await measure(autocannon, {
        url: options.baseUrl + path,
        connections: options.connections,
        duration: options.duration,
        headers: routeHeaders,
      });
      rows.push({ path, ...result });
      if (result.errors || result.badStatus || result.p50 == null)
        failure = 'medición con errores; revisar antes de comparar';
    }
  } catch {
    failure = 'ejecución incompleta: revisar dependencia autocannon, destino, salud y cuenta demo';
  } finally {
    if (cookie) {
      try {
        const logout = await request('/api/v1/identity/logout', {
          method: 'POST',
          headers: headers(),
        });
        if (logout.status !== 200 || !(await logout.json()).signedOut)
          failure = 'no se confirmó el cierre de la sesión de medición';
      } catch {
        failure = 'no se confirmó el cierre de la sesión de medición';
      }
    }
    await save(
      new URL('../docs/entrega/rendimiento.md', import.meta.url),
      renderReport(options, rows, failure),
      'utf8',
    );
  }
  log('Resumen guardado en docs/entrega/rendimiento.md');
  return { ok: !failure, rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runPerf(perfOptions(process.argv.slice(2)));
    process.exitCode = result.ok ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
