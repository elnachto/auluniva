import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { GRADE_SOURCE, type GradeEntry, type GradeItem, type GradeSource } from '../../contracts/grade-source.js';
import { CoursesService } from '../courses/courses.service.js';
import { QuizGradesSource } from '../quizzes/quiz-grades.source.js';
import {
  buildSpanishExcelCsv,
  computeWeightedFinalPercent,
  type GradeCategory,
  type StudentGradeCell,
  type StudentGradeRow,
} from './gradebook-calc.js';

@Injectable()
export class GradebookService {
  constructor(
    private readonly courses: CoursesService,
    @Inject(GRADE_SOURCE) private readonly assignmentGrades: GradeSource,
    private readonly quizGrades: QuizGradesSource,
  ) {}

  private async loadCategories(token: string, courseId: string): Promise<GradeCategory[]> {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution) => {
      const rows = (
        await client.query<{
          id: string;
          name: string;
          source: 'assignment' | 'quiz' | 'all';
          weight_percent: number;
          position: number;
        }>(
          `SELECT id, name, source, weight_percent, position
           FROM auluniva.course_grade_categories
           WHERE institution_id=$1 AND course_id=$2
           ORDER BY position ASC`,
          [institution, courseId],
        )
      ).rows;
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        source: r.source,
        weightPercent: r.weight_percent,
        position: r.position,
      }));
    });
  }

  private assembleRows(
    items: readonly GradeItem[],
    entries: readonly GradeEntry[],
    categories: readonly GradeCategory[],
  ): StudentGradeRow[] {
    const itemMap = new Map(items.map((item) => [item.id, item]));
    const studentMap = new Map<string, { studentId: string; studentName: string; cells: Record<string, StudentGradeCell> }>();

    for (const entry of entries) {
      const item = itemMap.get(entry.itemId);
      if (!item) continue;
      const bucket = studentMap.get(entry.studentId) ?? {
        studentId: entry.studentId,
        studentName: entry.studentName,
        cells: {},
      };
      const percent =
        entry.scoreUnits !== null && item.maxScoreUnits > 0
          ? Math.round((entry.scoreUnits / item.maxScoreUnits) * 1000) / 10
          : null;
      bucket.cells[entry.itemId] = {
        itemId: entry.itemId,
        source: item.source,
        scoreUnits: entry.scoreUnits,
        maxScoreUnits: item.maxScoreUnits,
        percent,
        submittedAt: entry.submittedAt,
        timingStatus: entry.timingStatus,
      };
      studentMap.set(entry.studentId, bucket);
    }

    return [...studentMap.values()]
      .sort((a, b) => a.studentName.localeCompare(b.studentName))
      .map((s) => ({
        studentId: s.studentId,
        studentName: s.studentName,
        cells: s.cells,
        finalPercent: computeWeightedFinalPercent(items, s.cells, categories),
      }));
  }

  async getCourseGradebook(token: string, courseId: string) {
    await this.courses.withCourseAccess(token, courseId, 'course:read', false, async (_c, _i, _u, course) => {
      const allowed =
        course.permissions.includes('submission:review') ||
        course.permissions.includes('submission:grade') ||
        course.permissions.includes('quiz:grade') ||
        course.permissions.includes('quiz:manage');
      if (!allowed) {
        throw new ForbiddenException({ errorCode: 'FORBIDDEN', message: 'Sin permiso para ver el libro de calificaciones.' });
      }
    });

    const [aItems, qItems, aEntries, qEntries, categories] = await Promise.all([
      this.assignmentGrades.items(token, courseId),
      this.quizGrades.items(token, courseId),
      this.assignmentGrades.entries(token, courseId),
      this.quizGrades.entries(token, courseId),
      this.loadCategories(token, courseId),
    ]);

    const items = [...aItems, ...qItems];
    const entries = [...aEntries, ...qEntries];
    const rows = this.assembleRows(items, entries, categories);

    return { items, categories, rows };
  }

  async exportCsv(token: string, courseId: string): Promise<string> {
    const book = await this.getCourseGradebook(token, courseId);
    return buildSpanishExcelCsv(book.items, book.rows);
  }

  saveCategories(token: string, courseId: string, raw: unknown) {
    if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Record<string, unknown>).categories)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Categorías inválidas.' });
    }
    const list = ((raw as Record<string, unknown>).categories as unknown[]).map((entry) => {
      if (!entry || typeof entry !== 'object') {
        throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Categoría inválida.' });
      }
      const obj = entry as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim() : '';
      const source = obj.source === 'assignment' || obj.source === 'quiz' || obj.source === 'all' ? obj.source : null;
      const weightPercent = Number(obj.weightPercent);
      if (!name || name.length > 120 || !source || !Number.isInteger(weightPercent) || weightPercent < 0 || weightPercent > 100) {
        throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Revisa nombre, origen y ponderación (0–100).' });
      }
      return { name, source, weightPercent };
    });

    const total = list.reduce((sum, c) => sum + c.weightPercent, 0);
    if (list.length > 0 && total !== 100) {
      throw new BadRequestException({ errorCode: 'INVALID_WEIGHTS', message: 'Las ponderaciones deben sumar exactamente 100%.' });
    }

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, _user, course) => {
      const allowed =
        course.permissions.includes('submission:grade') ||
        course.permissions.includes('quiz:manage') ||
        course.permissions.includes('assignment:manage');
      if (!allowed) {
        throw new ForbiddenException({ errorCode: 'FORBIDDEN', message: 'Sin permiso para editar categorías.' });
      }
      await client.query(
        'DELETE FROM auluniva.course_grade_categories WHERE institution_id=$1 AND course_id=$2',
        [institution, courseId],
      );
      for (let i = 0; i < list.length; i += 1) {
        await client.query(
          `INSERT INTO auluniva.course_grade_categories (institution_id, course_id, name, source, weight_percent, position)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [institution, courseId, list[i].name, list[i].source, list[i].weightPercent, i + 1],
        );
      }
      return { saved: true, count: list.length };
    });
  }

  async getStudentOwnGrades(token: string, courseId: string) {
    const [aItems, qItems, aEntries, qEntries, categories] = await Promise.all([
      this.assignmentGrades.items(token, courseId),
      this.quizGrades.items(token, courseId),
      this.assignmentGrades.entries(token, courseId),
      this.quizGrades.entries(token, courseId),
      this.loadCategories(token, courseId),
    ]);
    const items = [...aItems, ...qItems];
    const entries = [...aEntries, ...qEntries];
    const rows = this.assembleRows(items, entries, categories);
    const mine = rows[0] ?? null;

    return {
      categories,
      finalPercent: mine?.finalPercent ?? null,
      items: items.map((item) => ({
        ...item,
        cell: mine?.cells[item.id] ?? {
          itemId: item.id,
          source: item.source,
          scoreUnits: null,
          maxScoreUnits: item.maxScoreUnits,
          percent: null,
          submittedAt: null,
          timingStatus: null,
        },
      })),
    };
  }
}
