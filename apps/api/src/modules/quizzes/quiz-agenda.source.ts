import { ForbiddenException, Injectable } from '@nestjs/common';
import { calendarDay } from '@auluniva/scheduling';
import type { AgendaEntry, AgendaSource } from '../../contracts/agenda-source.js';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';

interface QuizAgendaRow {
  id: string;
  title: string;
  course_id: string;
  course_name: string;
  close_at: Date;
  time_zone: string | null;
}

@Injectable()
export class QuizAgendaSource implements AgendaSource {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}

  upcoming(token: string, limit = 20): Promise<AgendaEntry[]> {
    const size = Number.isInteger(limit) ? Math.max(1, Math.min(100, limit)) : 20;
    return this.database.transaction(async (client) => {
      const live = await this.identity.readSession(token, client);
      if (live.role !== 'student' || !live.permissions.includes('course:read')) {
        throw new ForbiddenException();
      }
      const rows = (
        await client.query<QuizAgendaRow>(
          `SELECT q.id, q.title, c.id AS course_id, c.name AS course_name, q.close_at, q.time_zone
           FROM auluniva.student_accounts account
           JOIN auluniva.institution_memberships membership ON (membership.institution_id, membership.user_id) = (account.institution_id, account.user_id) AND membership.role='student' AND membership.activated_at IS NOT NULL
           JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id, enrollment.account_id) = (account.institution_id, account.id) AND enrollment.active
           JOIN auluniva.courses c ON (c.institution_id, c.id) = (enrollment.institution_id, enrollment.course_id)
           JOIN auluniva.course_quizzes q ON (q.institution_id, q.course_id) = (c.institution_id, c.id)
           LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (q.institution_id, q.course_id, q.unit_id)
           WHERE account.institution_id=$1 AND account.user_id=$2 AND account.active
             AND q.state='published' AND (q.unit_id IS NULL OR u.state='published')
             AND q.close_at IS NOT NULL AND q.close_at > statement_timestamp()
           ORDER BY q.close_at ASC, q.id ASC
           LIMIT $3`,
          [live.institution.id, live.user.id, size],
        )
      ).rows;
      return rows.map((row) => ({
        id: row.id,
        source: 'quiz',
        title: row.title,
        courseId: row.course_id,
        courseName: row.course_name,
        dueDate: calendarDay(row.close_at.toISOString(), row.time_zone ?? 'UTC'),
        at: row.close_at.toISOString(),
        timeZone: row.time_zone ?? 'UTC',
        kind: 'due',
      }));
    });
  }
}
