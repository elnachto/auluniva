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
import type { SubjectInput, SubjectUpdate } from './subjects.input.js';
interface Row {
  id: string;
  name: string;
  code: string;
  description: string;
  active: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}
const columns = 'id,name,code,description,active,version,created_at,updated_at';
const project = (r: Row) => ({
  id: r.id,
  name: r.name,
  code: r.code,
  description: r.description,
  active: r.active,
  version: r.version,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});
const snapshot = (r: Row) => ({
  name: r.name,
  code: r.code,
  description: r.description,
  active: r.active,
  version: r.version,
});
const absent = () =>
  new NotFoundException({
    errorCode: 'SUBJECT_NOT_FOUND',
    message: 'La asignatura no está disponible.',
  });
@Injectable()
export class SubjectsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505')
        throw new ConflictException({
          errorCode: 'SUBJECT_DUPLICATE_CODE',
          message: 'Ya existe una asignatura con ese código.',
        });
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación. Vuelve a consultar.',
      });
    }
  }
  private async authorize(
    token: string,
    client: PoolClient,
    permission: 'subject:read' | 'subject:create' | 'subject:update',
  ) {
    const first = await this.identity.readSession(token, client);
    await client.query(
      `SELECT ${permission === 'subject:read' ? 'pg_advisory_xact_lock_shared' : 'pg_advisory_xact_lock'}(hashtextextended($1::text,1791673200))`,
      [first.institution.id],
    );
    const live = await this.identity.readSession(token, client);
    // El catálogo institucional no hereda autoridad de gestionar docentes o áreas.
    if (live.role !== 'administrator' || !live.permissions.includes(permission))
      throw new ForbiddenException();
    return live;
  }
  private async row(client: PoolClient, institution: string, id: string) {
    const row = (
      await client.query<Row>(
        `SELECT ${columns} FROM auluniva.subjects WHERE institution_id=$1 AND id=$2`,
        [institution, id],
      )
    ).rows[0];
    if (!row) throw absent();
    return row;
  }
  list(token: string, after: string | null) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, 'subject:read');
        const rows = (
          await client.query<Row>(
            `SELECT ${columns} FROM auluniva.subjects WHERE institution_id=$1 AND ($2::uuid IS NULL OR id>$2) ORDER BY id LIMIT 21`,
            [session.institution.id, after],
          )
        ).rows;
        const subjects = rows.slice(0, 20).map(project);
        return { subjects, nextCursor: rows.length > 20 ? subjects.at(-1)!.id : null };
      }),
    );
  }
  read(token: string, id: string) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, 'subject:read');
        return { subject: project(await this.row(client, session.institution.id, id)) };
      }),
    );
  }
  create(token: string, input: SubjectInput) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, 'subject:create');
        const saved = (
          await client.query<Row>(
            `INSERT INTO auluniva.subjects(institution_id,name,code,description) VALUES($1,$2,$3,$4) RETURNING ${columns}`,
            [session.institution.id, input.name, input.code, input.description],
          )
        ).rows[0];
        await client.query(
          "INSERT INTO auluniva.subject_events(institution_id,subject_id,actor_user_id,action,changes) VALUES($1,$2,$3,'subject.created',$4::jsonb)",
          [
            session.institution.id,
            saved.id,
            session.user.id,
            JSON.stringify({ after: snapshot(saved) }),
          ],
        );
        return { subject: project(saved) };
      }),
    );
  }
  update(token: string, id: string, input: SubjectUpdate) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, 'subject:update');
        const before = await this.row(client, session.institution.id, id);
        if (before.version !== input.version)
          throw new ConflictException({
            errorCode: 'SUBJECT_CONFLICT',
            message: 'La asignatura cambió. Vuelve a consultarla.',
          });
        const saved = (
          await client.query<Row>(
            `UPDATE auluniva.subjects SET name=$3,code=$4,description=$5,active=$6,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2 RETURNING ${columns}`,
            [session.institution.id, id, input.name, input.code, input.description, input.active],
          )
        ).rows[0];
        await client.query(
          "INSERT INTO auluniva.subject_events(institution_id,subject_id,actor_user_id,action,changes) VALUES($1,$2,$3,'subject.updated',$4::jsonb)",
          [
            session.institution.id,
            id,
            session.user.id,
            JSON.stringify({ before: snapshot(before), after: snapshot(saved) }),
          ],
        );
        return { subject: project(saved) };
      }),
    );
  }
  batch(token: string, input: { rows: SubjectInput[]; dryRun: boolean }) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, 'subject:create');
        const i = session.institution.id;
        const existing = new Set(
          (
            await client.query<{ code: string }>(
              'SELECT code FROM auluniva.subjects WHERE institution_id=$1 AND code=ANY($2::text[])',
              [i, input.rows.map((r) => r.code)],
            )
          ).rows.map((r) => r.code),
        );
        const seen = new Set<string>();
        const results = [];
        for (const [index, row] of input.rows.entries()) {
          const issue = existing.has(row.code) ? 'exists' : seen.has(row.code) ? 'duplicate' : null;
          seen.add(row.code);
          if (issue || input.dryRun) {
            results.push({ index, code: row.code, name: row.name, issue, subject: null });
            continue;
          }
          const saved = (
            await client.query<Row>(
              `INSERT INTO auluniva.subjects(institution_id,name,code,description) VALUES($1,$2,$3,$4) RETURNING ${columns}`,
              [i, row.name, row.code, row.description],
            )
          ).rows[0];
          await client.query(
            "INSERT INTO auluniva.subject_events(institution_id,subject_id,actor_user_id,action,changes) VALUES($1,$2,$3,'subject.created',$4::jsonb)",
            [
              i,
              saved.id,
              session.user.id,
              JSON.stringify({ after: snapshot(saved), source: 'batch' }),
            ],
          );
          results.push({ index, code: row.code, name: row.name, issue, subject: project(saved) });
        }
        return {
          dryRun: input.dryRun,
          ready: results.filter((r) => !r.issue).length,
          results,
        };
      }),
    );
  }
}
