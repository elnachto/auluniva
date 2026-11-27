import assert from 'node:assert/strict';
import test from 'node:test';
import { rosterQuery } from '../dist/modules/assignments/submission-roster.input.js';

test('acepta búsqueda y estados conocidos, con cursor sintácticamente válido', () => {
  assert.deepEqual(rosterQuery({}), { q: '', state: null, after: null });
  for (const state of ['submitted', 'late', 'missing', 'graded'])
    assert.equal(rosterQuery({ state }).state, state);
  const after = '12345678-1234-4234-8234-123456789abc';
  assert.deepEqual(rosterQuery({ q: '  Quispe  ', state: 'late', after }), {
    q: 'Quispe',
    state: 'late',
    after,
  });
});

test('rechaza consultas y campos que intenten elegir identidad o ampliar el alcance', () => {
  for (const input of [
    { studentId: 'another' },
    { institutionId: 'another' },
    { accountId: 'another' },
    { state: ['graded'] },
    { state: 'draft' },
    { state: 'all' },
    { q: ['Alice'] },
    { q: 'a'.repeat(101) },
    { q: 'bad\u0000' },
    { after: 'not-a-uuid' },
    { after: ['12345678-1234-4234-8234-123456789abc'] },
  ]) {
    assert.throws(
      () => rosterQuery(input),
      (error) => error.getStatus() === 400,
    );
  }
});
