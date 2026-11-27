import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { CoursesService } from '../courses/courses.service.js';
import { readRichText } from '../../contracts/rich-text.js';
import type { AnnouncementInput, AnnouncementUpdate } from './announcement.input.js';
interface Row {
  id: string;
  title: string;
  body: string;
  content_format: 'plain' | 'html';
  active: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}
const columns = 'id,title,body,content_format,active,version,created_at,updated_at';
const projection = (r: Row) => ({
  id: r.id,
  title: r.title,
  body: readRichText(r.body, r.content_format),
  format: r.content_format,
  active: r.active,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});
const absent = () =>
  new NotFoundException({
    errorCode: 'ANNOUNCEMENT_UNAVAILABLE',
    message: 'El anuncio no está disponible.',
  });
@Injectable()
export class AnnouncementsService {
  constructor(private readonly courses: CoursesService) {}
  list(token: string, courseId: string, after: string | null, publishedOnly: boolean) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'course:read',
      false,
      async (c, i, _u, course) => {
        const visibleOnly = publishedOnly || !course.permissions.includes('announcement:manage');
        // Cursor scoped to the authorized course. Filtering occurs before LIMIT.
        const rows = (
          await c.query<Row>(
            `SELECT ${columns} FROM auluniva.course_announcements WHERE institution_id=$1 AND course_id=$2
        AND (NOT $3::boolean OR active) AND ($4::uuid IS NULL OR (created_at,id)<
          (SELECT created_at,id FROM auluniva.course_announcements WHERE institution_id=$1 AND course_id=$2 AND id=$4))
        ORDER BY created_at DESC,id DESC LIMIT 21`,
            [i, courseId, visibleOnly, after],
          )
        ).rows;
        return {
          announcements: rows.slice(0, 20).map(projection),
          nextCursor: rows.length > 20 ? rows[19].id : null,
        };
      },
    );
  }
  create(token: string, courseId: string, input: AnnouncementInput) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'announcement:manage',
      true,
      async (c, i, u) => {
        const row = (
          await c.query<Row>(
            `INSERT INTO auluniva.course_announcements(institution_id,course_id,title,body,content_format) VALUES($1,$2,$3,$4,$5) RETURNING ${columns}`,
            [i, courseId, input.title, input.body, input.format ?? 'plain'],
          )
        ).rows[0];
        await this.event(c, i, courseId, u, row.id, 'announcement.created', {
          version: row.version,
          active: true,
        });
        return { announcement: projection(row) };
      },
    );
  }
  update(token: string, courseId: string, id: string, input: AnnouncementUpdate) {
    return this.courses.withCourseAccess(
      token,
      courseId,
      'announcement:manage',
      true,
      async (c, i, u) => {
        const before = (
          await c.query<Row>(
            `SELECT ${columns} FROM auluniva.course_announcements WHERE institution_id=$1 AND course_id=$2 AND id=$3 FOR UPDATE`,
            [i, courseId, id],
          )
        ).rows[0];
        if (!before) throw absent();
        if (before.version !== input.version)
          throw new ConflictException({
            errorCode: 'ANNOUNCEMENT_CONFLICT',
            message: 'El anuncio cambió. Vuelve a consultar.',
          });
        const row = (
          await c.query<Row>(
            `UPDATE auluniva.course_announcements SET title=$4,body=$5,active=$6,content_format=$7,version=version+1,updated_at=now() WHERE institution_id=$1 AND course_id=$2 AND id=$3 RETURNING ${columns}`,
            [i, courseId, id, input.title, input.body, input.active, input.format ?? 'plain'],
          )
        ).rows[0];
        await this.event(c, i, courseId, u, id, 'announcement.updated', {
          before: { version: before.version, active: before.active },
          after: { version: row.version, active: row.active },
          fields: [
            ...(before.content_format !== (input.format ?? 'plain') ? ['format'] : []),
            ...['title', 'body', 'active'].filter(
              (k) =>
                before[k as 'title' | 'body' | 'active'] !==
                input[k as 'title' | 'body' | 'active'],
            ),
          ],
        });
        return { announcement: projection(row) };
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
    // Event records actor and changed fields without duplicating private announcement content.
    return c.query(
      'INSERT INTO auluniva.announcement_events(institution_id,course_id,announcement_id,actor_user_id,action,changes) VALUES($1,$2,$3,$4,$5,$6::jsonb)',
      [i, courseId, id, u, action, JSON.stringify(changes)],
    );
  }
}
