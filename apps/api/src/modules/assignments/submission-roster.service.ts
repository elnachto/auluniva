import { Injectable, NotFoundException } from '@nestjs/common';
import { CoursesService } from '../courses/courses.service.js';
import type { RosterQuery, ReviewState } from './submission-roster.input.js';

interface RosterRow {
  account_id: string;
  student_name: string;
  submission_id: string | null;
  submitted_at: Date | null;
  state: ReviewState;
  score_units: number | null;
  grade_version: number | null;
  published_at: Date | null;
  total: number;
}

@Injectable()
export class SubmissionRosterService {
  constructor(private readonly courses: CoursesService) {}

  list(token: string, courseId: string, assignmentId: string, query: RosterQuery) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'submission:review',
      false,
      async (client, institution) => {
        const task = await client.query(
          'SELECT id FROM auluniva.course_assignments WHERE institution_id=$1 AND course_id=$2 AND id=$3',
          [institution, courseId, assignmentId],
        );
        if (!task.rowCount) throw new NotFoundException({ errorCode: 'ASSIGNMENT_UNAVAILABLE' });
        const result = await client.query<RosterRow>(
          `
        WITH accounts AS (
          SELECT account.id AS account_id,account.user_id FROM auluniva.student_accounts account
          JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id,enrollment.account_id)=(account.institution_id,account.id)
          JOIN auluniva.institution_memberships membership ON (membership.institution_id,membership.user_id)=(account.institution_id,account.user_id)
          WHERE account.institution_id=$1 AND enrollment.course_id=$2 AND enrollment.active AND account.active
            AND membership.role='student' AND membership.activated_at IS NOT NULL
          UNION
          SELECT account_id,user_id FROM auluniva.assignment_submissions
          WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND state='submitted'
        ), roster AS (
          SELECT account.account_id,person.name AS student_name,submission.id AS submission_id,submission.submitted_at,
            grade.score_units,grade.version AS grade_version,grade.published_at,
            CASE WHEN grade.version IS NOT NULL THEN 'graded' WHEN submission.id IS NULL THEN 'missing'
              WHEN submission.timing_status='late' THEN 'late' ELSE 'submitted' END AS state
          FROM accounts account JOIN auluniva.users person ON person.id=account.user_id
          LEFT JOIN auluniva.assignment_submissions submission ON submission.institution_id=$1 AND submission.course_id=$2
            AND submission.assignment_id=$3 AND submission.account_id=account.account_id AND submission.state='submitted'
          LEFT JOIN LATERAL (SELECT score_units,version,published_at FROM auluniva.submission_grade_revisions revision
            WHERE revision.institution_id=$1 AND revision.course_id=$2 AND revision.assignment_id=$3 AND revision.submission_id=submission.id
            ORDER BY version DESC LIMIT 1) grade ON true
        ), eligible AS (
          SELECT * FROM roster WHERE strpos(lower(student_name),lower($4::text))>0 AND ($5::text IS NULL OR state=$5)
        )
        SELECT *, (SELECT count(*)::int FROM eligible) AS total FROM eligible
        WHERE ($6::uuid IS NULL OR (lower(student_name),account_id)>(SELECT lower(student_name),account_id FROM eligible WHERE account_id=$6))
        ORDER BY lower(student_name),account_id LIMIT 51`,
          [institution, courseId, assignmentId, query.q, query.state, query.after],
        );
        return {
          students: result.rows.slice(0, 50).map((row) => ({
            accountId: row.account_id,
            studentName: row.student_name,
            submissionId: row.submission_id,
            submittedAt: row.submitted_at?.toISOString() ?? null,
            state: row.state,
            grade:
              row.grade_version === null
                ? null
                : {
                    scoreUnits: row.score_units!,
                    version: row.grade_version,
                    publishedAt: row.published_at!.toISOString(),
                  },
          })),
          total: result.rows[0]?.total ?? 0,
          nextCursor: result.rows.length > 50 ? result.rows[49].account_id : null,
        };
      },
    );
  }
}
