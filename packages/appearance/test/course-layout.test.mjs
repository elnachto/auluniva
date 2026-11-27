import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCourseLayout, validCourseLayout } from '../course-layout.js';
test('documento nuevo independiente, orden y vistas registrados sin autoridad', () => {
  const a = initialCourseLayout(),
    b = initialCourseLayout();
  a.blocks.reverse();
  a.blocks[0].label = 'Actividades 世界';
  a.unitView = 'list';
  assert.ok(validCourseLayout(a));
  assert.equal(b.blocks[0].key, 'overview');
  assert.equal(b.blocks[0].label, '');
  assert.deepEqual(Object.keys(a).sort(), ['blocks', 'schemaVersion', 'unitView']);
});
test('rechaza bloques arbitrarios, duplicados, scripts/campos extra y aula vacía', () => {
  const base = initialCourseLayout();
  for (const change of [
    { schemaVersion: 2 },
    { unitView: 'html' },
    { css: 'x' },
    { permissions: ['course:update'] },
    { blocks: [] },
    { blocks: [...base.blocks, base.blocks[0]] },
    { blocks: base.blocks.map((b) => ({ ...b, enabled: false })) },
    { blocks: base.blocks.map((b, n) => (n === 0 ? { ...b, key: 'grades' } : b)) },
    { blocks: base.blocks.map((b, n) => (n === 0 ? { ...b, script: 'alert(1)' } : b)) },
  ])
    assert.equal(validCourseLayout({ ...base, ...change }), false);
});
test('etiquetas limitadas, sin controles; nombres institucionales literales', () => {
  for (const label of ['x'.repeat(61), ' bad', 'bad\n', 'bad\u202e']) {
    const a = initialCourseLayout();
    a.blocks[0].label = label;
    assert.equal(validCourseLayout(a), false);
  }
  const a = initialCourseLayout();
  a.blocks[0].label = '<b>My course</b>';
  assert.equal(validCourseLayout(a), true);
});
