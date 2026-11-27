import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validZone,
  validInstant,
  parseSchedule,
  localCandidates,
  localInput,
  calendarDay,
  receptionAt,
  formatDeadline,
} from '../index.js';
test('zonas IANA explícitas e instantes UTC canónicos sin normalizar fechas inválidas', () => {
  assert.ok(validZone('UTC'));
  assert.ok(validZone('Asia/Kathmandu'));
  for (const z of ['+04:00', 'Wrong/Zone', 'GMT', null, 'UTC;drop'])
    assert.equal(validZone(z), false);
  for (const s of [
    '2026-02-30T12:00:00.000Z',
    '2026-01-01T24:00:00.000Z',
    '2026-01-01T12:00:00-04:00',
    '0000-01-01T12:00:00.000Z',
    '2026-01-01T12:00:00.123Z',
  ])
    assert.equal(validInstant(s), false);
});
test('huecos y horas dobles requieren decisión explícita, incluidos cambios de media hora', () => {
  assert.deepEqual(localCandidates('2026-03-08T02:30', 'America/New_York'), []);
  assert.deepEqual(localCandidates('2026-11-01T01:30', 'America/New_York'), [
    '2026-11-01T05:30:00.000Z',
    '2026-11-01T06:30:00.000Z',
  ]);
  assert.equal(localCandidates('2026-04-05T01:45', 'Australia/Lord_Howe').length, 2);
  assert.deepEqual(localCandidates('2011-12-30T12:00', 'Pacific/Apia'), []);
  assert.deepEqual(localCandidates('2026-02-30T10:00', 'UTC'), []);
});
test('conversiones fuera del navegador, cuartos de hora y calendario sin desplazamiento', () => {
  assert.deepEqual(localCandidates('2026-10-27T12:00', 'Asia/Kathmandu'), [
    '2026-10-27T06:15:00.000Z',
  ]);
  assert.equal(localInput('2026-10-27T06:15:00.000Z', 'Asia/Kathmandu'), '2026-10-27T12:00:00');
  assert.equal(calendarDay('2026-10-28T01:00:00.000Z', 'America/Los_Angeles'), '2026-10-27');
});
test('contrato exacto, orden de límites, cierre sin atrasos y prioridad manual', () => {
  const s = {
    timeZone: 'UTC',
    dueAt: '2026-10-27T12:00:00.000Z',
    cutoffAt: '2026-10-28T12:00:00.000Z',
  };
  for (const bad of [
    { ...s, cutoffAt: '2026-10-26T12:00:00.000Z' },
    { ...s, grade: 100 },
    { ...s, timeZone: 'wrong' },
  ])
    assert.throws(() => parseSchedule(bad));
  assert.equal(receptionAt(s, true, '2026-10-27T11:59:59.999Z'), 'open');
  assert.equal(receptionAt(s, true, s.dueAt), 'late');
  assert.equal(receptionAt(s, true, s.cutoffAt), 'closed_time');
  assert.equal(receptionAt({ ...s, cutoffAt: s.dueAt }, true, s.dueAt), 'closed_time');
  assert.equal(receptionAt(s, false, '2026-10-27T11:00:00.000Z'), 'closed_manual');
  assert.equal(receptionAt(null, true, s.cutoffAt), 'open');
});
test('formato es/en usa zona elegida y no la zona del dispositivo', () => {
  const at = '2026-10-28T01:00:00.000Z';
  assert.notEqual(formatDeadline('es', at, 'UTC'), formatDeadline('en', at, 'UTC'));
  assert.match(formatDeadline('en', at, 'UTC'), /28/);
  assert.match(formatDeadline('en', at, 'America/Los_Angeles'), /27/);
});
