import { ForbiddenException, Injectable } from '@nestjs/common';
import type { GradeEntry, GradeItem, GradeSource } from '../../contracts/grade-source.js';
import { CoursesService } from '../courses/courses.service.js';
import { aggregateAttempts, canRevealScore, type GradingPolicy, type ResultsPolicy } from './quiz-scoring.js';

interface QuizGradeRow {
  quiz_id: string;
  grading_policy: GradingPolicy;
  results_policy: ResultsPolicy;
  close_at: Date | null;
  student_id: string;
  student_name: string;
  attempt_id: string | null;
  submitted_at: Date | null;
  total_score_units: number | null;
  graded_at: Date | null;
}

@Injectable()
export class QuizGradesSource implements GradeSource {
  constructor(private readonly courses: CoursesService) {}

  items(token: string, courseId: string): Promise<GradeItem[]> {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, _user, course) => {
      const canGrade = course.permissions.includes('quiz:grade') || course.permissions.includes('quiz:manage');
      const rows = (
        await client.query<{ id: string; title: string; max_score_units: number }>(
          `SELECT q.id, q.title,
             COALESCE((SELECT sum(i.points_units)::int FROM auluniva.course_quiz_items i WHERE i.institution_id=q.institution_id AND i.course_id=q.course_id AND i.quiz_id=q.id), 10000)::int AS max_score_units
           FROM auluniva.course_quizzes q
           LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (q.institution_id, q.course_id, q.unit_id)
           WHERE q.institution_id=$1 AND q.course_id=$2
             AND ($3::boolean OR (q.state='published' AND (q.unit_id IS NULL OR u.state='published')))
           ORDER BY q.created_at, q.id`,
          [institution, courseId, canGrade],
        )
      ).rows;
      return rows.map((row) => ({
        id: row.id,
        source: 'quiz',
        title: row.title,
        maxScoreUnits: Number(row.max_score_units),
      }));
    });
  }

  entries(token: string, courseId: string): Promise<GradeEntry[]> {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, user, course) => {
      const canGrade = course.permissions.includes('quiz:grade') || course.permissions.includes('quiz:manage');
      if (!canGrade) {
        const student = await client.query(
          `SELECT account.id FROM auluniva.student_accounts account
           JOIN auluniva.institution_memberships membership ON (membership.institution_id, membership.user_id) = (account.institution_id, account.user_id)
           JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id, enrollment.account_id) = (account.institution_id, account.id)
           WHERE account.institution_id=$1 AND account.user_id=$2 AND account.active AND enrollment.active
             AND enrollment.course_id=$3 AND membership.role='student' AND membership.activated_at IS NOT NULL`,
          [institution, user, courseId],
        );
        if (!student.rowCount) throw new ForbiddenException();
      }
      const rows = (
        await client.query<QuizGradeRow>(
          `SELECT q.id AS quiz_id, q.grading_policy, q.results_policy, q.close_at, account.id AS student_id, person.name AS student_name,
             att.id AS attempt_id, att.submitted_at, att.total_score_units, att.graded_at
           FROM auluniva.course_quizzes q
           LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (q.institution_id, q.course_id, q.unit_id)
           JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id, enrollment.course_id) = (q.institution_id, q.course_id) AND enrollment.active
           JOIN auluniva.student_accounts account ON (account.institution_id, account.id) = (enrollment.institution_id, enrollment.account_id) AND account.active
           JOIN auluniva.institution_memberships membership ON (membership.institution_id, membership.user_id) = (account.institution_id, account.user_id) AND membership.role='student' AND membership.activated_at IS NOT NULL
           JOIN auluniva.users person ON person.id = account.user_id
           LEFT JOIN auluniva.quiz_attempts att ON (att.institution_id, att.course_id, att.quiz_id, att.account_id) = (q.institution_id, q.course_id, q.id, account.id) AND att.state='submitted'
           WHERE q.institution_id=$1 AND q.course_id=$2
             AND ($3::boolean OR (account.user_id=$4 AND q.state='published' AND (q.unit_id IS NULL OR u.state='published')))
           ORDER BY person.name, account.id, q.created_at, q.id`,
          [institution, courseId, canGrade, user],
        )
      ).rows;

      const grouped = new Map<string, { meta: QuizGradeRow; attempts: QuizGradeRow[] }>();
      for (const row of rows) {
        const key = `${row.quiz_id}:${row.student_id}`;
        const bucket = grouped.get(key) ?? { meta: row, attempts: [] };
        if (row.attempt_id) bucket.attempts.push(row);
        grouped.set(key, bucket);
      }

      const now = new Date();
      const result: GradeEntry[] = [];
      for (const { meta, attempts } of grouped.values()) {
        const reveal = canGrade || canRevealScore(meta.results_policy, 'submitted', meta.close_at, now);
        const scored = attempts
          .filter((a) => a.total_score_units !== null && a.submitted_at !== null)
          .map((a) => ({
            scoreUnits: Number(a.total_score_units),
            submittedAtMs: a.submitted_at!.getTime(),
          }));
        const finalScore = reveal ? aggregateAttempts(meta.grading_policy, scored) : null;
        const latest = attempts.sort(
          (a, b) => (b.submitted_at?.getTime() ?? 0) - (a.submitted_at?.getTime() ?? 0),
        )[0];
        result.push({
          itemId: meta.quiz_id,
          studentId: meta.student_id,
          studentName: meta.student_name,
          submissionId: latest?.attempt_id ?? null,
          submittedAt: latest?.submitted_at?.toISOString() ?? null,
          timingStatus: latest ? 'on_time' : null,
          scoreUnits: finalScore,
          publishedAt: reveal
            ? latest?.graded_at?.toISOString() ?? latest?.submitted_at?.toISOString() ?? null
            : null,
        });
      }
      return result;
    });
  }
}
