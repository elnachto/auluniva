import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  buildMonthDays,
  daysUntilDate,
  groupEventsByDate,
} from '../src/lib/calendar-client.ts';

test('buildMonthDays builds a 42-cell Monday-first calendar grid', () => {
  const cells = buildMonthDays(2026, 10);
  assert.equal(cells.length, 42);
  const nov1 = cells.find((c) => c.dateKey === '2026-11-01');
  assert.ok(nov1);
  assert.equal(nov1.inMonth, true);
  assert.equal(cells.filter((c) => c.inMonth).length, 30);
});

test('groupEventsByDate groups assignments and quizzes by ISO day', () => {
  const grouped = groupEventsByDate([
    {
      id: '1',
      source: 'assignment',
      title: 'Práctica 1',
      courseId: 'c1',
      courseName: 'Programación 1',
      dueDate: '2026-11-30',
      at: null,
      timeZone: null,
      kind: null,
    },
    {
      id: '2',
      source: 'quiz',
      title: 'Control 1',
      courseId: 'c1',
      courseName: 'Programación 1',
      dueDate: '2026-11-30',
      at: '2026-11-30T18:00:00.000Z',
      timeZone: 'UTC',
      kind: 'due',
    },
  ]);
  assert.equal(grouped.get('2026-11-30')?.length, 2);
});

test('daysUntilDate computes calendar day delta accurately', () => {
  const now = new Date('2026-11-27T14:00:00.000Z');
  assert.equal(daysUntilDate('2026-11-27', now), 0);
  assert.equal(daysUntilDate('2026-11-28', now), 1);
  assert.equal(daysUntilDate('2026-11-30', now), 3);
});

test('el título del mes solo lleva mayúscula inicial, no en cada palabra', async () => {
  const css = await readFile(new URL('../src/styles/apertura-3.css', import.meta.url), 'utf8');
  const rule = css.match(/\.ap3-calendar-month-title\s*\{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /text-transform/);
  assert.match(
    css,
    /\.ap3-calendar-month-title::first-letter\s*\{\s*text-transform:\s*uppercase;\s*\}/,
  );
});
