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
import type {
  PeriodInput,
  PeriodUpdate,
  GroupInput,
  GroupUpdate,
  ReferenceKind,
} from './academics.input.js';
interface PeriodRow {
  id: string;
  name: string;
  code: string;
  starts_on: string | null;
  ends_on: string | null;
  active: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}
interface GroupRow {
  id: string;
  name: string;
  code: string;
  subject_id: string;
  subject_name: string;
  subject_code: string;
  period_id: string | null;
  period_name: string | null;
  period_code: string | null;
  course_id: string | null;
  course_name: string | null;
  course_code: string | null;
  active: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}
const periodColumns =
  'id,name,code,starts_on::text,ends_on::text,active,version,created_at,updated_at';
const periodProject = (r: PeriodRow) => ({
  id: r.id,
  name: r.name,
  code: r.code,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  active: r.active,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});
const periodSnapshot = (r: PeriodRow) => ({
  name: r.name,
  code: r.code,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  active: r.active,
  version: r.version,
});
const groupSelect = `SELECT g.*,s.name AS subject_name,s.code AS subject_code,p.name AS period_name,p.code AS period_code,c.name AS course_name,c.code AS course_code
  FROM auluniva.teaching_groups g JOIN auluniva.subjects s ON (s.institution_id,s.id)=(g.institution_id,g.subject_id)
  LEFT JOIN auluniva.academic_periods p ON (p.institution_id,p.id)=(g.institution_id,g.period_id)
  LEFT JOIN auluniva.courses c ON (c.institution_id,c.id)=(g.institution_id,g.course_id)`;
const groupProject = (r: GroupRow) => ({
  id: r.id,
  name: r.name,
  code: r.code,
  subject: { id: r.subject_id, name: r.subject_name, code: r.subject_code },
  period: r.period_id ? { id: r.period_id, name: r.period_name!, code: r.period_code! } : null,
  course: r.course_id ? { id: r.course_id, name: r.course_name!, code: r.course_code! } : null,
  active: r.active,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});
const groupSnapshot = (r: GroupRow) => ({
  name: r.name,
  code: r.code,
  subjectId: r.subject_id,
  periodId: r.period_id,
  courseId: r.course_id,
  active: r.active,
  version: r.version,
});
const absent = () =>
  new NotFoundException({
    errorCode: 'ACADEMIC_NOT_FOUND',
    message: 'El registro o la referencia no están disponibles.',
  });
const conflict = () =>
  new ConflictException({
    errorCode: 'ACADEMIC_CONFLICT',
    message: 'El registro cambió. Vuelve a consultar.',
  });
@Injectable()
export class AcademicsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (e && typeof e === 'object' && 'code' in e && e.code === '23505')
        throw new ConflictException({
          errorCode: 'ACADEMIC_DUPLICATE_CODE',
          message: 'Ya existe un registro con ese código.',
        });
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación.',
      });
    }
  }
  private async authorized<T>(
    token: string,
    permission: Permission,
    write: boolean,
    work: (client: PoolClient, institution: string, actor: string) => Promise<T>,
  ) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const first = await this.identity.readSession(token, client);
        await client.query(
          `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
          [first.institution.id],
        );
        const live = await this.identity.readSession(token, client);
        if (live.role !== 'administrator' || !live.permissions.includes(permission))
          throw new ForbiddenException();
        return work(client, live.institution.id, live.user.id);
      }),
    );
  }
  private async period(client: PoolClient, institution: string, id: string) {
    const r = (
      await client.query<PeriodRow>(
        `SELECT ${periodColumns} FROM auluniva.academic_periods WHERE institution_id=$1 AND id=$2`,
        [institution, id],
      )
    ).rows[0];
    if (!r) throw absent();
    return r;
  }
  private async group(client: PoolClient, institution: string, id: string) {
    const r = (
      await client.query<GroupRow>(groupSelect + ' WHERE g.institution_id=$1 AND g.id=$2', [
        institution,
        id,
      ])
    ).rows[0];
    if (!r) throw absent();
    return r;
  }
  private async event(
    client: PoolClient,
    institution: string,
    actor: string,
    type: 'period' | 'group',
    id: string,
    action: 'created' | 'updated',
    changes: object,
  ) {
    await client.query(
      `INSERT INTO auluniva.academic_events(institution_id,actor_user_id,${type === 'period' ? 'period_id' : 'group_id'},action,changes) VALUES($1,$2,$3,$4,$5::jsonb)`,
      [institution, actor, id, type + '.' + action, JSON.stringify(changes)],
    );
  }
  listPeriods(token: string, after: string | null) {
    return this.authorized(token, 'period:read', false, async (client, institution) => {
      const rows = (
        await client.query<PeriodRow>(
          `SELECT ${periodColumns} FROM auluniva.academic_periods WHERE institution_id=$1 AND ($2::uuid IS NULL OR id>$2) ORDER BY id LIMIT 21`,
          [institution, after],
        )
      ).rows;
      return {
        periods: rows.slice(0, 20).map(periodProject),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  readPeriod(token: string, id: string) {
    return this.authorized(token, 'period:read', false, async (c, i) => ({
      period: periodProject(await this.period(c, i, id)),
    }));
  }
  createPeriod(token: string, input: PeriodInput) {
    return this.authorized(token, 'period:manage', true, async (c, i, a) => {
      const row = (
        await c.query<PeriodRow>(
          `INSERT INTO auluniva.academic_periods(institution_id,name,code,starts_on,ends_on) VALUES($1,$2,$3,$4,$5) RETURNING ${periodColumns}`,
          [i, input.name, input.code, input.startsOn, input.endsOn],
        )
      ).rows[0];
      await this.event(c, i, a, 'period', row.id, 'created', { after: periodSnapshot(row) });
      return { period: periodProject(row) };
    });
  }
  updatePeriod(token: string, id: string, input: PeriodUpdate) {
    return this.authorized(token, 'period:manage', true, async (c, i, a) => {
      const before = await this.period(c, i, id);
      if (before.version !== input.version) throw conflict();
      const row = (
        await c.query<PeriodRow>(
          `UPDATE auluniva.academic_periods SET name=$3,code=$4,starts_on=$5,ends_on=$6,active=$7,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2 RETURNING ${periodColumns}`,
          [i, id, input.name, input.code, input.startsOn, input.endsOn, input.active],
        )
      ).rows[0];
      await this.event(c, i, a, 'period', id, 'updated', {
        before: periodSnapshot(before),
        after: periodSnapshot(row),
      });
      return { period: periodProject(row) };
    });
  }
  listGroups(token: string, after: string | null) {
    return this.authorized(token, 'offering:read', false, async (c, i) => {
      const rows = (
        await c.query<GroupRow>(
          groupSelect +
            ' WHERE g.institution_id=$1 AND ($2::uuid IS NULL OR g.id>$2) ORDER BY g.id LIMIT 21',
          [i, after],
        )
      ).rows;
      return {
        groups: rows.slice(0, 20).map(groupProject),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  readGroup(token: string, id: string) {
    return this.authorized(token, 'offering:read', false, async (c, i) => ({
      group: groupProject(await this.group(c, i, id)),
    }));
  }
  private async reference(
    c: PoolClient,
    i: string,
    kind: ReferenceKind,
    id: string,
    active: boolean,
  ) {
    const table = { subjects: 'subjects', periods: 'academic_periods', courses: 'courses' }[kind];
    const row = (
      await c.query(
        `SELECT id${kind === 'courses' ? '' : ',active'} FROM auluniva.${table} WHERE institution_id=$1 AND id=$2`,
        [i, id],
      )
    ).rows[0];
    if (!row) throw absent();
    if (active && kind !== 'courses' && !row.active)
      throw new ConflictException({
        errorCode: 'ACADEMIC_INACTIVE_REFERENCE',
        message: 'La referencia está inactiva.',
      });
  }
  createGroup(token: string, input: GroupInput) {
    return this.authorized(token, 'offering:manage', true, async (c, i, a) => {
      await this.reference(c, i, 'subjects', input.subjectId, true);
      if (input.periodId) await this.reference(c, i, 'periods', input.periodId, true);
      if (input.courseId) await this.reference(c, i, 'courses', input.courseId, false);
      const id = (
        await c.query<{ id: string }>(
          'INSERT INTO auluniva.teaching_groups(institution_id,name,code,subject_id,period_id,course_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
          [i, input.name, input.code, input.subjectId, input.periodId, input.courseId],
        )
      ).rows[0].id;
      const row = await this.group(c, i, id);
      await this.event(c, i, a, 'group', id, 'created', { after: groupSnapshot(row) });
      return { group: groupProject(row) };
    });
  }
  updateGroup(token: string, id: string, input: GroupUpdate) {
    return this.authorized(token, 'offering:manage', true, async (c, i, a) => {
      const before = await this.group(c, i, id);
      if (before.version !== input.version) throw conflict();
      if (before.course_id !== null && before.course_id !== input.courseId)
        throw new ConflictException({
          errorCode: 'ACADEMIC_LINK_FIXED',
          message: 'El curso ya está vinculado; no se puede sustituir aquí.',
        });
      if (input.courseId) await this.reference(c, i, 'courses', input.courseId, false);
      await c.query(
        'UPDATE auluniva.teaching_groups SET name=$3,code=$4,course_id=$5,active=$6,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
        [i, id, input.name, input.code, input.courseId, input.active],
      );
      const row = await this.group(c, i, id);
      await this.event(c, i, a, 'group', id, 'updated', {
        before: groupSnapshot(before),
        after: groupSnapshot(row),
      });
      return { group: groupProject(row) };
    });
  }
  references(token: string, kind: ReferenceKind, q: string, after: string | null) {
    return this.authorized(token, 'offering:manage', false, async (c, i) => {
      const table = { subjects: 'subjects', periods: 'academic_periods', courses: 'courses' }[kind];
      const rows = (
        await c.query<{ id: string; name: string; code: string }>(
          `SELECT id,name,code FROM auluniva.${table} WHERE institution_id=$1 ${kind === 'courses' ? '' : 'AND active'} AND strpos(lower(name||' '||code),lower($2))>0 AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT 21`,
          [i, q, after],
        )
      ).rows;
      return { options: rows.slice(0, 20), nextCursor: rows.length > 20 ? rows[19].id : null };
    });
  }
}
