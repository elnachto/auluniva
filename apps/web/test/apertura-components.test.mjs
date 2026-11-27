import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ACTIVITY_KINDS,
  clampProgress,
  isActivityKind,
  nextTabIndex,
} from '../src/components/apertura/types.ts';

test('activity kinds cover the five LMS types and reject unknown values', () => {
  assert.deepEqual(ACTIVITY_KINDS, ['assignment', 'quiz', 'material', 'forum', 'grade']);
  for (const kind of ACTIVITY_KINDS) {
    assert.equal(isActivityKind(kind), true);
  }
  assert.equal(isActivityKind('unknown'), false);
  assert.equal(isActivityKind(''), false);
});

test('clampProgress keeps real percentages bounded between 0 and 100', () => {
  assert.equal(clampProgress(0), 0);
  assert.equal(clampProgress(66.6), 67);
  assert.equal(clampProgress(100), 100);
  assert.equal(clampProgress(-15), 0);
  assert.equal(clampProgress(145), 100);
  assert.equal(clampProgress(Number.NaN), 0);
  assert.equal(clampProgress(Number.POSITIVE_INFINITY), 0);
});

test('nextTabIndex handles keyboard navigation and wraps cleanly', () => {
  assert.equal(nextTabIndex(0, 4, 'ArrowRight'), 1);
  assert.equal(nextTabIndex(3, 4, 'ArrowRight'), 0);
  assert.equal(nextTabIndex(0, 4, 'ArrowLeft'), 3);
  assert.equal(nextTabIndex(2, 4, 'Home'), 0);
  assert.equal(nextTabIndex(1, 4, 'End'), 3);
  assert.equal(nextTabIndex(1, 4, 'Enter'), null);
  assert.equal(nextTabIndex(0, 0, 'ArrowRight'), null);
});

test('apertura-3.css defines derived activity tokens and motion safety rules', () => {
  const css = readFileSync(new URL('../src/styles/apertura-3.css', import.meta.url), 'utf8');
  for (const token of [
    '--activity-assignment:',
    '--activity-quiz:',
    '--activity-material:',
    '--activity-forum:',
    '--activity-grade:',
  ]) {
    assert.ok(css.includes(token), `Missing token ${token}`);
  }
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.match(css, /\[data-motion=['"]off['"]\]/);
  assert.equal(css.includes('opacity: 0'), false);
});
