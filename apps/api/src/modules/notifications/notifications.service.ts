import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export type NotificationKind =
  | 'assignment_new'
  | 'grade_published'
  | 'feedback_received'
  | 'forum_reply'
  | 'deadline_24h';

interface NotificationRow {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  read_at: Date | null;
  created_at: Date;
}

function projectNotification(row: NotificationRow) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    href: row.href,
    readAt: row.read_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
  };
}

@Injectable()
export class NotificationsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}

  async notifyInTx(
    client: PoolClient,
    params: {
      institutionId: string;
      userIds: readonly string[];
      kind: NotificationKind;
      title: string;
      body?: string;
      href?: string;
      dedupeKey?: string | null;
    },
  ): Promise<void> {
    const uniqueUsers = [...new Set(params.userIds.filter((id) => UUID_RE.test(id)))];
    if (uniqueUsers.length === 0) return;
    const title = params.title.trim().slice(0, 200);
    if (!title) return;
    const body = (params.body ?? '').trim().slice(0, 600);
    const href = (params.href ?? '').trim().slice(0, 300);
    const dedupeKey = params.dedupeKey ?? null;

    for (const userId of uniqueUsers) {
      await client.query(
        `INSERT INTO auluniva.notifications (
           institution_id, user_id, kind, title, body, href, dedupe_key
         ) VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (institution_id, user_id, dedupe_key)
         WHERE dedupe_key IS NOT NULL
         DO NOTHING`,
        [params.institutionId, userId, params.kind, title, body, href, dedupeKey],
      );
    }
  }

  async listMine(token: string, limit = 30) {
    const safeLimit = Number.isInteger(limit) ? Math.max(1, Math.min(100, limit)) : 30;
    return this.database.transaction(async (client) => {
      const session = await this.identity.readSession(token, client);

      if (session.role === 'student') {
        await this.syncDeadline24h(client, session.institution.id, session.user.id);
      }

      const [listRes, countRes] = await Promise.all([
        client.query<NotificationRow>(
          `SELECT id, kind, title, body, href, read_at, created_at
           FROM auluniva.notifications
           WHERE institution_id=$1 AND user_id=$2
           ORDER BY created_at DESC
           LIMIT $3`,
          [session.institution.id, session.user.id, safeLimit],
        ),
        client.query<{ unread: number }>(
          `SELECT count(*)::int AS unread
           FROM auluniva.notifications
           WHERE institution_id=$1 AND user_id=$2 AND read_at IS NULL`,
          [session.institution.id, session.user.id],
        ),
      ]);

      return {
        unreadCount: countRes.rows[0]?.unread ?? 0,
        notifications: listRes.rows.map(projectNotification),
      };
    });
  }

  async markRead(token: string, notificationId: string) {
    if (!UUID_RE.test(notificationId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    return this.database.transaction(async (client) => {
      const session = await this.identity.readSession(token, client);
      const res = await client.query<{ read_at: Date }>(
        `UPDATE auluniva.notifications
         SET read_at = COALESCE(read_at, clock_timestamp())
         WHERE institution_id=$1 AND user_id=$2 AND id=$3
         RETURNING read_at`,
        [session.institution.id, session.user.id, notificationId],
      );
      if (!res.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Notificación no encontrada.' });
      }
      return { id: notificationId, readAt: res.rows[0].read_at.toISOString() };
    });
  }

  async markAllRead(token: string) {
    return this.database.transaction(async (client) => {
      const session = await this.identity.readSession(token, client);
      const res = await client.query(
        `UPDATE auluniva.notifications
         SET read_at = clock_timestamp()
         WHERE institution_id=$1 AND user_id=$2 AND read_at IS NULL`,
        [session.institution.id, session.user.id],
      );
      return { updated: res.rowCount ?? 0 };
    });
  }

  private async syncDeadline24h(client: PoolClient, institutionId: string, userId: string) {
    const dueAssignments = (
      await client.query<{ id: string; course_id: string; title: string; course_name: string }>(
        `SELECT a.id, a.course_id, a.title, c.name AS course_name
         FROM auluniva.course_enrollments e
         JOIN auluniva.student_accounts sa
           ON (sa.institution_id, sa.id) = (e.institution_id, e.account_id)
         JOIN auluniva.courses c
           ON (c.institution_id, c.id) = (e.institution_id, e.course_id)
         JOIN auluniva.course_assignments a
           ON (a.institution_id, a.course_id) = (c.institution_id, c.id)
         LEFT JOIN auluniva.assignment_submissions s
           ON (s.institution_id, s.course_id, s.assignment_id, s.account_id)
            = (a.institution_id, a.course_id, a.id, e.account_id)
            AND s.state = 'submitted'
         WHERE e.institution_id=$1 AND sa.user_id=$2 AND e.active AND sa.active
           AND a.state='published' AND s.id IS NULL
           AND COALESCE(a.due_at, a.cutoff_at) BETWEEN now() AND now() + interval '24 hours'`,
        [institutionId, userId],
      )
    ).rows;

    for (const item of dueAssignments) {
      await this.notifyInTx(client, {
        institutionId,
        userIds: [userId],
        kind: 'deadline_24h',
        title: `Entrega en menos de 24 h: ${item.title}`,
        body: item.course_name,
        href: `/aula/cursos/${item.course_id}`,
        dedupeKey: `deadline_24h:assignment:${item.id}`,
      });
    }

    const dueQuizzes = (
      await client.query<{ id: string; course_id: string; title: string; course_name: string }>(
        `SELECT q.id, q.course_id, q.title, c.name AS course_name
         FROM auluniva.course_enrollments e
         JOIN auluniva.student_accounts sa
           ON (sa.institution_id, sa.id) = (e.institution_id, e.account_id)
         JOIN auluniva.courses c
           ON (c.institution_id, c.id) = (e.institution_id, e.course_id)
         JOIN auluniva.course_quizzes q
           ON (q.institution_id, q.course_id) = (c.institution_id, c.id)
         LEFT JOIN auluniva.quiz_attempts qa
           ON (qa.institution_id, qa.course_id, qa.quiz_id, qa.student_user_id)
            = (q.institution_id, q.course_id, q.id, sa.user_id)
            AND qa.state = 'submitted'
         WHERE e.institution_id=$1 AND sa.user_id=$2 AND e.active AND sa.active
           AND q.state='published' AND qa.id IS NULL
           AND q.close_at BETWEEN now() AND now() + interval '24 hours'`,
        [institutionId, userId],
      )
    ).rows;

    for (const item of dueQuizzes) {
      await this.notifyInTx(client, {
        institutionId,
        userIds: [userId],
        kind: 'deadline_24h',
        title: `Cuestionario cierra en menos de 24 h: ${item.title}`,
        body: item.course_name,
        href: `/aula/cursos/${item.course_id}/cuestionarios/${item.id}`,
        dedupeKey: `deadline_24h:quiz:${item.id}`,
      });
    }
  }
}
