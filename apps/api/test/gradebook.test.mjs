import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSpanishExcelCsv,
  computeWeightedFinalPercent,
} from '../dist/modules/gradebook/gradebook-calc.js';
import { GradebookService } from '../dist/modules/gradebook/gradebook.service.js';
import { QuizGradesSource } from '../dist/modules/quizzes/quiz-grades.source.js';

test('computes weighted final grade across assignment and quiz categories', () => {
  const items = [
    { id: 'a1', source: 'assignment', title: 'Práctica 1', maxScoreUnits: 10000 },
    { id: 'q1', source: 'quiz', title: 'Control 1', maxScoreUnits: 10000 },
  ];
  const cells = {
    a1: { itemId: 'a1', source: 'assignment', scoreUnits: 9000, maxScoreUnits: 10000, percent: 90, submittedAt: null, timingStatus: null },
    q1: { itemId: 'q1', source: 'quiz', scoreUnits: 7000, maxScoreUnits: 10000, percent: 70, submittedAt: null, timingStatus: null },
  };
  const categories = [
    { id: 'c1', name: 'Tareas', source: 'assignment', weightPercent: 60, position: 1 },
    { id: 'c2', name: 'Cuestionarios', source: 'quiz', weightPercent: 40, position: 2 },
  ];
  assert.equal(computeWeightedFinalPercent(items, cells, categories), 82);
  assert.equal(computeWeightedFinalPercent(items, cells, []), 80);
});

test('generates Spanish Excel CSV with UTF-8 BOM, semicolon delimiter, comma decimals, and formula protection', () => {
  const items = [{ id: 'a1', source: 'assignment', title: 'Práctica 1', maxScoreUnits: 10000 }];
  const rows = [
    {
      studentId: 's1',
      studentName: '=SUM(A1:A2)',
      cells: {
        a1: { itemId: 'a1', source: 'assignment', scoreUnits: 8550, maxScoreUnits: 10000, percent: 85.5, submittedAt: null, timingStatus: null },
      },
      finalPercent: 85.5,
    },
  ];
  const csv = buildSpanishExcelCsv(items, rows);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.ok(csv.includes('Estudiante;Práctica 1;Nota final (%)'));
  assert.ok(csv.includes("'=SUM(A1:A2);85,5;85,5"));
});

test('denies students access to full course gradebook and CSV export', async () => {
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn({}, 'inst-1', 'user-1', { permissions: ['course:read'] }),
  };
  const service = new GradebookService(mockCourses, {}, {});
  await assert.rejects(() => service.getCourseGradebook('tok', 'c1'), /Sin permiso/);
  await assert.rejects(() => service.exportCsv('tok', 'c1'), /Sin permiso/);
});

test('QuizGradesSource hides scores from students when results_policy forbids reveal, while teachers always see them', async () => {
  const futureClose = new Date(Date.now() + 86_400_000);
  const pastClose = new Date(Date.now() - 86_400_000);
  const submittedAt = new Date(Date.now() - 60_000);
  const sampleRows = [
    {
      quiz_id: 'q-never',
      grading_policy: 'best',
      results_policy: 'never',
      close_at: null,
      student_id: 's1',
      student_name: 'Ana Quispe',
      attempt_id: 'att-1',
      submitted_at: submittedAt,
      total_score_units: 8500,
      graded_at: submittedAt,
    },
    {
      quiz_id: 'q-after-open',
      grading_policy: 'best',
      results_policy: 'after_close',
      close_at: futureClose,
      student_id: 's1',
      student_name: 'Ana Quispe',
      attempt_id: 'att-2',
      submitted_at: submittedAt,
      total_score_units: 9000,
      graded_at: submittedAt,
    },
    {
      quiz_id: 'q-after-closed',
      grading_policy: 'best',
      results_policy: 'after_close',
      close_at: pastClose,
      student_id: 's1',
      student_name: 'Ana Quispe',
      attempt_id: 'att-3',
      submitted_at: submittedAt,
      total_score_units: 7500,
      graded_at: submittedAt,
    },
    {
      quiz_id: 'q-immediate',
      grading_policy: 'best',
      results_policy: 'immediate',
      close_at: futureClose,
      student_id: 's1',
      student_name: 'Ana Quispe',
      attempt_id: 'att-4',
      submitted_at: submittedAt,
      total_score_units: 9200,
      graded_at: submittedAt,
    },
  ];

  const mockClient = {
    query: async (sql) => {
      if (sql.includes('FROM auluniva.student_accounts account')) {
        return { rowCount: 1, rows: [{ id: 's1' }] };
      }
      return { rowCount: sampleRows.length, rows: sampleRows };
    },
  };

  const studentSource = new QuizGradesSource({
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'user-student', { permissions: ['course:read'] }),
  });
  const studentEntries = await studentSource.entries('tok', 'c1');
  const byId = new Map(studentEntries.map((e) => [e.itemId, e]));
  assert.equal(byId.get('q-never').scoreUnits, null);
  assert.equal(byId.get('q-never').publishedAt, null);
  assert.equal(byId.get('q-never').submissionId, 'att-1');
  assert.equal(byId.get('q-after-open').scoreUnits, null);
  assert.equal(byId.get('q-after-open').publishedAt, null);
  assert.equal(byId.get('q-after-closed').scoreUnits, 7500);
  assert.equal(byId.get('q-immediate').scoreUnits, 9200);

  const teacherSource = new QuizGradesSource({
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'user-teacher', { permissions: ['course:read', 'quiz:grade'] }),
  });
  const teacherEntries = await teacherSource.entries('tok', 'c1');
  const tById = new Map(teacherEntries.map((e) => [e.itemId, e]));
  assert.equal(tById.get('q-never').scoreUnits, 8500);
  assert.equal(tById.get('q-after-open').scoreUnits, 9000);
  assert.equal(tById.get('q-after-closed').scoreUnits, 7500);
  assert.equal(tById.get('q-immediate').scoreUnits, 9200);
});
