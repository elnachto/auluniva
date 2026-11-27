import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { CoursesService } from '../courses/courses.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export type ForumKind = 'discussion' | 'announcements';

interface ForumRow {
  id: string;
  title: string;
  description: string;
  kind: ForumKind;
  topic_count: number;
  created_at: Date;
}

interface TopicRow {
  id: string;
  forum_id: string;
  author_user_id: string;
  author_name: string;
  title: string;
  body: string;
  pinned: boolean;
  locked: boolean;
  hidden: boolean;
  reply_count: number;
  created_at: Date;
  updated_at: Date;
}

interface PostRow {
  id: string;
  topic_id: string;
  parent_post_id: string | null;
  author_user_id: string;
  author_name: string;
  body: string;
  hidden: boolean;
  created_at: Date;
}

function canModerateCourse(permissions: readonly string[]): boolean {
  return permissions.includes('course:structure') || permissions.includes('announcement:manage');
}

function projectForum(row: ForumRow) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    kind: row.kind,
    topicCount: Number(row.topic_count ?? 0),
    createdAt: row.created_at.toISOString(),
  };
}

function projectTopic(row: TopicRow) {
  return {
    id: row.id,
    forumId: row.forum_id,
    authorId: row.author_user_id,
    authorName: row.author_name,
    title: row.title,
    body: row.body,
    pinned: row.pinned,
    locked: row.locked,
    hidden: row.hidden,
    replyCount: Number(row.reply_count ?? 0),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function projectPost(row: PostRow) {
  return {
    id: row.id,
    topicId: row.topic_id,
    parentPostId: row.parent_post_id,
    authorId: row.author_user_id,
    authorName: row.author_name,
    body: row.body,
    hidden: row.hidden,
    createdAt: row.created_at.toISOString(),
  };
}

@Injectable()
export class ForumsService {
  constructor(
    private readonly courses: CoursesService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  listForums(token: string, courseId: string) {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, _user, course) => {
      const moderator = canModerateCourse(course.permissions);
      const rows = (
        await client.query<ForumRow>(
          `SELECT f.id, f.title, f.description, f.kind, f.created_at,
                  (SELECT count(*)::int FROM auluniva.forum_topics t
                   WHERE t.institution_id=f.institution_id AND t.course_id=f.course_id AND t.forum_id=f.id
                     AND ($3::boolean OR NOT t.hidden)) AS topic_count
           FROM auluniva.course_forums f
           WHERE f.institution_id=$1 AND f.course_id=$2
           ORDER BY CASE WHEN f.kind='announcements' THEN 0 ELSE 1 END, f.created_at ASC`,
          [institution, courseId, moderator],
        )
      ).rows;
      return {
        canModerate: moderator,
        forums: rows.map(projectForum),
      };
    });
  }

  createForum(token: string, courseId: string, raw: unknown) {
    if (!raw || typeof raw !== 'object') {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Datos del foro inválidos.' });
    }
    const body = raw as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 160) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'El título del foro es obligatorio.' });
    }
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
    const kind: ForumKind = body.kind === 'announcements' ? 'announcements' : 'discussion';

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user, course) => {
      if (!canModerateCourse(course.permissions)) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'Solo los docentes pueden crear foros en el curso.',
        });
      }
      const inserted = await client.query<ForumRow>(
        `INSERT INTO auluniva.course_forums (
           institution_id, course_id, title, description, kind, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id, title, description, kind, 0::int AS topic_count, created_at`,
        [institution, courseId, title, description, kind, user],
      );
      return projectForum(inserted.rows[0]);
    });
  }

  listTopics(token: string, courseId: string, forumId: string) {
    if (!UUID_RE.test(forumId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador de foro inválido.' });
    }
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, _user, course) => {
      const moderator = canModerateCourse(course.permissions);
      const forumRes = await client.query<ForumRow>(
        `SELECT id, title, description, kind, 0::int AS topic_count, created_at
         FROM auluniva.course_forums
         WHERE institution_id=$1 AND course_id=$2 AND id=$3`,
        [institution, courseId, forumId],
      );
      if (!forumRes.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Foro no encontrado.' });
      }
      const forum = forumRes.rows[0];
      const topics = (
        await client.query<TopicRow>(
          `SELECT t.id, t.forum_id, t.author_user_id, u.name AS author_name,
                  t.title, t.body, t.pinned, t.locked, t.hidden, t.created_at, t.updated_at,
                  (SELECT count(*)::int FROM auluniva.forum_posts p
                   WHERE p.institution_id=t.institution_id AND p.course_id=t.course_id
                     AND p.forum_id=t.forum_id AND p.topic_id=t.id
                     AND ($4::boolean OR NOT p.hidden)) AS reply_count
           FROM auluniva.forum_topics t
           JOIN auluniva.users u ON u.id = t.author_user_id
           WHERE t.institution_id=$1 AND t.course_id=$2 AND t.forum_id=$3
             AND ($4::boolean OR NOT t.hidden)
           ORDER BY t.pinned DESC, t.created_at DESC`,
          [institution, courseId, forumId, moderator],
        )
      ).rows;

      return {
        forum: projectForum({ ...forum, topic_count: topics.length }),
        canModerate: moderator,
        canPost: forum.kind === 'discussion' || moderator,
        topics: topics.map(projectTopic),
      };
    });
  }

  createTopic(token: string, courseId: string, forumId: string, raw: unknown) {
    if (!UUID_RE.test(forumId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador de foro inválido.' });
    }
    if (!raw || typeof raw !== 'object') {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Datos del tema inválidos.' });
    }
    const body = raw as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.body === 'string' ? body.body.trim() : '';
    if (!title || title.length > 200 || !content || content.length > 8000) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message: 'Completa el título y el mensaje del tema.',
      });
    }

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user, course) => {
      const moderator = canModerateCourse(course.permissions);
      const forumRes = await client.query<{ id: string; kind: ForumKind }>(
        `SELECT id, kind FROM auluniva.course_forums
         WHERE institution_id=$1 AND course_id=$2 AND id=$3`,
        [institution, courseId, forumId],
      );
      if (!forumRes.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Foro no encontrado.' });
      }
      if (forumRes.rows[0].kind === 'announcements' && !moderator) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'El foro de anuncios es de solo lectura para estudiantes.',
        });
      }

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO auluniva.forum_topics (
           institution_id, course_id, forum_id, author_user_id, title, body
         ) VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id`,
        [institution, courseId, forumId, user, title, content],
      );
      const row = (
        await client.query<TopicRow>(
          `SELECT t.id, t.forum_id, t.author_user_id, u.name AS author_name,
                  t.title, t.body, t.pinned, t.locked, t.hidden, 0::int AS reply_count,
                  t.created_at, t.updated_at
           FROM auluniva.forum_topics t
           JOIN auluniva.users u ON u.id = t.author_user_id
           WHERE t.id=$1`,
          [inserted.rows[0].id],
        )
      ).rows[0];
      return projectTopic(row);
    });
  }

  getTopic(token: string, courseId: string, forumId: string, topicId: string) {
    if (!UUID_RE.test(forumId) || !UUID_RE.test(topicId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, _user, course) => {
      const moderator = canModerateCourse(course.permissions);
      const forumRes = await client.query<ForumRow>(
        `SELECT id, title, description, kind, 0::int AS topic_count, created_at
         FROM auluniva.course_forums
         WHERE institution_id=$1 AND course_id=$2 AND id=$3`,
        [institution, courseId, forumId],
      );
      if (!forumRes.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Foro no encontrado.' });
      }
      const forum = forumRes.rows[0];
      const topicRes = await client.query<TopicRow>(
        `SELECT t.id, t.forum_id, t.author_user_id, u.name AS author_name,
                t.title, t.body, t.pinned, t.locked, t.hidden, 0::int AS reply_count,
                t.created_at, t.updated_at
         FROM auluniva.forum_topics t
         JOIN auluniva.users u ON u.id = t.author_user_id
         WHERE t.institution_id=$1 AND t.course_id=$2 AND t.forum_id=$3 AND t.id=$4`,
        [institution, courseId, forumId, topicId],
      );
      if (!topicRes.rowCount || (topicRes.rows[0].hidden && !moderator)) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Tema no encontrado.' });
      }
      const topic = topicRes.rows[0];
      const posts = (
        await client.query<PostRow>(
          `SELECT p.id, p.topic_id, p.parent_post_id, p.author_user_id, u.name AS author_name,
                  p.body, p.hidden, p.created_at
           FROM auluniva.forum_posts p
           JOIN auluniva.users u ON u.id = p.author_user_id
           WHERE p.institution_id=$1 AND p.course_id=$2 AND p.forum_id=$3 AND p.topic_id=$4
             AND ($5::boolean OR NOT p.hidden)
           ORDER BY p.created_at ASC`,
          [institution, courseId, forumId, topicId, moderator],
        )
      ).rows;

      return {
        forum: projectForum(forum),
        topic: projectTopic({ ...topic, reply_count: posts.length }),
        canModerate: moderator,
        canReply: !topic.locked && (forum.kind === 'discussion' || moderator),
        posts: posts.map(projectPost),
      };
    });
  }

  createPost(token: string, courseId: string, forumId: string, topicId: string, raw: unknown) {
    if (!UUID_RE.test(forumId) || !UUID_RE.test(topicId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    if (!raw || typeof raw !== 'object') {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Respuesta inválida.' });
    }
    const body = raw as Record<string, unknown>;
    const content = typeof body.body === 'string' ? body.body.trim() : '';
    if (!content || content.length > 6000) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Escribe una respuesta.' });
    }
    const parentPostId =
      typeof body.parentPostId === 'string' && UUID_RE.test(body.parentPostId)
        ? body.parentPostId.toLowerCase()
        : null;

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user, course) => {
      const moderator = canModerateCourse(course.permissions);
      const topicRes = await client.query<{
        id: string;
        title: string;
        author_user_id: string;
        locked: boolean;
        hidden: boolean;
        kind: ForumKind;
      }>(
        `SELECT t.id, t.title, t.author_user_id, t.locked, t.hidden, f.kind
         FROM auluniva.forum_topics t
         JOIN auluniva.course_forums f
           ON (f.institution_id, f.course_id, f.id) = (t.institution_id, t.course_id, t.forum_id)
         WHERE t.institution_id=$1 AND t.course_id=$2 AND t.forum_id=$3 AND t.id=$4`,
        [institution, courseId, forumId, topicId],
      );
      if (!topicRes.rowCount || (topicRes.rows[0].hidden && !moderator)) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Tema no encontrado.' });
      }
      const topic = topicRes.rows[0];
      if (topic.locked) {
        throw new ForbiddenException({
          errorCode: 'TOPIC_LOCKED',
          message: 'Este tema está cerrado y no admite nuevas respuestas.',
        });
      }
      if (topic.kind === 'announcements' && !moderator) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'El foro de anuncios es de solo lectura para estudiantes.',
        });
      }

      let parentAuthorId: string | null = null;
      if (parentPostId) {
        const parentRes = await client.query<{ id: string; author_user_id: string }>(
          `SELECT id, author_user_id FROM auluniva.forum_posts
           WHERE institution_id=$1 AND course_id=$2 AND forum_id=$3 AND topic_id=$4 AND id=$5`,
          [institution, courseId, forumId, topicId, parentPostId],
        );
        if (!parentRes.rowCount) {
          throw new BadRequestException({
            errorCode: 'INVALID_PARENT_POST',
            message: 'La respuesta padre no pertenece a este tema.',
          });
        }
        parentAuthorId = parentRes.rows[0].author_user_id;
      }

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO auluniva.forum_posts (
           institution_id, course_id, forum_id, topic_id, parent_post_id, author_user_id, body
         ) VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING id`,
        [institution, courseId, forumId, topicId, parentPostId, user, content],
      );
      await client.query(
        `UPDATE auluniva.forum_topics SET updated_at=clock_timestamp()
         WHERE institution_id=$1 AND course_id=$2 AND forum_id=$3 AND id=$4`,
        [institution, courseId, forumId, topicId],
      );

      if (this.notifications) {
        const recipients = [topic.author_user_id, ...(parentAuthorId ? [parentAuthorId] : [])]
          .filter((id) => id !== user);
        if (recipients.length > 0) {
          await this.notifications.notifyInTx(client, {
            institutionId: institution,
            userIds: recipients,
            kind: 'forum_reply',
            title: `Nueva respuesta en: ${topic.title}`,
            body: content.slice(0, 140),
            href: `/aula/cursos/${courseId}`,
          });
        }
      }
      const row = (
        await client.query<PostRow>(
          `SELECT p.id, p.topic_id, p.parent_post_id, p.author_user_id, u.name AS author_name,
                  p.body, p.hidden, p.created_at
           FROM auluniva.forum_posts p
           JOIN auluniva.users u ON u.id = p.author_user_id
           WHERE p.id=$1`,
          [inserted.rows[0].id],
        )
      ).rows[0];
      return projectPost(row);
    });
  }

  moderateTopic(token: string, courseId: string, forumId: string, topicId: string, raw: unknown) {
    if (!UUID_RE.test(forumId) || !UUID_RE.test(topicId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    if (!raw || typeof raw !== 'object') {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Cambios inválidos.' });
    }
    const body = raw as Record<string, unknown>;
    const pinned = typeof body.pinned === 'boolean' ? body.pinned : null;
    const locked = typeof body.locked === 'boolean' ? body.locked : null;
    const hidden = typeof body.hidden === 'boolean' ? body.hidden : null;
    if (pinned === null && locked === null && hidden === null) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Indica qué moderar.' });
    }

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, _user, course) => {
      if (!canModerateCourse(course.permissions)) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'Solo los docentes pueden moderar temas del foro.',
        });
      }
      const res = await client.query<{ pinned: boolean; locked: boolean; hidden: boolean }>(
        `UPDATE auluniva.forum_topics
         SET pinned = COALESCE($5::boolean, pinned),
             locked = COALESCE($6::boolean, locked),
             hidden = COALESCE($7::boolean, hidden),
             updated_at = clock_timestamp()
         WHERE institution_id=$1 AND course_id=$2 AND forum_id=$3 AND id=$4
         RETURNING pinned, locked, hidden`,
        [institution, courseId, forumId, topicId, pinned, locked, hidden],
      );
      if (!res.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Tema no encontrado.' });
      }
      return { id: topicId, ...res.rows[0] };
    });
  }

  moderatePost(
    token: string,
    courseId: string,
    forumId: string,
    topicId: string,
    postId: string,
    raw: unknown,
  ) {
    if (!UUID_RE.test(forumId) || !UUID_RE.test(topicId) || !UUID_RE.test(postId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    const hidden =
      raw && typeof raw === 'object' && typeof (raw as Record<string, unknown>).hidden === 'boolean'
        ? ((raw as Record<string, unknown>).hidden as boolean)
        : null;
    if (hidden === null) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Estado de visibilidad inválido.' });
    }

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, _user, course) => {
      if (!canModerateCourse(course.permissions)) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'Solo los docentes pueden moderar respuestas del foro.',
        });
      }
      const res = await client.query<{ hidden: boolean }>(
        `UPDATE auluniva.forum_posts
         SET hidden = $6::boolean
         WHERE institution_id=$1 AND course_id=$2 AND forum_id=$3 AND topic_id=$4 AND id=$5
         RETURNING hidden`,
        [institution, courseId, forumId, topicId, postId, hidden],
      );
      if (!res.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Respuesta no encontrada.' });
      }
      return { id: postId, hidden: res.rows[0].hidden };
    });
  }
}
