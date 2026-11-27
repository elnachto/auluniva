import { Inject, Injectable } from '@nestjs/common';
import { calendarDay } from '@auluniva/scheduling';
import { AGENDA_SOURCE, type AgendaEntry, type AgendaSource } from '../../contracts/agenda-source.js';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';
import { QuizAgendaSource } from '../quizzes/quiz-agenda.source.js';

interface StaffCalendarRow {
  id: string;
  source: 'assignment' | 'quiz';
  title: string;
  course_id: string;
  course_name: string;
  due_date: string | null;
  at: Date | null;
  time_zone: string | null;
}

@Injectable()
export class CalendarService {
  constructor(
    @Inject(AGENDA_SOURCE) private readonly assignmentAgenda: AgendaSource,
    private readonly quizAgenda: QuizAgendaSource,
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}

  async listEvents(token: string, options?: { courseId?: string; limit?: number }): Promise<{
    events: AgendaEntry[];
    courses: { id: string; name: string }[];
  }> {
    const limit = options?.limit && Number.isInteger(options.limit) ? Math.max(1, Math.min(200, options.limit)) : 100;
    const courseFilter =
      options?.courseId && /^[a-f0-9-]{36}$/i.test(options.courseId) ? options.courseId.toLowerCase() : null;

    const session = await this.database.transaction((client) => this.identity.readSession(token, client));

    let combined: AgendaEntry[];
    if (session.role === 'student') {
      const [assignments, quizzes] = await Promise.all([
        this.assignmentAgenda.upcoming(token, limit),
        this.quizAgenda.upcoming(token, limit),
      ]);
      combined = [...assignments, ...quizzes];
    } else {
      const admin = session.role === 'administrator';
      const rows = await this.database.transaction(async (client) => {
        const grant = `EXISTS(SELECT 1 FROM auluniva.teaching_grants g JOIN auluniva.teaching_accounts a ON (a.institution_id,a.id)=(g.institution_id,g.account_id) JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE g.institution_id=c.institution_id AND g.course_id=c.id AND a.user_id=$2 AND g.active AND a.active AND t.active AND 'course:read'=ANY(g.capabilities))`;
        const res = await client.query<StaffCalendarRow>(
          `SELECT a.id, 'assignment'::text AS source, a.title, c.id AS course_id, c.name AS course_name,
             a.due_date::text AS due_date, COALESCE(a.due_at, a.cutoff_at) AS at, a.time_zone
           FROM auluniva.courses c
           JOIN auluniva.course_assignments a ON (a.institution_id, a.course_id) = (c.institution_id, c.id)
           WHERE c.institution_id=$1 AND ($3::boolean OR ${grant})
             AND (a.due_date IS NOT NULL OR a.due_at IS NOT NULL OR a.cutoff_at IS NOT NULL)
           UNION ALL
           SELECT q.id, 'quiz'::text AS source, q.title, c.id AS course_id, c.name AS course_name,
             NULL::text AS due_date, q.close_at AS at, q.time_zone
           FROM auluniva.courses c
           JOIN auluniva.course_quizzes q ON (q.institution_id, q.course_id) = (c.institution_id, c.id)
           WHERE c.institution_id=$1 AND ($3::boolean OR ${grant})
             AND q.close_at IS NOT NULL
           LIMIT $4`,
          [session.institution.id, session.user.id, admin, limit],
        );
        return res.rows;
      });
      combined = rows.map((row) => ({
        id: row.id,
        source: row.source,
        title: row.title,
        courseId: row.course_id,
        courseName: row.course_name,
        dueDate: row.at ? calendarDay(row.at.toISOString(), row.time_zone ?? 'UTC') : row.due_date ?? '',
        at: row.at?.toISOString() ?? null,
        timeZone: row.time_zone,
        kind: row.at ? 'due' : null,
      }));
    }

    combined.sort((a, b) => {
      const keyA = a.at ?? `${a.dueDate}T23:59:59.000Z`;
      const keyB = b.at ?? `${b.dueDate}T23:59:59.000Z`;
      return keyA.localeCompare(keyB) || a.id.localeCompare(b.id);
    });

    const coursesMap = new Map<string, string>();
    for (const item of combined) {
      if (!coursesMap.has(item.courseId)) coursesMap.set(item.courseId, item.courseName);
    }

    const filtered = courseFilter ? combined.filter((e) => e.courseId === courseFilter) : combined;

    return {
      events: filtered.slice(0, limit),
      courses: [...coursesMap.entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }
}
