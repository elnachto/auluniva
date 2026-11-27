import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aggregateAttempts,
  buildScoreHistogram,
  canRevealAnswerKey,
  canRevealScore,
  computeAttemptDeadline,
  isAttemptLate,
  normalizeShortAnswer,
  scoreQuestion,
} from '../dist/modules/quizzes/quiz-scoring.js';
import { QuizzesService } from '../dist/modules/quizzes/quizzes.service.js';

test('scores all 6 question types accurately including partial credit, normalization, tolerance, and essay', () => {
  assert.deepEqual(
    scoreQuestion('single_choice', 1000, { optionIds: ['a'] }, { optionId: 'a' }),
    { awardedUnits: 1000, isCorrect: true, needsManualGrading: false },
  );
  assert.deepEqual(
    scoreQuestion('single_choice', 1000, { optionIds: ['a'] }, { optionId: 'b' }),
    { awardedUnits: 0, isCorrect: false, needsManualGrading: false },
  );

  assert.deepEqual(
    scoreQuestion('multiple_choice', 1000, { optionIds: ['a', 'b'] }, { optionIds: ['a'] }),
    { awardedUnits: 500, isCorrect: false, needsManualGrading: false },
  );
  assert.deepEqual(
    scoreQuestion('multiple_choice', 1000, { optionIds: ['a', 'b'] }, { optionIds: ['a', 'b'] }),
    { awardedUnits: 1000, isCorrect: true, needsManualGrading: false },
  );
  assert.deepEqual(
    scoreQuestion('multiple_choice', 1000, { optionIds: ['a', 'b'] }, { optionIds: ['a', 'c'] }),
    { awardedUnits: 0, isCorrect: false, needsManualGrading: false },
  );

  assert.deepEqual(
    scoreQuestion('true_false', 500, { booleanValue: true }, { booleanValue: true }),
    { awardedUnits: 500, isCorrect: true, needsManualGrading: false },
  );

  assert.equal(normalizeShortAnswer('  Árbol   Binario  '), 'arbol binario');
  assert.deepEqual(
    scoreQuestion('short_answer', 1000, { acceptedTexts: ['Árbol binario'] }, { text: '  arbol   BINARIO ' }),
    { awardedUnits: 1000, isCorrect: true, needsManualGrading: false },
  );

  assert.deepEqual(
    scoreQuestion('numeric', 1000, { numericValue: 3.14, tolerance: 0.02 }, { numericValue: 3.15 }),
    { awardedUnits: 1000, isCorrect: true, needsManualGrading: false },
  );
  assert.deepEqual(
    scoreQuestion('numeric', 1000, { numericValue: 3.14, tolerance: 0.02 }, { numericValue: 3.2 }),
    { awardedUnits: 0, isCorrect: false, needsManualGrading: false },
  );

  assert.deepEqual(
    scoreQuestion('essay', 2000, {}, { text: 'Explicación del estudiante' }),
    { awardedUnits: null, isCorrect: null, needsManualGrading: true },
  );
});

test('aggregates multiple attempts according to best, latest, and average policies', () => {
  const attempts = [
    { scoreUnits: 6000, submittedAtMs: 1000 },
    { scoreUnits: 9000, submittedAtMs: 2000 },
    { scoreUnits: 7500, submittedAtMs: 3000 },
  ];
  assert.equal(aggregateAttempts('best', attempts), 9000);
  assert.equal(aggregateAttempts('latest', attempts), 7500);
  assert.equal(aggregateAttempts('average', attempts), 7500);
  assert.equal(aggregateAttempts('best', []), null);
});

test('enforces server-side attempt deadlines and rejects late submissions', () => {
  const start = new Date('2026-11-30T10:00:00.000Z');
  const closeSoon = new Date('2026-11-30T10:10:00.000Z');
  const closeLater = new Date('2026-11-30T12:00:00.000Z');

  assert.equal(
    computeAttemptDeadline(start, 20, closeSoon)?.toISOString(),
    '2026-11-30T10:10:00.000Z',
  );
  assert.equal(
    computeAttemptDeadline(start, 20, closeLater)?.toISOString(),
    '2026-11-30T10:20:00.000Z',
  );
  assert.equal(isAttemptLate(new Date('2026-11-30T10:10:01.000Z'), closeSoon), true);
  assert.equal(isAttemptLate(new Date('2026-11-30T10:10:00.000Z'), closeSoon), false);
});

test('never reveals answer keys before results policy allows', () => {
  const closeAt = new Date('2026-12-01T18:00:00.000Z');
  const beforeClose = new Date('2026-12-01T17:00:00.000Z');
  const afterClose = new Date('2026-12-01T18:05:00.000Z');

  assert.equal(canRevealAnswerKey('immediate', 'in_progress', closeAt, beforeClose), false);
  assert.equal(canRevealScore('immediate', 'in_progress', closeAt, beforeClose), false);

  assert.equal(canRevealAnswerKey('score_only', 'submitted', closeAt, afterClose), false);
  assert.equal(canRevealScore('score_only', 'submitted', closeAt, beforeClose), true);

  assert.equal(canRevealAnswerKey('never', 'submitted', closeAt, afterClose), false);
  assert.equal(canRevealScore('never', 'submitted', closeAt, afterClose), false);

  assert.equal(canRevealAnswerKey('after_close', 'submitted', closeAt, beforeClose), false);
  assert.equal(canRevealAnswerKey('after_close', 'submitted', closeAt, afterClose), true);
});

test('builds histogram buckets cleanly', () => {
  const hist = buildScoreHistogram([10, 45, 72, 85, 98]);
  assert.deepEqual(hist, [
    { label: '0-19%', count: 1 },
    { label: '20-39%', count: 0 },
    { label: '40-59%', count: 1 },
    { label: '60-79%', count: 1 },
    { label: '80-100%', count: 2 },
  ]);
});

test('permissions block students and teachers without quiz:manage or quiz:grade', async () => {
  const forbidden = new Error('FORBIDDEN');
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, requiredPerm, _write, fn) => {
      if (requiredPerm === 'quiz:manage' || requiredPerm === 'quiz:grade') {
        throw forbidden;
      }
      return fn({}, 'inst-1', 'user-1', { permissions: ['course:read'] });
    },
  };
  const service = new QuizzesService(mockCourses);
  const quizId = 'a1234567-1234-1234-1234-123456789abc';
  const courseId = 'b1234567-1234-1234-1234-123456789abc';

  await assert.rejects(() => service.listBank('tok', courseId), forbidden);
  await assert.rejects(
    () => service.createQuiz('tok', courseId, { title: 'Quiz 1' }),
    forbidden,
  );
  await assert.rejects(() => service.essayQueue('tok', courseId, quizId), forbidden);
  await assert.rejects(() => service.statistics('tok', courseId, quizId), /Sin permiso/);
});
