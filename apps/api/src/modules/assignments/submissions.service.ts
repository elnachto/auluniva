import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import type { ReceptionState } from '@auluniva/scheduling';
import { scheduleProjection, receptionSQL, type ScheduleRow } from './assignment-schedule.js';
import { CoursesService } from '../courses/courses.service.js';
import { readRichText } from '../../contracts/rich-text.js';
import type { GradeInput, SubmissionVersion } from './submission.input.js';
interface Assignment extends ScheduleRow {
  reception: ReceptionState;
  server_now: Date;
  version: number;
  title: string;
  instructions: string;
  content_format: 'plain' | 'html';
  due_date: string | null;
  accepting_responses: boolean;
}
interface GradeRow {
  submission_id: string;
  score_units: number;
  version: number;
  published_at: Date;
}
const projectGrade = (row: GradeRow) => ({
  scoreUnits: row.score_units,
  version: row.version,
  publishedAt: row.published_at.toISOString(),
});
interface FeedbackRow {
  id: string;
  body: string;
  author_name: string;
  created_at: Date;
}
const projectFeedback = (f: FeedbackRow) => ({
  id: f.id,
  body: f.body,
  authorName: f.author_name,
  createdAt: f.created_at.toISOString(),
});
interface ResponseRow {
  id: string;
  body: string;
  state: 'draft' | 'submitted';
  assignment_version: number;
  snapshot_title: string;
  snapshot_instructions: string;
  snapshot_content_format: 'plain' | 'html';
  snapshot_due_date: string | null;
  snapshot_time_zone: string | null;
  snapshot_due_at: Date | null;
  snapshot_cutoff_at: Date | null;
  timing_status: 'on_time' | 'late' | null;
  version: number;
  submitted_at: Date | null;
  updated_at: Date;
  student_name?: string;
}
const columns =
  's.id,s.body,s.state,s.assignment_version,s.snapshot_title,s.snapshot_instructions,s.snapshot_content_format,s.snapshot_due_date::text,s.version,s.submitted_at,s.updated_at,s.snapshot_time_zone,s.snapshot_due_at,s.snapshot_cutoff_at,s.timing_status';
const project = (s: ResponseRow) => ({
  id: s.id,
  body: s.body,
  state: s.state,
  version: s.version,
  submittedAt: s.submitted_at?.toISOString() ?? null,
  updatedAt: s.updated_at.toISOString(),
  timingStatus: s.timing_status,
  assignment: {
    version: s.assignment_version,
    title: s.snapshot_title,
    instructions: readRichText(s.snapshot_instructions, s.snapshot_content_format),
    format: s.snapshot_content_format,
    dueDate: s.snapshot_due_date,
    schedule: scheduleProjection({
      time_zone: s.snapshot_time_zone,
      due_at: s.snapshot_due_at,
      cutoff_at: s.snapshot_cutoff_at,
    }),
  },
});
const conflict = (code = 'SUBMISSION_CONFLICT') =>
  new ConflictException({
    errorCode: code,
    message: 'La respuesta o las instrucciones cambiaron. Consulta antes de continuar.',
  });
@Injectable()
export class SubmissionsService {
  constructor(private readonly courses: CoursesService) {}
  private async assignment(
    c: PoolClient,
    i: string,
    courseId: string,
    id: string,
    published: boolean,
  ) {
    const a = (
      await c.query<Assignment>(
        `SELECT a.version,a.title,a.instructions,a.content_format,a.due_date::text,a.accepting_responses,a.time_zone,a.due_at,a.cutoff_at,${receptionSQL('a')} AS reception,statement_timestamp() AS server_now FROM auluniva.course_assignments a
   LEFT JOIN auluniva.course_units u ON (u.institution_id,u.course_id,u.id)=(a.institution_id,a.course_id,a.unit_id)
   WHERE a.institution_id=$1 AND a.course_id=$2 AND a.id=$3 AND (NOT $4::boolean OR (a.state='published' AND (a.unit_id IS NULL OR u.state='published')))`,
        [i, courseId, id, published],
      )
    ).rows[0];
    if (!a)
      throw new NotFoundException({
        errorCode: 'ASSIGNMENT_UNAVAILABLE',
        message: 'La tarea no está disponible.',
      });
    return a;
  }
  private async student(c: PoolClient, i: string, courseId: string, user: string) {
    const a = (
      await c.query<{ id: string }>(
        `SELECT a.id FROM auluniva.student_accounts a
   JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id)
   JOIN auluniva.course_enrollments e ON (e.institution_id,e.account_id)=(a.institution_id,a.id)
   WHERE a.institution_id=$1 AND a.user_id=$2 AND a.active AND m.role='student' AND m.activated_at IS NOT NULL AND e.course_id=$3 AND e.active`,
        [i, user, courseId],
      )
    ).rows[0];
    if (!a) throw new ForbiddenException();
    return a.id;
  }
  private async response(
    c: PoolClient,
    i: string,
    courseId: string,
    id: string,
    account: string,
    lock = false,
  ) {
    return (
      await c.query<ResponseRow>(
        `SELECT ${columns} FROM auluniva.assignment_submissions s WHERE s.institution_id=$1 AND s.course_id=$2 AND s.assignment_id=$3 AND s.account_id=$4 ${lock ? 'FOR UPDATE' : ''}`,
        [i, courseId, id, account],
      )
    ).rows[0];
  }
  mine(token: string, courseId: string, id: string) {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (c, i, u) => {
      const account = await this.student(c, i, courseId, u),
        a = await this.assignment(c, i, courseId, id, true),
        s = await this.response(c, i, courseId, id, account);
      return {
        policy:
          a.reception === 'open' || a.reception === 'late'
            ? ('open' as const)
            : ('closed' as const),
        reception: a.reception,
        serverNow: a.server_now.toISOString(),
        assignment: {
          version: a.version,
          title: a.title,
          instructions: readRichText(a.instructions, a.content_format),
          format: a.content_format,
          dueDate: a.due_date,
          schedule: scheduleProjection(a),
        },
        submission: s
          ? {
              ...project(s),
              feedback:
                s.state === 'submitted' ? await this.feedback(c, i, courseId, id, s.id) : null,
              grade: s.state === 'submitted' ? await this.grade(c, i, courseId, id, s.id) : null,
            }
          : null,
      };
    });
  }
  save(token: string, courseId: string, id: string, input: SubmissionVersion & { body: string }) {
    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (c, i, u) => {
      const account = await this.student(c, i, courseId, u),
        a = await this.assignment(c, i, courseId, id, true),
        before = await this.response(c, i, courseId, id, account, true);
      if (before?.state === 'submitted') throw conflict('SUBMISSION_LOCKED');
      if (a.reception === 'closed_manual' || a.reception === 'closed_time')
        throw conflict(
          a.reception === 'closed_time' ? 'SUBMISSION_DEADLINE_PASSED' : 'SUBMISSIONS_CLOSED',
        );
      if (a.version !== input.assignmentVersion || (before?.version ?? 0) !== input.version)
        throw conflict();
      const savedRow = before
        ? (
            await c.query<{ id: string }>(
              `WITH moment AS MATERIALIZED(SELECT clock_timestamp() AS at)
    UPDATE auluniva.assignment_submissions s SET body=$5,assignment_version=a.version,snapshot_title=a.title,snapshot_instructions=a.instructions,snapshot_content_format=a.content_format,snapshot_due_date=a.due_date,snapshot_time_zone=a.time_zone,snapshot_due_at=a.due_at,snapshot_cutoff_at=a.cutoff_at,version=s.version+1,updated_at=moment.at
    FROM auluniva.course_assignments a CROSS JOIN moment WHERE s.institution_id=$1 AND s.course_id=$2 AND s.assignment_id=$3 AND s.account_id=$4 AND s.state='draft'
    AND (a.institution_id,a.course_id,a.id)=(s.institution_id,s.course_id,s.assignment_id) AND a.accepting_responses AND (a.cutoff_at IS NULL OR moment.at<a.cutoff_at) RETURNING s.id`,
              [i, courseId, id, account, input.body],
            )
          ).rows[0]
        : (
            await c.query<{ id: string }>(
              `WITH moment AS MATERIALIZED(SELECT clock_timestamp() AS at)
    INSERT INTO auluniva.assignment_submissions(institution_id,course_id,assignment_id,account_id,user_id,body,state,assignment_version,snapshot_title,snapshot_instructions,snapshot_content_format,snapshot_due_date,snapshot_time_zone,snapshot_due_at,snapshot_cutoff_at,created_at,updated_at)
    SELECT a.institution_id,a.course_id,a.id,$4,$5,$6,'draft',a.version,a.title,a.instructions,a.content_format,a.due_date,a.time_zone,a.due_at,a.cutoff_at,moment.at,moment.at FROM auluniva.course_assignments a CROSS JOIN moment
    WHERE a.institution_id=$1 AND a.course_id=$2 AND a.id=$3 AND a.accepting_responses AND (a.cutoff_at IS NULL OR moment.at<a.cutoff_at) RETURNING id`,
              [i, courseId, id, account, u, input.body],
            )
          ).rows[0];
      if (!savedRow) throw conflict('SUBMISSION_DEADLINE_PASSED');
      const idSaved = savedRow.id;
      const saved = (await this.response(c, i, courseId, id, account))!;
      await this.event(c, i, courseId, id, idSaved, u, 'draft.saved', saved);
      return { submission: { ...project(saved), feedback: null, grade: null } };
    });
  }
  send(token: string, courseId: string, id: string, input: SubmissionVersion) {
    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (c, i, u) => {
      const account = await this.student(c, i, courseId, u),
        a = await this.assignment(c, i, courseId, id, true),
        s = await this.response(c, i, courseId, id, account, true);
      // Retrying an acknowledged/lost final response never creates another event or delivery.
      if (
        s?.state === 'submitted' &&
        input.assignmentVersion === s.assignment_version &&
        [s.version, s.version - 1].includes(input.version)
      )
        return {
          submission: {
            ...project(s),
            feedback: await this.feedback(c, i, courseId, id, s.id),
            grade: await this.grade(c, i, courseId, id, s.id),
          },
        };
      if (a.reception === 'closed_manual' || a.reception === 'closed_time')
        throw conflict(
          a.reception === 'closed_time' ? 'SUBMISSION_DEADLINE_PASSED' : 'SUBMISSIONS_CLOSED',
        );
      if (
        !s ||
        s.state !== 'draft' ||
        s.version !== input.version ||
        a.version !== input.assignmentVersion ||
        s.assignment_version !== a.version
      )
        throw conflict();
      if (!s.body.trim()) throw conflict('SUBMISSION_EMPTY');
      const sentRow = (
        await c.query<{ id: string }>(
          `WITH moment AS MATERIALIZED(SELECT clock_timestamp() AS at)
    UPDATE auluniva.assignment_submissions s SET state='submitted',submitted_at=moment.at,updated_at=moment.at,version=s.version+1,
    timing_status=CASE WHEN a.due_at IS NULL THEN NULL WHEN moment.at>=a.due_at THEN 'late' ELSE 'on_time' END
    FROM auluniva.course_assignments a CROSS JOIN moment WHERE s.id=$1 AND s.institution_id=$2 AND s.course_id=$3 AND s.account_id=$4 AND s.state='draft'
    AND (a.institution_id,a.course_id,a.id)=(s.institution_id,s.course_id,s.assignment_id) AND a.accepting_responses AND (a.cutoff_at IS NULL OR moment.at<a.cutoff_at) RETURNING s.id`,
          [s.id, i, courseId, account],
        )
      ).rows[0];
      if (!sentRow) throw conflict('SUBMISSION_DEADLINE_PASSED');
      const sent = (await this.response(c, i, courseId, id, account))!;
      await this.event(c, i, courseId, id, s.id, u, 'response.submitted', sent);
      return {
        submission: {
          ...project(sent),
          feedback: await this.feedback(c, i, courseId, id, s.id),
          grade: null,
        },
      };
    });
  }
  received(token: string, courseId: string, id: string, after: string | null) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'submission:review',
      false,
      async (c, i) => {
        await this.assignment(c, i, courseId, id, false);
        const rows = (
          await c.query<ResponseRow>(
            `WITH eligible AS (SELECT ${columns},u.name AS student_name FROM auluniva.assignment_submissions s JOIN auluniva.users u ON u.id=s.user_id WHERE s.institution_id=$1 AND s.course_id=$2 AND s.assignment_id=$3 AND s.state='submitted') SELECT * FROM eligible WHERE ($4::uuid IS NULL OR id>(SELECT id FROM eligible WHERE id=$4)) ORDER BY id LIMIT 21`,
            [i, courseId, id, after],
          )
        ).rows;
        const visible = rows.slice(0, 20);
        const notes = (
          await c.query<FeedbackRow & { submission_id: string }>(
            `SELECT f.id,f.body,f.created_at,f.submission_id,u.name AS author_name FROM auluniva.submission_feedback f JOIN auluniva.users u ON u.id=f.author_user_id WHERE f.institution_id=$1 AND f.course_id=$2 AND f.assignment_id=$3 AND f.submission_id=ANY($4::uuid[])`,
            [i, courseId, id, visible.map((s) => s.id)],
          )
        ).rows;
        const bySubmission = new Map(notes.map((f) => [f.submission_id, projectFeedback(f)]));
        const grades = await this.latestGrades(
          c,
          i,
          courseId,
          id,
          visible.map((s) => s.id),
        );
        const gradeBySubmission = new Map(
          grades.map((row) => [row.submission_id, projectGrade(row)]),
        );
        return {
          submissions: visible.map((s) => ({
            ...project(s),
            studentName: s.student_name!,
            feedback: bySubmission.get(s.id) ?? null,
            grade: gradeBySubmission.get(s.id) ?? null,
          })),
          nextCursor: rows.length > 20 ? rows[19].id : null,
        };
      },
    );
  }
  readReceived(token: string, courseId: string, assignmentId: string, submissionId: string) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'submission:review',
      false,
      async (client, institution) => {
        await this.assignment(client, institution, courseId, assignmentId, false);
        const row = (
          await client.query<ResponseRow>(
            `SELECT ${columns},person.name AS student_name
        FROM auluniva.assignment_submissions s JOIN auluniva.users person ON person.id=s.user_id
        WHERE s.institution_id=$1 AND s.course_id=$2 AND s.assignment_id=$3 AND s.id=$4 AND s.state='submitted'`,
            [institution, courseId, assignmentId, submissionId],
          )
        ).rows[0];
        if (!row) throw new NotFoundException({ errorCode: 'ASSIGNMENT_UNAVAILABLE' });
        return {
          submission: {
            ...project(row),
            studentName: row.student_name!,
            feedback: await this.feedback(
              client,
              institution,
              courseId,
              assignmentId,
              submissionId,
            ),
            grade: await this.grade(client, institution, courseId, assignmentId, submissionId),
          },
        };
      },
    );
  }

  private async latestGrades(
    client: PoolClient,
    institution: string,
    course: string,
    assignment: string,
    submissions: string[],
  ) {
    const result = await client.query<GradeRow>(
      `
    SELECT DISTINCT ON (submission_id) submission_id, score_units, version, published_at
    FROM auluniva.submission_grade_revisions
    WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND submission_id=ANY($4::uuid[])
    ORDER BY submission_id, version DESC`,
      [institution, course, assignment, submissions],
    );
    return result.rows;
  }

  private async grade(
    client: PoolClient,
    institution: string,
    course: string,
    assignment: string,
    submission: string,
  ) {
    const [row] = await this.latestGrades(client, institution, course, assignment, [submission]);
    return row ? projectGrade(row) : null;
  }

  publishGrade(
    token: string,
    courseId: string,
    assignmentId: string,
    submissionId: string,
    input: GradeInput,
  ) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'submission:grade',
      true,
      async (client, institution, actor, course) => {
        if (!course.permissions.includes('submission:review')) throw new ForbiddenException();
        await this.assignment(client, institution, courseId, assignmentId, false);
        const submitted = await client.query(
          `SELECT 1 FROM auluniva.assignment_submissions
     WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND id=$4 AND state='submitted'`,
          [institution, courseId, assignmentId, submissionId],
        );
        if (!submitted.rowCount)
          throw new NotFoundException({
            errorCode: 'ASSIGNMENT_UNAVAILABLE',
            message: 'La entrega no está disponible.',
          });

        const current = await this.grade(client, institution, courseId, assignmentId, submissionId);
        if ((current?.version ?? 0) !== input.version) {
          throw new ConflictException({
            errorCode: 'GRADE_CONFLICT',
            message: 'La calificación cambió. Vuelve a consultar.',
          });
        }
        // The transaction also holds the institutional write lock used to change teaching grants.
        const inserted = await client.query<GradeRow>(
          `
     INSERT INTO auluniva.submission_grade_revisions
       (institution_id, course_id, assignment_id, submission_id, version, score_units, reason, author_user_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING submission_id, score_units, version, published_at`,
          [
            institution,
            courseId,
            assignmentId,
            submissionId,
            input.version + 1,
            input.scoreUnits,
            input.reason,
            actor,
          ],
        );
        return { grade: projectGrade(inserted.rows[0]) };
      },
    );
  }

  private async feedback(
    c: PoolClient,
    i: string,
    courseId: string,
    id: string,
    submissionId: string,
  ) {
    const row = (
      await c.query<FeedbackRow>(
        `SELECT f.id,f.body,f.created_at,u.name AS author_name FROM auluniva.submission_feedback f JOIN auluniva.users u ON u.id=f.author_user_id WHERE f.institution_id=$1 AND f.course_id=$2 AND f.assignment_id=$3 AND f.submission_id=$4`,
        [i, courseId, id, submissionId],
      )
    ).rows[0];
    return row ? projectFeedback(row) : null;
  }
  publishFeedback(
    token: string,
    courseId: string,
    id: string,
    submissionId: string,
    input: { body: string },
  ) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'submission:feedback',
      true,
      async (c, i, u, course) => {
        if (!course.permissions.includes('submission:review')) throw new ForbiddenException();
        await this.assignment(c, i, courseId, id, false);
        const row = (
          await c.query<ResponseRow>(
            `SELECT ${columns} FROM auluniva.assignment_submissions s WHERE s.institution_id=$1 AND s.course_id=$2 AND s.assignment_id=$3 AND s.id=$4 AND s.state='submitted'`,
            [i, courseId, id, submissionId],
          )
        ).rows[0];
        if (!row)
          throw new NotFoundException({
            errorCode: 'ASSIGNMENT_UNAVAILABLE',
            message: 'La entrega no está disponible.',
          });
        const previous = (
          await c.query<{ body: string; author_user_id: string }>(
            'SELECT body,author_user_id FROM auluniva.submission_feedback WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND submission_id=$4',
            [i, courseId, id, submissionId],
          )
        ).rows[0];
        if (previous) {
          if (previous.body !== input.body || previous.author_user_id !== u)
            throw conflict('FEEDBACK_EXISTS');
          return { feedback: await this.feedback(c, i, courseId, id, submissionId) };
        }
        const inserted = (
          await c.query<{ id: string }>(
            'INSERT INTO auluniva.submission_feedback(institution_id,course_id,assignment_id,submission_id,author_user_id,body) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
            [i, courseId, id, submissionId, u, input.body],
          )
        ).rows[0];
        await c.query(
          "INSERT INTO auluniva.submission_events(institution_id,course_id,assignment_id,submission_id,actor_user_id,action,changes) VALUES($1,$2,$3,$4,$5,'feedback.published',$6::jsonb)",
          [
            i,
            courseId,
            id,
            submissionId,
            u,
            JSON.stringify({ feedbackId: inserted.id, submissionVersion: row.version }),
          ],
        );
        return { feedback: await this.feedback(c, i, courseId, id, submissionId) };
      },
    );
  }
  private event(
    c: PoolClient,
    i: string,
    courseId: string,
    a: string,
    s: string,
    u: string,
    action: string,
    row: ResponseRow,
  ) {
    return c.query(
      'INSERT INTO auluniva.submission_events(institution_id,course_id,assignment_id,submission_id,actor_user_id,action,changes) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb)',
      [
        i,
        courseId,
        a,
        s,
        u,
        action,
        JSON.stringify({
          version: row.version,
          assignmentVersion: row.assignment_version,
          policy: 'open',
          timingStatus: row.timing_status,
        }),
      ],
    );
  }
}
