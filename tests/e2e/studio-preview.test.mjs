import assert from 'node:assert/strict';
import { test } from 'node:test';

const origin = process.env.WEB_ORIGIN ?? 'http://127.0.0.1:3000';
const read = (path) => fetch(origin + path, { signal: AbortSignal.timeout(15000) });
test('solo el lienzo público de Studio admite un marco del mismo origen', async () => {
  for (const path of ['/acceso', '/administracion/apariencia', '/vista-previa/apariencia/otra']) {
    const response = await read(path);
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  }
  const preview = await read('/vista-previa/apariencia?language=en');
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.match(preview.headers.get('content-security-policy'), /frame-ancestors 'self'/);
  assert.match(preview.headers.get('content-security-policy'), /object-src 'none'/);
});
test('el lienzo público no crea una sesión ni ofrece envío de credenciales', async () => {
  const response = await read('/vista-previa/apariencia?language=en');
  assert.equal(response.headers.get('set-cookie'), null);
  const html = await response.text();
  assert.match(html, /access-custom-heading/);
  assert.match(html, /Preview.*no account access/);
  assert.match(html, /inert/);
  assert.match(html, /readonly/i);
  assert.doesNotMatch(html, /<input[^>]+name="(?:email|password)"/);
  const spanish = await (await read('/vista-previa/apariencia?language=es')).text();
  assert.match(spanish, /Vista previa.*sin acceso a cuentas/);
});
