import {
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';

export type ActivityKind =
  | 'course.created'
  | 'student.activated'
  | 'enrollment.created'
  | 'submission.submitted'
  | 'grade.published'
  | 'teacher.activated';

const totals = `SELECT
  (SELECT count(*)::int FROM auluniva.courses WHERE institution_id=$1) AS courses,
  (SELECT count(DISTINCT e.course_id)::int FROM auluniva.course_enrollments e JOIN auluniva.student_accounts a ON (a.institution_id,a.id)=(e.institution_id,e.account_id) WHERE e.institution_id=$1 AND e.active AND a.active) AS active_courses,
  (SELECT count(*)::int FROM auluniva.student_accounts a WHERE a.institution_id=$1 AND a.active) AS students,
  (SELECT count(*)::int FROM auluniva.student_accounts a JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) WHERE a.institution_id=$1 AND a.active AND m.activated_at IS NOT NULL) AS students_activated,
  (SELECT count(*)::int FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=$1 AND a.active AND t.active) AS teachers,
  (SELECT count(*)::int FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) WHERE a.institution_id=$1 AND a.active AND t.active AND m.activated_at IS NOT NULL) AS teachers_activated,
  (SELECT count(*)::int FROM auluniva.assignment_submissions s WHERE s.institution_id=$1 AND s.state='submitted') AS submitted,
  (SELECT count(*)::int FROM auluniva.assignment_submissions s WHERE s.institution_id=$1 AND s.state='submitted' AND NOT EXISTS (SELECT 1 FROM auluniva.submission_grade_revisions g WHERE (g.institution_id,g.course_id,g.assignment_id,g.submission_id)=(s.institution_id,s.course_id,s.assignment_id,s.id))) AS ungraded`;

const perCourse = `SELECT c.id,c.name,c.code,
  (SELECT count(*)::int FROM auluniva.course_enrollments e JOIN auluniva.student_accounts a ON (a.institution_id,a.id)=(e.institution_id,e.account_id) WHERE e.institution_id=c.institution_id AND e.course_id=c.id AND e.active AND a.active) AS students,
  (SELECT count(*)::int FROM auluniva.assignment_submissions s WHERE s.institution_id=c.institution_id AND s.course_id=c.id AND s.state='submitted') AS submitted,
  (SELECT count(*)::int FROM auluniva.assignment_submissions s WHERE s.institution_id=c.institution_id AND s.course_id=c.id AND s.state='submitted' AND NOT EXISTS (SELECT 1 FROM auluniva.submission_grade_revisions g WHERE (g.institution_id,g.course_id,g.assignment_id,g.submission_id)=(s.institution_id,s.course_id,s.assignment_id,s.id))) AS ungraded
  FROM auluniva.courses c WHERE c.institution_id=$1 ORDER BY ungraded DESC, students DESC, lower(c.name), c.id LIMIT 6`;

const activity = `SELECT * FROM (
  SELECT 'course.created' AS kind, c.created_at AS at, c.name AS subject, c.id AS course_id, c.name AS course_name FROM auluniva.courses c WHERE c.institution_id=$1
  UNION ALL SELECT 'student.activated', m.activated_at, u.name, NULL, NULL FROM auluniva.student_accounts a JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) JOIN auluniva.users u ON u.id=a.user_id WHERE a.institution_id=$1 AND m.activated_at IS NOT NULL
  UNION ALL SELECT 'teacher.activated', m.activated_at, u.name, NULL, NULL FROM auluniva.teaching_accounts a JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) JOIN auluniva.users u ON u.id=a.user_id WHERE a.institution_id=$1 AND m.activated_at IS NOT NULL
  UNION ALL SELECT 'enrollment.created', e.created_at, u.name, c.id, c.name FROM auluniva.course_enrollments e JOIN auluniva.student_accounts a ON (a.institution_id,a.id)=(e.institution_id,e.account_id) JOIN auluniva.users u ON u.id=a.user_id JOIN auluniva.courses c ON (c.institution_id,c.id)=(e.institution_id,e.course_id) WHERE e.institution_id=$1
  UNION ALL SELECT 'submission.submitted', s.submitted_at, u.name, c.id, c.name FROM auluniva.assignment_submissions s JOIN auluniva.users u ON u.id=s.user_id JOIN auluniva.courses c ON (c.institution_id,c.id)=(s.institution_id,s.course_id) WHERE s.institution_id=$1 AND s.state='submitted'
  UNION ALL SELECT 'grade.published', g.published_at, s.snapshot_title, c.id, c.name FROM auluniva.submission_grade_revisions g JOIN auluniva.assignment_submissions s ON (s.institution_id,s.course_id,s.assignment_id,s.id)=(g.institution_id,g.course_id,g.assignment_id,g.submission_id) JOIN auluniva.courses c ON (c.institution_id,c.id)=(g.institution_id,g.course_id) WHERE g.institution_id=$1
) recent WHERE at <= statement_timestamp() ORDER BY at DESC LIMIT 8`;

interface Totals {
  courses: number;
  active_courses: number;
  students: number;
  students_activated: number;
  teachers: number;
  teachers_activated: number;
  submitted: number;
  ungraded: number;
}
@Injectable()
export class CoursesSummaryService {
  constructor(
    private readonly db: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  summary(token: string) {
    return this.db
      .transaction(async (c) => {
        const first = await this.identity.readSession(token, c);
        await c.query(
          'SELECT pg_advisory_xact_lock_shared(hashtextextended($1::text,1791673200))',
          [first.institution.id],
        );
        const live = await this.identity.readSession(token, c);
        if (
          live.role !== 'administrator' ||
          !live.permissions.includes('student:read') ||
          !live.permissions.includes('teaching:read')
        )
          throw new ForbiddenException();
        const i = live.institution.id;
        const t = (await c.query<Totals>(totals, [i])).rows[0];
        const courses = (
          await c.query<{
            id: string;
            name: string;
            code: string;
            students: number;
            submitted: number;
            ungraded: number;
          }>(perCourse, [i])
        ).rows;
        const recent = (
          await c.query<{
            kind: ActivityKind;
            at: Date;
            subject: string;
            course_id: string | null;
            course_name: string | null;
          }>(activity, [i])
        ).rows;
        return {
          totals: {
            courses: t.courses,
            activeCourses: t.active_courses,
            students: t.students,
            studentsActivated: t.students_activated,
            teachers: t.teachers,
            teachersActivated: t.teachers_activated,
            submitted: t.submitted,
            ungraded: t.ungraded,
          },
          courses,
          activity: recent.map((r) => ({
            kind: r.kind,
            at: r.at.toISOString(),
            subject: r.subject,
            courseId: r.course_id,
            courseName: r.course_name,
          })),
        };
      })
      .catch((e: unknown) => {
        if (e instanceof HttpException) throw e;
        throw new ServiceUnavailableException({
          errorCode: 'UNCONFIRMED',
          message: 'No se pudo confirmar el resumen.',
        });
      });
  }
}
