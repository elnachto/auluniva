import assert from 'node:assert/strict';
import test from 'node:test';
import { localCandidates } from '@auluniva/scheduling';
import {
  changeDeadlineDate,
  changeDeadlineTime,
  createScheduleDraft,
  resolveScheduleDraft,
} from '../src/lib/assignment-schedule-draft.ts';
import { formatCourseTimestamp } from '../src/lib/course-timestamp.ts';

test('una fecha sin hora conserva la política anterior y nunca inventa medianoche', () => {
  const draft = changeDeadlineDate(createScheduleDraft(null, 'America/La_Paz'), '2026-11-30');
  assert.equal(draft.enabled, false);
  assert.equal(draft.due, '');
  assert.deepEqual(resolveScheduleDraft(draft), { schedule: null, error: null });
  assert.equal(resolveScheduleDraft({ ...draft, enabled: true }).error, 'schedule.gap');
});
test('fecha y hora únicas se convierten en el instante de la zona elegida', () => {
  const draft = {
    ...changeDeadlineTime(createScheduleDraft(null, 'America/La_Paz'), '2026-11-30', '23:59'),
    enabled: true,
  };
  assert.deepEqual(resolveScheduleDraft(draft), {
    error: null,
    schedule: {
      timeZone: 'America/La_Paz',
      dueAt: '2026-12-01T03:59:00.000Z',
      cutoffAt: '2026-12-01T03:59:00.000Z',
    },
  });
  const moved = changeDeadlineDate(draft, '2026-12-02');
  assert.equal(moved.due, '2026-12-02T23:59');
  assert.equal(draft.due, '2026-11-30T23:59');
  assert.equal(resolveScheduleDraft({ ...draft, enabled: false }).schedule, null);
});
test('se puede elegir hora antes de fecha sin perderla', () => {
  const timeFirst = changeDeadlineTime(createScheduleDraft(null), '', '17:35');
  assert.equal(timeFirst.due, 'T17:35');
  assert.equal(changeDeadlineDate(timeFirst, '2026-12-01').due, '2026-12-01T17:35');
});
test('cambios de fecha u hora invalidan la ocurrencia anterior y DST requiere elección', () => {
  const base = { ...createScheduleDraft(null, 'America/New_York'), enabled: true };
  const gap = changeDeadlineTime(base, '2026-03-08', '02:30');
  assert.equal(resolveScheduleDraft(gap).error, 'schedule.gap');
  const repeated = changeDeadlineTime(base, '2026-11-01', '01:30');
  assert.equal(resolveScheduleDraft(repeated).error, 'schedule.ambiguous');
  const choices = localCandidates(repeated.due, repeated.zone);
  assert.equal(choices.length, 2);
  assert.equal(
    resolveScheduleDraft({ ...repeated, dueChoice: choices[1] }).schedule.dueAt,
    choices[1],
  );
  assert.equal(
    changeDeadlineDate({ ...repeated, dueChoice: choices[0] }, '2026-11-02').dueChoice,
    '',
  );
});
test('un horario existente conserva sus segundos internamente y se muestra sin segundos ni GMT', () => {
  const schedule = {
    timeZone: 'America/La_Paz',
    dueAt: '2026-12-01T03:59:37.000Z',
    cutoffAt: '2026-12-01T04:20:37.000Z',
  };
  assert.deepEqual(resolveScheduleDraft(createScheduleDraft(schedule)).schedule, schedule);
  for (const locale of ['es', 'en']) {
    const formatted = formatCourseTimestamp(locale, schedule.dueAt, schedule.timeZone);
    assert.doesNotMatch(formatted, /GMT|\d{1,2}:\d{2}:\d{2}/);
    assert.match(formatted, locale === 'es' ? /23:59/ : /11:59/);
  }
});
