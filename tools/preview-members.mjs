// Auluniva · GPL-3.0-or-later. Loopback-only, explicit allowlist; no DB/session/API.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { es } from '../apps/web/src/i18n/es.ts';
import { en } from '../apps/web/src/i18n/en.ts';

const root = new URL('../', import.meta.url);
const font = (pkg, file) =>
  new URL(
    `node_modules/.pnpm/${pkg.replace('/', '+')}@5.3.0/node_modules/${pkg}/files/${file}`,
    root,
  );
const assets = new Map([
  [
    '/clase-estudiante.css',
    [new URL('docs/mockups/clase-estudiante.css', root), 'text/css; charset=utf-8'],
  ],
  [
    '/clase-estudiante.mjs',
    [new URL('docs/mockups/clase-estudiante.mjs', root), 'text/javascript; charset=utf-8'],
  ],
  ['/assets/earthrise.jpg', [new URL('docs/mockups/assets/earthrise.jpg', root), 'image/jpeg']],
  ['/assets/blue-marble.jpg', [new URL('docs/mockups/assets/blue-marble.jpg', root), 'image/jpeg']],
  ['/integrantes.css', [new URL('docs/mockups/integrantes.css', root), 'text/css; charset=utf-8']],
  [
    '/integrantes.mjs',
    [new URL('docs/mockups/integrantes.mjs', root), 'text/javascript; charset=utf-8'],
  ],
  ['/marca/auluniva.svg', [new URL('apps/web/public/marca/auluniva.svg', root), 'image/svg+xml']],
  [
    '/marca/auluniva-blanco.svg',
    [new URL('apps/web/public/marca/auluniva-blanco.svg', root), 'image/svg+xml'],
  ],
  [
    '/fonts/bricolage.woff2',
    [
      font(
        '@fontsource-variable/bricolage-grotesque',
        'bricolage-grotesque-latin-wght-normal.woff2',
      ),
      'font/woff2',
    ],
  ],
  [
    '/fonts/hanken.woff2',
    [
      font('@fontsource-variable/hanken-grotesk', 'hanken-grotesk-latin-wght-normal.woff2'),
      'font/woff2',
    ],
  ],
  [
    '/fonts/serif.woff2',
    [font('@fontsource/source-serif-4', 'source-serif-4-latin-600-normal.woff2'), 'font/woff2'],
  ],
  [
    '/fonts/sans.woff2',
    [font('@fontsource/source-sans-3', 'source-sans-3-latin-400-normal.woff2'), 'font/woff2'],
  ],
]);
const catalogs = Object.fromEntries(
  Object.entries({ es, en }).map(([locale, catalog]) => [
    locale,
    Object.fromEntries(
      Object.entries(catalog).filter(
        ([key]) => key.startsWith('designPreview.') || key.startsWith('classPreview.'),
      ),
    ),
  ]),
);
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const templates = new Map([
  ['/integrantes.html', await readFile(new URL('docs/mockups/integrantes.html', root), 'utf8')],
  [
    '/clase-estudiante.html',
    await readFile(new URL('docs/mockups/clase-estudiante.html', root), 'utf8'),
  ],
]);
const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405).end();
    return;
  }
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    let body;
    let type;
    if (url.pathname === '/' || templates.has(url.pathname)) {
      const locale = url.searchParams.get('lang') === 'en' ? 'en' : 'es';
      const template = templates.get(url.pathname === '/' ? '/integrantes.html' : url.pathname);
      body = template.replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
        if (key === 'messages') {
          const prefix =
            url.pathname === '/clase-estudiante.html' ? 'classPreview.' : 'designPreview.';
          const pageCatalogs = Object.fromEntries(
            Object.entries(catalogs).map(([code, catalog]) => [
              code,
              Object.fromEntries(
                Object.entries(catalog).filter(([name]) => name.startsWith(prefix)),
              ),
            ]),
          );
          return JSON.stringify(pageCatalogs).replace(/</g, '\\u003c');
        }
        if (key === 'locale') return locale;
        if (key === 'classDate')
          return new Intl.DateTimeFormat(locale, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC',
          }).format(new Date('2026-11-06T00:00:00Z'));
        if (key === 'checkedEs') return locale === 'es' ? 'checked' : '';
        if (key === 'checkedEn') return locale === 'en' ? 'checked' : '';
        if (!catalogs[locale][key]) throw new Error(`Missing translation: ${key}`);
        return escape(catalogs[locale][key]);
      });
      type = 'text/html; charset=utf-8';
    } else if (url.pathname === '/guia-observacion.txt') {
      const locale = url.searchParams.get('lang') === 'en' ? 'en' : 'es';
      body = catalogs[locale]['classPreview.guide'];
      type = 'text/plain; charset=utf-8';
      response.setHeader('Content-Disposition', 'attachment; filename="guia-observacion.txt"');
    } else if (assets.has(url.pathname)) {
      const [path, contentType] = assets.get(url.pathname);
      body = await readFile(path);
      type = contentType;
    } else {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': type });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end('Preview unavailable');
  }
});
server.listen(4180, '127.0.0.1', () =>
  console.log(
    'Previas: http://127.0.0.1:4180/integrantes.html y http://127.0.0.1:4180/clase-estudiante.html',
  ),
);
server.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
process.on('SIGINT', () => server.close());
