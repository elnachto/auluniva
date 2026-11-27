import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import type { ReceptionState } from '@auluniva/scheduling';
import {
  scheduleProjection,
  requireScheduleDay,
  receptionSQL,
  type ScheduleRow,
} from './assignment-schedule.js';
import { CoursesService } from '../courses/courses.service.js';
import { readRichText } from '../../contracts/rich-text.js';
import type { AssignmentInput, AssignmentUpdate, AssignmentState } from './assignment.input.js';
interface Row extends ScheduleRow {
  reception: ReceptionState;
  server_now: Date;
  id: string;
  title: string;
  instructions: string;
  content_format: 'plain' | 'html';
  due_date: string | null;
  accepting_responses: boolean;
  state: AssignmentState;
  unit_id: string | null;
  unit_title?: string;
  unit_state?: AssignmentState;
  version: number;
  created_at: Date;
  updated_at: Date;
}
const columns = `id,title,instructions,content_format,due_date::text,accepting_responses,state,unit_id,version,created_at,updated_at,time_zone,due_at,cutoff_at,${receptionSQL('course_assignments')} AS reception,statement_timestamp() AS server_now`;
const projection = (r: Row) => ({
  id: r.id,
  title: r.title,
  instructions: readRichText(r.instructions, r.content_format),
  format: r.content_format,
  dueDate: r.due_date,
  acceptingResponses: r.accepting_responses,
  schedule: scheduleProjection(r),
  reception: r.reception,
  serverNow: r.server_now.toISOString(),
  state: r.state,
  unit: r.unit_id ? { id: r.unit_id, title: r.unit_title!, state: r.unit_state! } : null,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});
// Every read path applies both activity and container visibility before pagination.
const readable = "a.state='published' AND (a.unit_id IS NULL OR u.state='published')";
const select = `SELECT a.id,a.title,a.instructions,a.content_format,a.due_date::text,a.accepting_responses,a.state,a.unit_id,a.version,a.created_at,a.updated_at,a.time_zone,a.due_at,a.cutoff_at,${receptionSQL('a')} AS reception,statement_timestamp() AS server_now,u.title AS unit_title,u.state AS unit_state FROM auluniva.course_assignments a LEFT JOIN auluniva.course_units u ON (u.institution_id,u.course_id,u.id)=(a.institution_id,a.course_id,a.unit_id)`;
@Injectable()
export class AssignmentsService {
  constructor(private readonly courses: CoursesService) {}
  list(
    token: string,
    courseId: string,
    after: string | null,
    publishedOnly: boolean,
    unitId?: string | null,
  ) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'course:read',
      false,
      async (c, i, _u, course) => {
        const visibleOnly = publishedOnly || !course.permissions.includes('assignment:manage');
        const rows = (
          await c.query<Row>(
            `WITH eligible AS (${select} WHERE a.institution_id=$1 AND a.course_id=$2
        AND (NOT $3::boolean OR (${readable})) AND (NOT $5::boolean OR a.unit_id IS NOT DISTINCT FROM $6::uuid))
        SELECT * FROM eligible WHERE ($4::uuid IS NULL OR (created_at,id)<(SELECT created_at,id FROM eligible WHERE id=$4))
        ORDER BY created_at DESC,id DESC LIMIT 21`,
            [i, courseId, visibleOnly, after, unitId !== undefined, unitId ?? null],
          )
        ).rows;
        return {
          assignments: rows.slice(0, 20).map(projection),
          nextCursor: rows.length > 20 ? rows[19].id : null,
        };
      },
    );
  }
  unitOptions(token: string, courseId: string, after: string | null) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'assignment:manage',
      false,
      async (c, i) => {
        const rows = (
          await c.query<{ id: string; title: string; state: AssignmentState }>(
            `SELECT id,title,state FROM auluniva.course_units
        WHERE institution_id=$1 AND course_id=$2 AND ($3::uuid IS NULL OR position>(SELECT position FROM auluniva.course_units WHERE institution_id=$1 AND course_id=$2 AND id=$3)) ORDER BY position LIMIT 21`,
            [i, courseId, after],
          )
        ).rows;
        return { units: rows.slice(0, 20), nextCursor: rows.length > 20 ? rows[19].id : null };
      },
    );
  }
  private async container(c: PoolClient, i: string, courseId: string, id: string | null) {
    if (id === null) return null;
    const r = (
      await c.query<{ id: string; title: string; state: AssignmentState }>(
        'SELECT id,title,state FROM auluniva.course_units WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [i, courseId, id],
      )
    ).rows[0];
    if (!r)
      throw new NotFoundException({
        errorCode: 'ASSIGNMENT_UNIT_UNAVAILABLE',
        message: 'La unidad no está disponible.',
      });
    return r;
  }
  create(token: string, courseId: string, input: AssignmentInput) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'assignment:manage',
      true,
      async (c, i, u) => {
        const schedule = input.schedule ?? null;
        requireScheduleDay(schedule, input.dueDate);
        const unit = await this.container(c, i, courseId, input.unitId ?? null);
        const row = (
          await c.query<Row>(
            `INSERT INTO auluniva.course_assignments(institution_id,course_id,title,instructions,due_date,state,unit_id,accepting_responses,time_zone,due_at,cutoff_at,content_format) VALUES($1,$2,$3,$4,$5::date,$6,$7,$8,$9,$10,$11,$12) RETURNING ${columns}`,
            [
              i,
              courseId,
              input.title,
              input.instructions,
              input.dueDate,
              input.state,
              unit?.id ?? null,
              input.acceptingResponses ?? true,
              schedule?.timeZone ?? null,
              schedule?.dueAt ?? null,
              schedule?.cutoffAt ?? null,
              input.format ?? 'plain',
            ],
          )
        ).rows[0];
        await this.event(c, i, courseId, u, row.id, 'assignment.created', {
          version: row.version,
          state: row.state,
          dueDate: row.due_date,
          unitId: row.unit_id,
          acceptingResponses: row.accepting_responses,
          schedule: scheduleProjection(row),
        });
        return {
          assignment: projection({ ...row, unit_title: unit?.title, unit_state: unit?.state }),
        };
      },
    );
  }
  update(token: string, courseId: string, id: string, input: AssignmentUpdate) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'assignment:manage',
      true,
      async (c, i, u) => {
        const before = (
          await c.query<Row>(
            `SELECT ${columns} FROM auluniva.course_assignments WHERE institution_id=$1 AND course_id=$2 AND id=$3 FOR UPDATE`,
            [i, courseId, id],
          )
        ).rows[0];
        if (!before)
          throw new NotFoundException({
            errorCode: 'ASSIGNMENT_UNAVAILABLE',
            message: 'La tarea no está disponible.',
          });
        if (before.version !== input.version)
          throw new ConflictException({
            errorCode: 'ASSIGNMENT_CONFLICT',
            message: 'La tarea cambió. Vuelve a consultar.',
          });
        const schedule = input.schedule === undefined ? scheduleProjection(before) : input.schedule;
        requireScheduleDay(schedule, input.dueDate);
        // Older clients omitting unitId preserve the existing relation; null explicitly unlinks.
        const unit = await this.container(
          c,
          i,
          courseId,
          input.unitId === undefined ? before.unit_id : input.unitId,
        );
        const row = (
          await c.query<Row>(
            `UPDATE auluniva.course_assignments SET title=$4,instructions=$5,due_date=$6::date,state=$7,unit_id=$8,accepting_responses=$9,time_zone=$10,due_at=$11,cutoff_at=$12,content_format=$13,version=version+1,updated_at=now() WHERE institution_id=$1 AND course_id=$2 AND id=$3 RETURNING ${columns}`,
            [
              i,
              courseId,
              id,
              input.title,
              input.instructions,
              input.dueDate,
              input.state,
              unit?.id ?? null,
              input.acceptingResponses ?? before.accepting_responses,
              schedule?.timeZone ?? null,
              schedule?.dueAt ?? null,
              schedule?.cutoffAt ?? null,
              input.format ?? 'plain',
            ],
          )
        ).rows[0];
        const fields = [
          ...(before.title !== input.title ? ['title'] : []),
          ...(before.instructions !== input.instructions ? ['instructions'] : []),
          ...(before.content_format !== (input.format ?? 'plain') ? ['format'] : []),
          ...(before.due_date !== input.dueDate ? ['dueDate'] : []),
          ...(before.state !== input.state ? ['state'] : []),
          ...(before.unit_id !== row.unit_id ? ['unitId'] : []),
          ...(before.accepting_responses !== row.accepting_responses ? ['acceptingResponses'] : []),
          ...(JSON.stringify(scheduleProjection(before)) !== JSON.stringify(scheduleProjection(row))
            ? ['schedule']
            : []),
        ];
        await this.event(c, i, courseId, u, id, 'assignment.updated', {
          before: {
            version: before.version,
            state: before.state,
            dueDate: before.due_date,
            unitId: before.unit_id,
            acceptingResponses: before.accepting_responses,
            schedule: scheduleProjection(before),
          },
          after: {
            version: row.version,
            state: row.state,
            dueDate: row.due_date,
            unitId: row.unit_id,
            acceptingResponses: row.accepting_responses,
            schedule: scheduleProjection(row),
          },
          fields,
        });
        return {
          assignment: projection({ ...row, unit_title: unit?.title, unit_state: unit?.state }),
        };
      },
    );
  }
  private event(
    c: PoolClient,
    i: string,
    courseId: string,
    u: string,
    id: string,
    action: string,
    changes: object,
  ) {
    return c.query(
      'INSERT INTO auluniva.assignment_events(institution_id,course_id,assignment_id,actor_user_id,action,changes) VALUES($1,$2,$3,$4,$5,$6::jsonb)',
      [i, courseId, id, u, action, JSON.stringify(changes)],
    );
  }
}
