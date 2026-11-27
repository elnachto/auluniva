import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import {
  measure,
  percentile,
  perfOptions,
  renderReport,
  runPerf,
} from '../../scripts/perf-check.mjs';

test('carga local por defecto y parámetros estrictos', () => {
  assert.deepEqual(perfOptions([]), {
    baseUrl: 'http://127.0.0.1:3400',
    connections: 20,
    duration: 15,
  });
  assert.equal(
    perfOptions(['http://localhost:3100', '--connections', '2', '--duration', '1']).connections,
    2,
  );
  for (const args of [
    ['https://auluniva.org'],
    ['http://127.0.0.1:3400/aula'],
    ['--duration', '0'],
    ['--connections', 'NaN'],
    ['--duration'],
    ['--foo'],
  ])
    assert.throws(() => perfOptions(args));
  assert.equal(
    perfOptions(['https://example.test', '--allow-remote']).baseUrl,
    'https://example.test',
  );
});

test('percentiles por rango próximo, incluido p95 distinto de p97,5', () => {
  const histogram = new Map(Array.from({ length: 100 }, (_, i) => [(i + 1) * 100, 1]));
  assert.equal(percentile(histogram, 50), 50);
  assert.equal(percentile(histogram, 95), 95);
  assert.equal(percentile(histogram, 99), 99);
  assert.equal(percentile(new Map(), 95), null);
});

const fakeCannon = (options, callback) => {
  const events = new EventEmitter();
  queueMicrotask(() => {
    events.emit('response', {}, options.url.endsWith('/bad') ? 401 : 200, 10, 12.5);
    callback(null, { requests: { average: 1, total: 1 }, errors: 0, timeouts: 0, duration: 1 });
  });
  return events;
};

test('no presenta respuestas 401 rápidas como percentiles válidos', async () => {
  const result = await measure(fakeCannon, { url: 'http://localhost/bad' });
  assert.equal(result.badStatus, 1);
  assert.equal(result.p95, null);
});

test('mide rutas privadas con cookie y la revoca sin exponerla en el informe', async () => {
  const paths = [];
  const cookie = `auluniva_session=${'a'.repeat(43)}`;
  const fetchImpl = async (url, options) => {
    const path = new URL(url).pathname;
    paths.push(path);
    if (path.endsWith('/login'))
      return new Response('{"signedIn":true}', {
        headers: { 'set-cookie': cookie + '; HttpOnly' },
      });
    if (path.endsWith('/session')) return Response.json({ role: 'student' });
    if (path === '/api/v1/courses') return Response.json({ courses: [{ id: 'demo' }] });
    if (path.endsWith('/logout')) {
      assert.equal(options.headers.Cookie, cookie);
      return Response.json({ signedOut: true });
    }
    return new Response('ok');
  };
  let report;
  const result = await runPerf(perfOptions([]), {
    fetchImpl,
    autocannon: (options, callback) => {
      if (options.url.includes('/courses') || options.url.endsWith('/aula'))
        assert.equal(options.headers.Cookie, cookie);
      else assert.equal(options.headers.Cookie, undefined);
      return fakeCannon(options, callback);
    },
    save: async (_path, content) => {
      report = content;
    },
    log: () => {},
  });
  assert.equal(result.ok, true);
  assert.equal(result.rows.length, 5);
  assert.equal(paths.at(-1), '/api/v1/identity/logout');
  assert.ok(!report.includes(cookie));
  assert.ok(!report.includes('EstudianteDemo2026!'));
});

test('fallo parcial también genera informe y cierra sesión', async () => {
  const paths = [];
  let report;
  const result = await runPerf(perfOptions([]), {
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      paths.push(path);
      if (path.endsWith('/login'))
        return new Response('{"signedIn":true}', {
          headers: { 'set-cookie': `auluniva_session=${'b'.repeat(43)}; HttpOnly` },
        });
      if (path.endsWith('/session')) return Response.json({ role: 'student' });
      if (path.endsWith('/logout')) return Response.json({ signedOut: true });
      return new Response('error', { status: 503 });
    },
    autocannon: fakeCannon,
    save: async (_path, content) => {
      report = content;
    },
    log: () => {},
  });
  assert.equal(result.ok, false);
  assert.equal(paths.at(-1), '/api/v1/identity/logout');
  assert.match(report, /incompleta/);
  assert.match(renderReport(perfOptions([]), [], 'fallo'), /Generador:/);
});
