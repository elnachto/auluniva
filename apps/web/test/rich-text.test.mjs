import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { editorHtml, safeEditorUrl, isContentFormat } from '../src/lib/rich-text.ts';
const require = createRequire(import.meta.url),
  ts = require('typescript');
const source = ts.transpileModule(
  readFileSync(new URL('../src/components/rich-content.tsx', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } },
).outputText;
const exports = {};
new Function('require', 'exports', source)(require, exports);
test('texto plano conserva etiquetas literales al abrir el editor y al leer', () => {
  const value = '<script>alert("x")</script>\n<strong>literal</strong>&';
  assert.equal(
    editorHtml(value, 'plain'),
    '<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p><p>&lt;strong&gt;literal&lt;/strong&gt;&amp;</p>',
  );
  const html = renderToStaticMarkup(createElement(exports.RichContent, { value }));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.equal(
    editorHtml('<p><strong>Hello</strong></p>', 'html'),
    '<p><strong>Hello</strong></p>',
  );
});
test('HTML explícito conserva formato sanitizado y código escapado', () => {
  const value =
    '<p><strong>Safe</strong></p><pre><code class="language-javascript">&lt;script&gt;alert(1)&lt;/script&gt;</code></pre>';
  const html = renderToStaticMarkup(createElement(exports.RichContent, { value, format: 'html' }));
  assert.ok(html.includes('<strong>Safe</strong>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
});
test('URL ejecutables, imágenes sin HTTPS y formatos desconocidos se rechazan', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,test', '//example.test/a', '/relative'])
    assert.equal(safeEditorUrl(url), false);
  assert.equal(safeEditorUrl('https://example.test/a', true), true);
  assert.equal(safeEditorUrl('http://example.test/a', true), false);
  assert.equal(safeEditorUrl('mailto:teacher@example.test'), true);
  assert.equal(isContentFormat(undefined), true);
  assert.equal(isContentFormat('html'), true);
  assert.equal(isContentFormat('markdown'), false);
});
test('el editor vacío no arrastra saltos de línea y las líneas en blanco son párrafos vacíos', () => {
  assert.equal(editorHtml('', 'plain'), '');
  assert.equal(editorHtml('   ', undefined), '');
  assert.equal(editorHtml('a\n\nb', 'plain'), '<p>a</p><p></p><p>b</p>');
  assert.equal(safeEditorUrl('data:image/png;base64,AAAA', true), false);
  assert.equal(safeEditorUrl('http://example.test/a.png', true), false);
  assert.equal(safeEditorUrl('https://example.test/a.png', true), true);
  assert.equal(safeEditorUrl('javascript:alert(1)'), false);
  assert.equal(safeEditorUrl('mailto:docente@example.test'), true);
});
