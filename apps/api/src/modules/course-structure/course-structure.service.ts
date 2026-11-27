import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import {
  initialCourseLayout,
  validCourseLayout,
  type CourseLayoutDocument,
} from '@auluniva/appearance/course-layout';
import { CoursesService } from '../courses/courses.service.js';
import { readRichText } from '../../contracts/rich-text.js';
import type { UnitInput } from './course-structure.input.js';
interface LayoutRow {
  document: CourseLayoutDocument;
  version: number;
  updated_at: Date;
}
interface UnitRow {
  id: string;
  title: string;
  content: string;
  content_format: 'plain' | 'html';
  state: UnitInput['state'];
  position: number;
  version: number;
  created_at: Date;
  updated_at: Date;
  last_position: number;
}
const columns =
  'u.id,u.title,u.content,u.content_format,u.state,u.position,u.version,u.created_at,u.updated_at';
const select = `SELECT ${columns},(SELECT max(position) FROM auluniva.course_units WHERE institution_id=u.institution_id AND course_id=u.course_id) AS last_position FROM auluniva.course_units u`;
const unit = (r: UnitRow, manage: boolean) => ({
  id: r.id,
  title: r.title,
  content: readRichText(r.content, r.content_format),
  format: r.content_format,
  state: r.state,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
  canMoveUp: manage && r.position > 1,
  canMoveDown: manage && r.position < r.last_position,
});
const absent = () =>
  new NotFoundException({
    errorCode: 'STRUCTURE_UNAVAILABLE',
    message: 'El contenido no está disponible.',
  });
const conflict = () =>
  new ConflictException({
    errorCode: 'STRUCTURE_CONFLICT',
    message: 'La estructura cambió. Vuelve a consultar.',
  });
@Injectable()
export class CourseStructureService {
  constructor(private readonly courses: CoursesService) {}
  private project(row?: LayoutRow) {
    const doc = row?.document ?? initialCourseLayout();
    if (!validCourseLayout(doc)) throw new ServiceUnavailableException();
    return { ...doc, version: row?.version ?? 0, updatedAt: row?.updated_at.toISOString() ?? null };
  }
  readLayout(token: string, id: string) {
    return this.courses.withCourseAccess(token, id, 'course:read', false, async (c, i) => ({
      layout: this.project(
        (
          await c.query<LayoutRow>(
            'SELECT document,version,updated_at FROM auluniva.course_layouts WHERE institution_id=$1 AND course_id=$2',
            [i, id],
          )
        ).rows[0],
      ),
    }));
  }
  saveLayout(token: string, id: string, input: CourseLayoutDocument & { version: number }) {
    return this.courses.withCourseAccess(token, id, 'course:structure', true, async (c, i, u) => {
      const before = (
        await c.query<LayoutRow>(
          'SELECT document,version,updated_at FROM auluniva.course_layouts WHERE institution_id=$1 AND course_id=$2 FOR UPDATE',
          [i, id],
        )
      ).rows[0];
      if ((before?.version ?? 0) !== input.version) throw conflict();
      const { version, ...doc } = input;
      const r = before
        ? (
            await c.query<LayoutRow>(
              'UPDATE auluniva.course_layouts SET document=$3,version=version+1,updated_at=now() WHERE institution_id=$1 AND course_id=$2 RETURNING document,version,updated_at',
              [i, id, JSON.stringify(doc)],
            )
          ).rows[0]
        : (
            await c.query<LayoutRow>(
              'INSERT INTO auluniva.course_layouts(institution_id,course_id,document) VALUES($1,$2,$3) RETURNING document,version,updated_at',
              [i, id, JSON.stringify(doc)],
            )
          ).rows[0];
      await this.event(c, i, id, u, null, 'layout.updated', {
        beforeVersion: version,
        afterVersion: r.version,
        order: doc.blocks.map((b) => b.key),
        visible: doc.blocks.filter((b) => b.enabled).map((b) => b.key),
        unitView: doc.unitView,
      });
      return { layout: this.project(r) };
    });
  }
  listUnits(token: string, id: string, after: string | null, publishedOnly: boolean) {
    return this.courses.withCourseAccess(
      token,
      id,
      'course:read',
      false,
      async (c, i, _u, course) => {
        const manage = course.permissions.includes('course:structure') && !publishedOnly,
          visible = !manage;
        const rows = (
          await c.query<UnitRow>(
            select +
              ` WHERE u.institution_id=$1 AND u.course_id=$2 AND (NOT $3::boolean OR u.state='published') AND ($4::uuid IS NULL OR u.position>(SELECT position FROM auluniva.course_units WHERE institution_id=$1 AND course_id=$2 AND id=$4 AND (NOT $3::boolean OR state='published'))) ORDER BY u.position LIMIT 21`,
            [i, id, visible, after],
          )
        ).rows;
        return {
          units: rows.slice(0, 20).map((r) => unit(r, manage)),
          nextCursor: rows.length > 20 ? rows[19].id : null,
        };
      },
    );
  }
  private async getUnit(c: PoolClient, i: string, courseId: string, id: string) {
    const row = (
      await c.query<UnitRow>(select + ' WHERE u.institution_id=$1 AND u.course_id=$2 AND u.id=$3', [
        i,
        courseId,
        id,
      ])
    ).rows[0];
    if (!row) throw absent();
    return row;
  }
  createUnit(token: string, id: string, input: UnitInput) {
    return this.courses.withCourseAccess(token, id, 'course:structure', true, async (c, i, u) => {
      const position = Number(
        (
          await c.query<{ position: number }>(
            'SELECT coalesce(max(position),0)+1 AS position FROM auluniva.course_units WHERE institution_id=$1 AND course_id=$2',
            [i, id],
          )
        ).rows[0].position,
      );
      const r = (
        await c.query<{ id: string }>(
          'INSERT INTO auluniva.course_units(institution_id,course_id,title,content,state,position,content_format) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',
          [i, id, input.title, input.content, input.state, position, input.format ?? 'plain'],
        )
      ).rows[0];
      await this.event(c, i, id, u, r.id, 'unit.created', {
        version: 1,
        state: input.state,
        position,
      });
      return { unit: unit(await this.getUnit(c, i, id, r.id), true) };
    });
  }
  updateUnit(token: string, id: string, unitId: string, input: UnitInput & { version?: number }) {
    return this.courses.withCourseAccess(token, id, 'course:structure', true, async (c, i, u) => {
      const before = await this.getUnit(c, i, id, unitId);
      if (before.version !== input.version) throw conflict();
      await c.query(
        'UPDATE auluniva.course_units SET title=$4,content=$5,state=$6,content_format=$7,version=version+1,updated_at=now() WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [i, id, unitId, input.title, input.content, input.state, input.format ?? 'plain'],
      );
      await this.event(c, i, id, u, unitId, 'unit.updated', {
        before: { version: before.version, state: before.state },
        after: { version: before.version + 1, state: input.state },
        fields: [
          ...(before.title !== input.title ? ['title'] : []),
          ...(before.content !== input.content ? ['content'] : []),
          ...(before.content_format !== (input.format ?? 'plain') ? ['format'] : []),
          ...(before.state !== input.state ? ['state'] : []),
        ],
      });
      return { unit: unit(await this.getUnit(c, i, id, unitId), true) };
    });
  }
  moveUnit(
    token: string,
    id: string,
    unitId: string,
    input: { direction: 'up' | 'down'; version: number },
  ) {
    return this.courses.withCourseAccess(token, id, 'course:structure', true, async (c, i, u) => {
      const before = await this.getUnit(c, i, id, unitId);
      if (before.version !== input.version) throw conflict();
      const target = before.position + (input.direction === 'up' ? -1 : 1);
      const neighbor = (
        await c.query<UnitRow>(
          select + ' WHERE u.institution_id=$1 AND u.course_id=$2 AND u.position=$3',
          [i, id, target],
        )
      ).rows[0];
      if (!neighbor) throw conflict();
      await c.query(
        'UPDATE auluniva.course_units SET position=$4,version=version+1,updated_at=now() WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [i, id, unitId, target],
      );
      await c.query(
        'UPDATE auluniva.course_units SET position=$4,version=version+1,updated_at=now() WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [i, id, neighbor.id, before.position],
      );
      await this.event(c, i, id, u, unitId, 'unit.moved', {
        before: { position: before.position, version: before.version },
        after: { position: target, version: before.version + 1 },
        neighbor: {
          id: neighbor.id,
          beforeVersion: neighbor.version,
          afterVersion: neighbor.version + 1,
        },
      });
      return { unit: unit(await this.getUnit(c, i, id, unitId), true) };
    });
  }
  private event(
    c: PoolClient,
    i: string,
    courseId: string,
    u: string,
    unitId: string | null,
    action: string,
    changes: object,
  ) {
    return c.query(
      'INSERT INTO auluniva.course_structure_events(institution_id,course_id,unit_id,actor_user_id,action,changes) VALUES($1,$2,$3,$4,$5,$6::jsonb)',
      [i, courseId, unitId, u, action, JSON.stringify(changes)],
    );
  }
}
