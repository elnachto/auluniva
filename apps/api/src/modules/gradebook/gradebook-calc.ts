import type { GradeItem } from '../../contracts/grade-source.js';

export interface GradeCategory {
  id: string;
  name: string;
  source: 'assignment' | 'quiz' | 'all';
  weightPercent: number;
  position: number;
}

export interface StudentGradeCell {
  itemId: string;
  source: 'assignment' | 'quiz';
  scoreUnits: number | null;
  maxScoreUnits: number;
  percent: number | null;
  submittedAt: string | null;
  timingStatus: 'on_time' | 'late' | null;
}

export interface StudentGradeRow {
  studentId: string;
  studentName: string;
  cells: Record<string, StudentGradeCell>;
  finalPercent: number | null;
}

export function computeWeightedFinalPercent(
  items: readonly GradeItem[],
  cells: Record<string, StudentGradeCell>,
  categories: readonly GradeCategory[],
): number | null {
  if (items.length === 0) return null;

  const activeCategories = categories.filter((c) => c.weightPercent > 0);
  if (activeCategories.length === 0) {
    const graded = items
      .map((item) => cells[item.id]?.percent)
      .filter((p): p is number => typeof p === 'number');
    if (graded.length === 0) return null;
    const avg = graded.reduce((a, b) => a + b, 0) / graded.length;
    return Math.round(avg * 10) / 10;
  }

  let weightedSum = 0;
  let usedWeight = 0;

  for (const cat of activeCategories) {
    const matching = items.filter((item) => cat.source === 'all' || item.source === cat.source);
    const graded = matching
      .map((item) => cells[item.id]?.percent)
      .filter((p): p is number => typeof p === 'number');
    if (graded.length === 0) continue;
    const catAvg = graded.reduce((a, b) => a + b, 0) / graded.length;
    weightedSum += catAvg * cat.weightPercent;
    usedWeight += cat.weightPercent;
  }

  if (usedWeight === 0) return null;
  return Math.round((weightedSum / usedWeight) * 10) / 10;
}

function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(';') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function formatEsNumber(value: number | null): string {
  if (value === null) return '';
  return value.toFixed(1).replace('.', ',');
}

export function buildSpanishExcelCsv(
  items: readonly GradeItem[],
  rows: readonly StudentGradeRow[],
): string {
  const header = ['Estudiante', ...items.map((item) => item.title), 'Nota final (%)'];
  const lines = [header.map(escapeCsvCell).join(';')];
  for (const row of rows) {
    const cols = [
      row.studentName,
      ...items.map((item) => formatEsNumber(row.cells[item.id]?.percent ?? null)),
      formatEsNumber(row.finalPercent),
    ];
    lines.push(cols.map(escapeCsvCell).join(';'));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
