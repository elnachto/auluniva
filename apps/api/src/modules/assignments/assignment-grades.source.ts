import { ForbiddenException, Injectable } from '@nestjs/common';
import type { GradeSource, GradeItem, GradeEntry } from '../../contracts/grade-source.js';
import { CoursesService } from '../courses/courses.service.js';

const visible = "a.state='published' AND (a.unit_id IS NULL OR unit.state='published')";
const units = `LEFT JOIN auluniva.course_units unit
  ON (unit.institution_id,unit.course_id,unit.id)=(a.institution_id,a.course_id,a.unit_id)`;

interface EntryRow {
  item_id: string;
  student_id: string;
  student_name: string;
  submission_id: string | null;
  submitted_at: Date | null;
  timing_status: 'on_time' | 'late' | null;
  score_units: number | null;
  published_at: Date | null;
}

@Injectable()
export class AssignmentGradesSource implements GradeSource {
  constructor(private readonly courses: CoursesService) {}

  items(token: string, courseId: string): Promise<GradeItem[]> {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'course:read',
      false,
      async (client, institution, _user, course) => {
        const review = course.permissions.includes('submission:review');
        const result = await client.query<{ id: string; title: string }>(
          `
        SELECT a.id,a.title FROM auluniva.course_assignments a ${units}
        WHERE a.institution_id=$1 AND a.course_id=$2 AND ($3::boolean OR (${visible}))
        ORDER BY a.created_at,a.id`,
          [institution, courseId, review],
        );
        return result.rows.map((row) => ({
          id: row.id,
          source: 'assignment',
          title: row.title,
          maxScoreUnits: 10000,
        }));
      },
    );
  }

  entries(token: string, courseId: string): Promise<GradeEntry[]> {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'course:read',
      false,
      async (client, institution, user, course) => {
        const review = course.permissions.includes('submission:review');
        if (!review) {
          const student = await client.query(
            `SELECT account.id FROM auluniva.student_accounts account
          JOIN auluniva.institution_memberships membership ON (membership.institution_id,membership.user_id)=(account.institution_id,account.user_id)
          JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id,enrollment.account_id)=(account.institution_id,account.id)
          WHERE account.institution_id=$1 AND account.user_id=$2 AND account.active AND enrollment.active
          AND enrollment.course_id=$3 AND membership.role='student' AND membership.activated_at IS NOT NULL`,
            [institution, user, courseId],
          );
          if (!student.rowCount) throw new ForbiddenException();
        }
        const result = await client.query<EntryRow>(
          `
        SELECT a.id AS item_id,account.id AS student_id,person.name AS student_name,
          submission.id AS submission_id,submission.submitted_at,submission.timing_status,
          grade.score_units,grade.published_at
        FROM auluniva.course_assignments a ${units}
        JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id,enrollment.course_id)=(a.institution_id,a.course_id) AND enrollment.active
        JOIN auluniva.student_accounts account ON (account.institution_id,account.id)=(enrollment.institution_id,enrollment.account_id) AND account.active
        JOIN auluniva.institution_memberships membership ON (membership.institution_id,membership.user_id)=(account.institution_id,account.user_id) AND membership.role='student' AND membership.activated_at IS NOT NULL
        JOIN auluniva.users person ON person.id=account.user_id
        LEFT JOIN auluniva.assignment_submissions submission ON (submission.institution_id,submission.course_id,submission.assignment_id,submission.account_id)=(a.institution_id,a.course_id,a.id,account.id) AND submission.state='submitted'
        LEFT JOIN LATERAL (SELECT revision.score_units,revision.published_at FROM auluniva.submission_grade_revisions revision
          WHERE (revision.institution_id,revision.course_id,revision.assignment_id,revision.submission_id)=(submission.institution_id,submission.course_id,submission.assignment_id,submission.id)
          ORDER BY revision.version DESC LIMIT 1) grade ON true
        WHERE a.institution_id=$1 AND a.course_id=$2 AND ($3::boolean OR (account.user_id=$4 AND ${visible}))
        ORDER BY person.name,account.id,a.created_at,a.id`,
          [institution, courseId, review, user],
        );
        return result.rows.map((row) => ({
          itemId: row.item_id,
          studentId: row.student_id,
          studentName: row.student_name,
          submissionId: row.submission_id,
          submittedAt: row.submitted_at?.toISOString() ?? null,
          timingStatus: row.timing_status,
          scoreUnits: row.score_units,
          publishedAt: row.published_at?.toISOString() ?? null,
        }));
      },
    );
  }
}
