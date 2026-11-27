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
import {
  scopeSql,
  scopeValues,
  requireUnit,
  type Principal,
} from '../organization/organization.scope.js';
import type { TeacherInput, TeacherUpdate } from './teachers.input.js';
interface Row {
  id: string;
  unit_id: string;
  name: string;
  email: string | null;
  category: string;
  active: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}
const columns =
  't.id,t.unit_id,t.name,t.email,t.category,t.active,t.version,t.created_at,t.updated_at';
const project = (r: Row) => ({
  id: r.id,
  unitId: r.unit_id,
  name: r.name,
  email: r.email,
  category: r.category,
  active: r.active,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});
// El historial identifica cambios de datos sin duplicar nombre ni correo personal.
const changes = (a: Row, b: Row) => ({
  fields: ['name', 'email', 'category', 'active'].filter(
    (key) => a[key as keyof Row] !== b[key as keyof Row],
  ),
  before: { active: a.active, version: a.version },
  after: { active: b.active, version: b.version },
});
const absent = () =>
  new NotFoundException({
    errorCode: 'TEACHER_NOT_FOUND',
    message: 'El registro docente no está disponible.',
  });
@Injectable()
export class TeachersService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación. Vuelve a consultar.',
      });
    }
  }
  private async authorize(token: string, client: PoolClient, write: boolean) {
    const first = await this.identity.readSession(token, client);
    await client.query(
      `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
      [first.institution.id],
    );
    const live = await this.identity.readSession(token, client);
    if (!live.permissions.includes(write ? 'teacher:manage' : 'teacher:read'))
      throw new ForbiddenException('No tienes permiso para consultar o gestionar docentes.');
    return live;
  }
  private async row(client: PoolClient, session: Principal, id: string, permission: string) {
    const r = (
      await client.query<Row>(
        `${scopeSql} SELECT ${columns} FROM auluniva.teachers t WHERE t.institution_id=$1 AND t.id=$5 AND t.unit_id IN (SELECT id FROM allowed)`,
        [...scopeValues(session, permission), id],
      )
    ).rows[0];
    if (!r) throw absent();
    return r;
  }
  list(token: string, unitId: string, after: string | null) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, false);
        await requireUnit(client, session, unitId, 'teacher:read');
        const rows = (
          await client.query<Row>(
            `SELECT ${columns} FROM auluniva.teachers t WHERE t.institution_id=$1 AND t.unit_id=$2 AND ($3::uuid IS NULL OR t.id>$3) ORDER BY t.id LIMIT 21`,
            [session.institution.id, unitId, after],
          )
        ).rows;
        const teachers = rows.slice(0, 20).map(project);
        return { teachers, nextCursor: rows.length > 20 ? teachers.at(-1)!.id : null };
      }),
    );
  }
  read(token: string, id: string) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, false);
        return { teacher: project(await this.row(client, session, id, 'teacher:read')) };
      }),
    );
  }
  create(token: string, input: TeacherInput) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, true);
        await requireUnit(client, session, input.unitId, 'teacher:manage');
        const r = (
          await client.query<Row>(
            `INSERT INTO auluniva.teachers AS t(institution_id,unit_id,name,email,category) VALUES ($1,$2,$3,$4,$5) RETURNING ${columns}`,
            [session.institution.id, input.unitId, input.name, input.email, input.category],
          )
        ).rows[0];
        await client.query(
          "INSERT INTO auluniva.teacher_events(institution_id,teacher_id,actor_user_id,action,changes) VALUES($1,$2,$3,'teacher.created',$4::jsonb)",
          [
            session.institution.id,
            r.id,
            session.user.id,
            JSON.stringify({ after: { active: true, version: 1 } }),
          ],
        );
        return { teacher: project(r) };
      }),
    );
  }
  update(token: string, id: string, input: TeacherUpdate) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, true);
        const before = await this.row(client, session, id, 'teacher:manage');
        if (before.version !== input.version)
          throw new ConflictException({
            errorCode: 'TEACHER_CONFLICT',
            message: 'El registro cambió. Vuelve a consultarlo.',
          });
        const r = (
          await client.query<Row>(
            `UPDATE auluniva.teachers AS t SET name=$3,email=$4,category=$5,active=$6,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2 RETURNING ${columns}`,
            [session.institution.id, id, input.name, input.email, input.category, input.active],
          )
        ).rows[0];
        await client.query(
          "INSERT INTO auluniva.teacher_events(institution_id,teacher_id,actor_user_id,action,changes) VALUES($1,$2,$3,'teacher.updated',$4::jsonb)",
          [session.institution.id, id, session.user.id, JSON.stringify(changes(before, r))],
        );
        if (!input.active) {
          await client.query(
            `UPDATE auluniva.teaching_invitations i SET expires_at=now() FROM auluniva.teaching_accounts a WHERE (a.institution_id,a.id)=(i.institution_id,i.account_id) AND a.institution_id=$1 AND a.teacher_id=$2 AND i.consumed_at IS NULL`,
            [session.institution.id, id],
          );
          await client.query(
            `UPDATE auluniva.password_resets p SET revoked_at=now() FROM auluniva.teaching_accounts a WHERE (a.institution_id,a.user_id)=(p.institution_id,p.user_id) AND a.institution_id=$1 AND a.teacher_id=$2 AND p.consumed_at IS NULL AND p.revoked_at IS NULL`,
            [session.institution.id, id],
          );
          await client.query(
            `DELETE FROM auluniva.sessions s WHERE s.institution_id=$1 AND s.user_id IN(SELECT user_id FROM auluniva.teaching_accounts WHERE institution_id=$1 AND teacher_id=$2) AND NOT EXISTS(SELECT 1 FROM auluniva.responsibilities r WHERE r.institution_id=s.institution_id AND r.user_id=s.user_id AND r.active) AND NOT EXISTS(SELECT 1 FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=s.institution_id AND a.user_id=s.user_id AND a.active AND t.active)`,
            [session.institution.id, id],
          );
        }
        return { teacher: project(r) };
      }),
    );
  }
}
