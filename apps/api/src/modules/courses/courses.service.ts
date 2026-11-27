import { calendarDay } from '@auluniva/scheduling';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';
import type { Permission } from '../identity/access.policy.js';
import type { CourseInput, CourseListQuery, CourseUpdate, OverviewQuery } from './course.input.js';
interface CourseRow {
  id: string;
  name: string;
  code: string;
  description: string;
  created_at: Date;
  updated_at: Date;
  version: number;
  subject_id: string | null;
  period_id: string | null;
  subject_name?: string | null;
  period_name?: string | null;
  can_preview?: boolean;
  can_edit: boolean;
  can_announce: boolean;
  can_assign: boolean;
  can_structure: boolean;
  can_review: boolean;
  can_feedback: boolean;
  can_grade: boolean;
  can_manage_quizzes: boolean;
  can_grade_quizzes: boolean;
}
const columns =
  'c.id,c.name,c.code,c.description,c.created_at,c.updated_at,c.version,c.subject_id,c.period_id';
const names = `(SELECT s.name FROM auluniva.subjects s WHERE s.institution_id=c.institution_id AND s.id=c.subject_id) AS subject_name,(SELECT p.name FROM auluniva.academic_periods p WHERE p.institution_id=c.institution_id AND p.id=c.period_id) AS period_name`;
const grant = (cap: string) =>
  `EXISTS(SELECT 1 FROM auluniva.teaching_grants g JOIN auluniva.teaching_accounts a ON (a.institution_id,a.id)=(g.institution_id,g.account_id) JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE g.institution_id=c.institution_id AND g.course_id=c.id AND a.user_id=$2 AND g.active AND a.active AND t.active AND '${cap}'=ANY(g.capabilities))`;
const projection = (r: CourseRow) => ({
  id: r.id,
  name: r.name,
  code: r.code,
  description: r.description,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
  version: r.version,
  subjectId: r.subject_id,
  periodId: r.period_id,
  subjectName: r.subject_name ?? null,
  periodName: r.period_name ?? null,
  permissions: [
    'course:read',
    ...(r.can_preview !== false ? ['course:preview'] : []),
    ...(r.can_edit ? ['course:update'] : []),
    ...(r.can_announce ? ['announcement:manage'] : []),
    ...(r.can_assign ? ['assignment:manage'] : []),
    ...(r.can_structure ? ['course:structure'] : []),
    ...(r.can_review ? ['submission:review'] : []),
    ...(r.can_feedback ? ['submission:feedback'] : []),
    ...(r.can_grade ? ['submission:grade'] : []),
    ...(r.can_manage_quizzes ? ['quiz:manage'] : []),
    ...(r.can_grade_quizzes ? ['quiz:grade'] : []),
  ],
});
const enrollment = `EXISTS(SELECT 1 FROM auluniva.course_enrollments e JOIN auluniva.student_accounts a ON (a.institution_id,a.id)=(e.institution_id,e.account_id) JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) WHERE e.institution_id=c.institution_id AND e.course_id=c.id AND a.user_id=$2 AND e.active AND a.active AND m.role='student' AND m.activated_at IS NOT NULL)`;
const access = (cap: string) =>
  cap === 'course:read' ? `(${grant(cap)} OR ${enrollment})` : grant(cap);
const select = `SELECT ${columns},${names},($3::boolean OR ${grant('course:read')}) AS can_preview,($3::boolean OR ${grant('course:update')}) AS can_edit,($3::boolean OR ${grant('announcement:manage')}) AS can_announce,($3::boolean OR ${grant('assignment:manage')}) AS can_assign,($3::boolean OR ${grant('course:structure')}) AS can_structure,($3::boolean OR ${grant('submission:review')}) AS can_review,($3::boolean OR ${grant('submission:feedback')}) AS can_feedback,($3::boolean OR ${grant('submission:grade')}) AS can_grade,($3::boolean OR ${grant('quiz:manage')}) AS can_manage_quizzes,($3::boolean OR ${grant('quiz:grade')}) AS can_grade_quizzes FROM auluniva.courses c`;
const absent = () =>
  new NotFoundException({ errorCode: 'NOT_FOUND', message: 'El curso no está disponible.' });
@Injectable()
export class CoursesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  overview(token: string, query: OverviewQuery) {
    return this.authorized(token, 'course:read', false, async (c, i, u, admin) => {
      // The only interpolated column comes from this closed server-owned choice.
      const order = query.sort === 'code' ? 'code' : 'name';
      const eligible =
        select +
        ` WHERE c.institution_id=$1 AND ($3::boolean OR ${access('course:read')})
    AND strpos(lower(c.name||' '||c.code),lower($5::text))>0
    AND ($6::uuid[] IS NULL OR c.id=ANY($6::uuid[]))`;
      const params = [i, u, admin, query.after, query.q, query.favorites];
      const rows = (
        await c.query<CourseRow>(
          `WITH eligible AS (${eligible}) SELECT * FROM eligible
    WHERE ($4::uuid IS NULL OR (lower(${order}),id)>(SELECT lower(${order}),id FROM eligible WHERE id=$4))
    ORDER BY lower(${order}),id LIMIT 21`,
          params,
        )
      ).rows;
      const count = (
        await c.query<{ total: number }>(
          `SELECT count(*)::int AS total FROM auluniva.courses c
    WHERE c.institution_id=$1 AND ($3::boolean OR ${access('course:read')})
    AND strpos(lower(c.name||' '||c.code),lower($4::text))>0 AND ($5::uuid[] IS NULL OR c.id=ANY($5::uuid[]))`,
          [i, u, admin, query.q, query.favorites],
        )
      ).rows[0].total;
      // All authorized courses, independent of the current search/page/favorites.
      // Scheduled tasks expose the next due/cutoff instant; legacy tasks retain their calendar date.
      const upcoming = (
        await c.query<{
          id: string;
          title: string;
          course_id: string;
          course_name: string;
          due_date: string;
          next_at: Date | null;
          time_zone: string | null;
          deadline_kind: 'due' | 'cutoff' | null;
        }>(
          `SELECT a.id,a.title,c.id AS course_id,c.name AS course_name,a.due_date::text,a.time_zone,CASE WHEN a.due_at IS NULL THEN NULL WHEN a.due_at>statement_timestamp() THEN a.due_at ELSE a.cutoff_at END AS next_at,CASE WHEN a.due_at IS NULL THEN NULL WHEN a.due_at>statement_timestamp() THEN 'due' ELSE 'cutoff' END AS deadline_kind
    FROM auluniva.courses c JOIN auluniva.course_assignments a ON (a.institution_id,a.course_id)=(c.institution_id,c.id)
    LEFT JOIN auluniva.course_units unit ON (unit.institution_id,unit.course_id,unit.id)=(a.institution_id,a.course_id,a.unit_id)
    WHERE c.institution_id=$1 AND ($3::boolean OR ${access('course:read')}) AND a.state='published'
    AND (a.unit_id IS NULL OR unit.state='published') AND ((a.due_at IS NULL AND a.due_date >= (statement_timestamp() AT TIME ZONE 'UTC')::date) OR (a.due_at IS NOT NULL AND a.accepting_responses AND a.cutoff_at>statement_timestamp()))
    ORDER BY COALESCE(CASE WHEN a.due_at>statement_timestamp() THEN a.due_at ELSE a.cutoff_at END,a.due_date::timestamp AT TIME ZONE 'UTC'),a.id LIMIT 5`,
          [i, u, admin],
        )
      ).rows;
      return {
        courses: rows.slice(0, 20).map(projection),
        nextCursor: rows.length > 20 ? rows[19].id : null,
        total: count,
        upcoming: upcoming.map((a) => ({
          id: a.id,
          title: a.title,
          courseId: a.course_id,
          courseName: a.course_name,
          dueDate: a.next_at ? calendarDay(a.next_at.toISOString(), a.time_zone!) : a.due_date,
          at: a.next_at?.toISOString() ?? null,
          timeZone: a.time_zone,
          kind: a.deadline_kind,
        })),
      };
    });
  }
  private async execute<T>(fn: () => Promise<T>) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (e && typeof e === 'object' && 'code' in e && e.code === '23505')
        throw new ConflictException({
          errorCode: 'DUPLICATE_CODE',
          message: 'Ya existe un curso con ese código.',
        });
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación.',
      });
    }
  }
  private authorized<T>(
    token: string,
    cap: Permission,
    write: boolean,
    fn: (c: PoolClient, i: string, u: string, admin: boolean) => Promise<T>,
  ) {
    return this.execute(() =>
      this.database.transaction(async (c) => {
        const initial = await this.identity.readSession(token, c);
        await c.query(
          `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
          [initial.institution.id],
        );
        const live = await this.identity.readSession(token, c);
        if (!live.permissions.includes(cap)) throw new ForbiddenException();
        return fn(c, live.institution.id, live.user.id, live.role === 'administrator');
      }),
    );
  }
  // Shared authorization for course content: live session, course relation and action in one transaction.
  withCourseAccess<T>(
    token: string,
    id: string,
    cap:
      | 'course:read'
      | 'announcement:manage'
      | 'assignment:manage'
      | 'course:structure'
      | 'submission:review'
      | 'submission:feedback'
      | 'submission:grade'
      | 'quiz:manage'
      | 'quiz:grade',
    write: boolean,
    fn: (c: PoolClient, i: string, u: string, course: ReturnType<typeof projection>) => Promise<T>,
  ) {
    return this.authorized(token, cap, write, async (c, i, u, admin) => {
      const row = (
        await c.query<CourseRow>(
          select + ` WHERE c.institution_id=$1 AND ($3::boolean OR ${access(cap)}) AND c.id=$4`,
          [i, u, admin, id],
        )
      ).rows[0];
      if (!row) throw absent();
      return fn(c, i, u, projection(row));
    });
  }
  private async requireLinks(
    c: PoolClient,
    i: string,
    input: { subjectId?: string | null; periodId?: string | null },
  ) {
    const checks: [string | null | undefined, string][] = [
      [input.subjectId, 'subjects'],
      [input.periodId, 'academic_periods'],
    ];
    for (const [id, table] of checks)
      if (
        id &&
        !(
          await c.query(
            `SELECT 1 FROM auluniva.${table} WHERE institution_id=$1 AND id=$2 AND active`,
            [i, id],
          )
        ).rowCount
      )
        throw new NotFoundException({
          errorCode: 'COURSE_LINK_UNAVAILABLE',
          message: 'La asignatura o el periodo no están disponibles.',
        });
  }
  list(token: string, query: CourseListQuery) {
    return this.authorized(token, 'course:read', false, async (c, i, u, admin) => {
      const rows = (
        await c.query<CourseRow>(
          select +
            ` WHERE c.institution_id=$1 AND ($3::boolean OR ${access('course:read')}) AND ($4::uuid IS NULL OR c.id>$4)
    AND ($5::text IS NULL OR ($5='none' AND c.period_id IS NULL) OR c.period_id::text=$5) ORDER BY c.id LIMIT 21`,
          [i, u, admin, query.after, query.periodId],
        )
      ).rows;
      return {
        courses: rows.slice(0, 20).map(projection),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  read(token: string, id: string) {
    return this.authorized(token, 'course:read', false, async (c, i, u, admin) => {
      const r = (
        await c.query<CourseRow>(
          select +
            ` WHERE c.institution_id=$1 AND ($3::boolean OR ${access('course:read')}) AND c.id=$4`,
          [i, u, admin, id],
        )
      ).rows[0];
      if (!r) throw absent();
      return { course: projection(r) };
    });
  }
  create(token: string, input: CourseInput) {
    return this.authorized(token, 'course:create', true, async (c, i, u, admin) => {
      if (!admin) throw new ForbiddenException();
      await this.requireLinks(c, i, input);
      const r = (
        await c.query<CourseRow>(
          `INSERT INTO auluniva.courses AS c(institution_id,name,code,description,subject_id,period_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING ${columns},${names},true AS can_edit,true AS can_announce,true AS can_assign,true AS can_structure,true AS can_review,true AS can_feedback,true AS can_grade,true AS can_manage_quizzes,true AS can_grade_quizzes`,
          [
            i,
            input.name,
            input.code,
            input.description,
            input.subjectId ?? null,
            input.periodId ?? null,
          ],
        )
      ).rows[0];
      await c.query(
        "INSERT INTO auluniva.course_events(institution_id,actor_user_id,course_id,action,changes) VALUES($1,$2,$3,'course.created',$4::jsonb)",
        [i, u, r.id, JSON.stringify({ after: { subjectId: r.subject_id, periodId: r.period_id } })],
      );
      return { course: projection(r) };
    });
  }
  update(token: string, id: string, input: CourseUpdate) {
    return this.authorized(token, 'course:update', true, async (c, i, u, admin) => {
      const before = (
        await c.query<CourseRow>(
          select +
            ` WHERE c.institution_id=$1 AND ($3::boolean OR ${grant('course:update')}) AND c.id=$4`,
          [i, u, admin, id],
        )
      ).rows[0];
      if (!before) throw absent();
      if (before.version !== input.version)
        throw new ConflictException({
          errorCode: 'COURSE_CONFLICT',
          message: 'El curso cambió. Vuelve a consultar.',
        });
      const linkChange = 'subjectId' in input || 'periodId' in input;
      if (linkChange && !admin) throw new ForbiddenException();
      await this.requireLinks(c, i, input);
      const subjectId = 'subjectId' in input ? input.subjectId : before.subject_id;
      const periodId = 'periodId' in input ? input.periodId : before.period_id;
      const r = (
        await c.query<CourseRow>(
          `UPDATE auluniva.courses AS c SET name=$3,description=$4,subject_id=$5,period_id=$6,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2 RETURNING ${columns},${names},true AS can_edit`,
          [i, id, input.name, input.description, subjectId, periodId],
        )
      ).rows[0];
      await c.query(
        "INSERT INTO auluniva.course_events(institution_id,actor_user_id,course_id,action,changes) VALUES($1,$2,$3,'course.updated',$4::jsonb)",
        [
          i,
          u,
          id,
          JSON.stringify({
            before: {
              name: before.name,
              description: before.description,
              subjectId: before.subject_id,
              periodId: before.period_id,
              version: before.version,
            },
            after: {
              name: r.name,
              description: r.description,
              subjectId: r.subject_id,
              periodId: r.period_id,
              version: r.version,
            },
          }),
        ],
      );
      return {
        course: projection({
          ...r,
          can_preview: before.can_preview,
          can_announce: before.can_announce,
          can_assign: before.can_assign,
          can_structure: before.can_structure,
          can_review: before.can_review,
          can_feedback: before.can_feedback,
          can_grade: before.can_grade,
          can_manage_quizzes: before.can_manage_quizzes,
          can_grade_quizzes: before.can_grade_quizzes,
        }),
      };
    });
  }
}
