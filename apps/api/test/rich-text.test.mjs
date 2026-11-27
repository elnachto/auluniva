import assert from 'node:assert/strict';
import test from 'node:test';
import { contentFormat, richText, sanitizeRichHtml } from '../dist/contracts/rich-text.js';
import { assignmentInput, assignmentUpdate } from '../dist/modules/assignments/assignment.input.js';
import {
  announcementInput,
  announcementUpdate,
} from '../dist/modules/announcements/announcement.input.js';
import { unitInput } from '../dist/modules/course-structure/course-structure.input.js';
const sample =
  '<p>Hello <strong>world</strong></p><ul><li>One</li></ul><pre><code class="language-javascript">const x = &lt;tag&gt;;</code></pre>';
test('conserva formato, listas, código escapado e imagen HTTPS accesible', () => {
  assert.equal(richText(sample, 'html'), sample);
  const image = '<img src="https://example.test/a.png" alt="Diagrama" />';
  assert.equal(richText(image, 'html'), image);
  const link = sanitizeRichHtml('<a href="https://example.test" target="_blank">Link</a>');
  assert.ok(link.includes('rel="noopener noreferrer"'));
  assert.ok(!link.includes('target='));
});
test('XSS: descarta eventos, protocolos ejecutables, SVG, iframe, estilos y HTML mutado', () => {
  for (const payload of [
    '<script>alert(1)</script><p>Safe</p>',
    '<img src="https://example.test/a" alt="a" onerror="alert(1)">',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="jav&#x61;script:alert(1)">x</a>',
    '<img src="data:image/svg+xml;base64,PHN2Zz4=" alt="a">',
    '<img src="//example.test/a" alt="a">',
    '<svg><g onload="alert(1)"></g></svg>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
    '<p style="background:url(javascript:alert(1))" onclick="alert(1)">Safe</p>',
    '<math><mtext><table><mglyph><style><!--</style><img title="--><img src=x onerror=alert(1)>">',
    '<code class="language-js evil" contenteditable="true">x</code>',
    '<img src="https://example.test/a">',
  ]) {
    const clean = sanitizeRichHtml(payload);
    assert.doesNotMatch(
      clean,
      /<script|<svg|<iframe|<math|onerror=|onload=|onclick=|style=|javascript:|data:|src="\/\/|contenteditable=|class="[^"]*evil/i,
      clean,
    );
    assert.equal(sanitizeRichHtml(clean), clean);
  }
});
test('texto antiguo nunca se interpreta como HTML ni se pierde al convertirlo para el editor', () => {
  const old = '<script>alert(1)</script>\n<strong>literal</strong>';
  assert.equal(richText(old, contentFormat(undefined)), old);
  assert.throws(() => contentFormat('markdown'));
  for (const invalid of [
    '',
    '<p><br></p>',
    '<script>x</script>',
    '<img src="javascript:x" alt="a">',
    '<p>&nbsp;</p>',
  ])
    assert.throws(() => richText(invalid, 'html'));
  assert.throws(() => richText('x'.repeat(8001), 'plain'));
});
test('todos los contratos HTTP limpian HTML al crear y editar, rechazando formatos desconocidos', () => {
  const evil = '<p onclick="x()">Safe <strong>body</strong></p><script>x()</script>';
  const inputs = [
    [
      assignmentInput,
      { title: 'Task', instructions: evil, dueDate: null, state: 'draft' },
      'instructions',
    ],
    [
      assignmentUpdate,
      { title: 'Task', instructions: evil, dueDate: null, state: 'published', version: 1 },
      'instructions',
    ],
    [announcementInput, { title: 'News', body: evil }, 'body'],
    [announcementUpdate, { title: 'News', body: evil, active: true, version: 1 }, 'body'],
    [unitInput, { title: 'Unit', content: evil, state: 'draft' }, 'content'],
    [
      (v) => unitInput(v, true),
      { title: 'Unit', content: evil, state: 'published', version: 1 },
      'content',
    ],
  ];
  for (const [parse, input, field] of inputs) {
    const result = parse({ ...input, format: 'html' });
    assert.equal(result[field], '<p>Safe <strong>body</strong></p>');
    assert.equal(result.format, 'html');
    assert.equal(parse(input)[field], evil);
    assert.throws(() => parse({ ...input, format: 'unknown' }));
  }
});
