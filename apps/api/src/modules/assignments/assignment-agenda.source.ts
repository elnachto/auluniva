import { ForbiddenException, Injectable } from '@nestjs/common';
import { calendarDay } from '@auluniva/scheduling';
import type { AgendaEntry, AgendaSource } from '../../contracts/agenda-source.js';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';

interface AgendaRow {
  id: string;
  title: string;
  course_id: string;
  course_name: string;
  due_date: string;
  next_at: Date | null;
  time_zone: string | null;
  deadline_kind: 'due' | 'cutoff' | null;
}

@Injectable()
export class AssignmentAgendaSource implements AgendaSource {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}

  upcoming(token: string, limit = 20): Promise<AgendaEntry[]> {
    const size = Number.isInteger(limit) ? Math.max(1, Math.min(100, limit)) : 20;
    return this.database.transaction(async (client) => {
      const initial = await this.identity.readSession(token, client);
      await client.query(
        'SELECT pg_advisory_xact_lock_shared(hashtextextended($1::text,1791673200))',
        [initial.institution.id],
      );
      const live = await this.identity.readSession(token, client);
      if (live.role !== 'student' || !live.permissions.includes('course:read'))
        throw new ForbiddenException();
      const result = await client.query<AgendaRow>(
        `
        SELECT a.id,a.title,course.id AS course_id,course.name AS course_name,a.due_date::text,a.time_zone,
          CASE WHEN a.due_at IS NULL THEN NULL WHEN a.due_at>statement_timestamp() THEN a.due_at ELSE a.cutoff_at END AS next_at,
          CASE WHEN a.due_at IS NULL THEN NULL WHEN a.due_at>statement_timestamp() THEN 'due' ELSE 'cutoff' END AS deadline_kind
        FROM auluniva.student_accounts account
        JOIN auluniva.institution_memberships membership ON (membership.institution_id,membership.user_id)=(account.institution_id,account.user_id) AND membership.role='student' AND membership.activated_at IS NOT NULL
        JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id,enrollment.account_id)=(account.institution_id,account.id) AND enrollment.active
        JOIN auluniva.courses course ON (course.institution_id,course.id)=(enrollment.institution_id,enrollment.course_id)
        JOIN auluniva.course_assignments a ON (a.institution_id,a.course_id)=(course.institution_id,course.id)
        LEFT JOIN auluniva.course_units unit ON (unit.institution_id,unit.course_id,unit.id)=(a.institution_id,a.course_id,a.unit_id)
        WHERE account.institution_id=$1 AND account.user_id=$2 AND account.active AND a.state='published'
          AND (a.unit_id IS NULL OR unit.state='published') AND a.accepting_responses
          AND ((a.due_at IS NULL AND a.due_date >= (statement_timestamp() AT TIME ZONE 'UTC')::date)
            OR (a.due_at IS NOT NULL AND a.cutoff_at>statement_timestamp()))
        ORDER BY COALESCE(CASE WHEN a.due_at>statement_timestamp() THEN a.due_at ELSE a.cutoff_at END,a.due_date::timestamp AT TIME ZONE 'UTC'),a.id
        LIMIT $3`,
        [live.institution.id, live.user.id, size],
      );
      return result.rows.map((row) => ({
        id: row.id,
        source: 'assignment',
        title: row.title,
        courseId: row.course_id,
        courseName: row.course_name,
        dueDate: row.next_at
          ? calendarDay(row.next_at.toISOString(), row.time_zone!)
          : row.due_date,
        at: row.next_at?.toISOString() ?? null,
        timeZone: row.time_zone,
        kind: row.deadline_kind,
      }));
    });
  }
}
