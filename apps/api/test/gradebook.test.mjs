import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSpanishExcelCsv,
  computeWeightedFinalPercent,
} from '../dist/modules/gradebook/gradebook-calc.js';
import { GradebookService } from '../dist/modules/gradebook/gradebook.service.js';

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
