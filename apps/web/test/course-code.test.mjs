import assert from 'node:assert/strict';
import test from 'node:test';
import { courseCodePattern } from '../src/lib/course-code.ts';

test('el patrón HTML admite modo v, códigos con guion y guion bajo', () => {
  const pattern = new RegExp(`^(?:${courseCodePattern})$`, 'v');
  for (const code of ['sis-112', 'SIS_112', 'ab', 'a'.repeat(40)])
    assert.equal(pattern.test(code), true, code);
  for (const code of [
    '',
    'a',
    '-sis',
    '_sis',
    'a'.repeat(41),
    'sis 112',
    'sis/112',
    'área',
    'sis[112]',
  ])
    assert.equal(pattern.test(code), false, code);
});
