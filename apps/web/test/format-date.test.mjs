import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDate, formatDateTime, formatRelativeDays } from '../src/lib/format-date.ts';

test('formatDate formats calendar dates without raw ISO or GMT offsets', () => {
  const out = formatDate('2026-11-30', 'es', 'America/La_Paz');
  assert.equal(out.includes('2026-11-30'), false);
  assert.equal(out.includes('GMT'), false);
  assert.ok(out.includes('30'));
});

test('formatDateTime omits seconds and GMT offset', () => {
  const out = formatDateTime('2026-11-30T23:59:00.000Z', 'es', 'America/La_Paz');
  assert.equal(out.includes('GMT'), false);
  assert.equal(out.includes(':00'), false);
  assert.ok(out.includes('19:59'));
});

test('formatRelativeDays produces human relative day strings in es and en', () => {
  const now = new Date('2026-11-27T14:00:00.000Z');
  assert.equal(formatRelativeDays('2026-11-27', 'es', now), 'Hoy');
  assert.equal(formatRelativeDays('2026-11-28', 'es', now), 'Mañana');
  assert.equal(formatRelativeDays('2026-11-30', 'es', now), 'En 3 días');
  assert.equal(formatRelativeDays('2026-11-25', 'es', now), 'Hace 2 días');
  assert.equal(formatRelativeDays('2026-11-30', 'en', now), 'In 3 days');
});
