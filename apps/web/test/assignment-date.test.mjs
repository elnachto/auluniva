import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { isAssignmentDate, formatAssignmentDate } from '../src/lib/assignment-date.ts';
test('la fecha opcional de tarea admite días reales, sin hora ni normalización silenciosa', () => {
  for (const date of ['2000-02-29', '2024-02-29', '0001-01-01', '9999-12-31'])
    assert.equal(isAssignmentDate(date), true);
  for (const date of [
    '1900-02-29',
    '2026-02-29',
    '2026-04-31',
    '2026-13-01',
    '0000-01-01',
    '10000-01-01',
    '2026-01-01T12:00:00Z',
    null,
    '',
  ])
    assert.equal(isAssignmentDate(date), false);
  assert.throws(() => formatAssignmentDate('en', '2026-02-30'), RangeError);
});
test('se localiza por idioma sin traducir o desplazar el día de calendario', () => {
  const es = formatAssignmentDate('es', '2026-11-20'),
    en = formatAssignmentDate('en', '2026-11-20');
  assert.notEqual(es, en);
  assert.match(es, /20/);
  assert.match(en, /20/);
  assert.match(es, /2026/);
  assert.match(en, /2026/);
});
test('zonas de ambos lados de UTC muestran la misma fecha de tarea', () => {
  const code =
    "import {formatAssignmentDate} from './src/lib/assignment-date.ts';process.stdout.write(formatAssignmentDate('en','2026-11-20'));";
  const expected = formatAssignmentDate('en', '2026-11-20');
  for (const TZ of ['America/Los_Angeles', 'Pacific/Kiritimati', 'Asia/Tokyo']) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
      encoding: 'utf8',
      env: { ...process.env, TZ },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, expected);
  }
});
