import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';
import type { UnitInput, UnitUpdateInput } from './organization.input.js';
import { permits } from '../identity/access.policy.js';
import {
  scopeSql,
  scopeValues,
  scopeColumns,
  unitAbsent,
  requireUnit,
  moveAffectsResponsibilities,
} from './organization.scope.js';

interface UnitRow {
  id: string;
  name: string;
  code: string;
  kind: string;
  parent_id: string | null;
  created_at: Date;
  updated_at: Date;
  version: number;
}
const columns = 'id, name, code, kind, parent_id, created_at, updated_at, version';
const project = (row: UnitRow) => ({
  id: row.id,
  name: row.name,
  code: row.code,
  kind: row.kind,
  parentId: row.parent_id,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
  version: row.version,
});
const changes = (row: UnitRow) => ({
  name: row.name,
  code: row.code,
  kind: row.kind,
  version: row.version,
});

@Injectable()
export class OrganizationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}

  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === '23514' &&
        'constraint' in error &&
        ['organization_parent_cycle', 'organizational_units_not_self'].includes(
          String(error.constraint),
        )
      )
        throw new ConflictException({
          errorCode: 'ORGANIZATION_CYCLE',
          message: 'Una parte no puede quedar dentro de sí misma ni de sus descendientes.',
        });
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505')
        throw new ConflictException({
          errorCode: 'DUPLICATE_CODE',
          message: 'Ya existe una unidad con ese código en tu institución.',
        });
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message:
          'No se pudo confirmar la operación. Vuelve a consultar antes de intentarlo otra vez.',
      });
    }
  }

  list(token: string, after: string | null, parent: string | null | undefined = undefined) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.lockedSession(token, client, false);
        if (!session.permissions.includes('organization:read'))
          throw new ForbiddenException('No tienes permiso para consultar.');
        if (parent) await requireUnit(client, session, parent, 'organization:read');
        const result = await client.query<UnitRow>(
          `${scopeSql} SELECT ${scopeColumns} FROM auluniva.organizational_units u WHERE u.institution_id=$1 AND u.id IN (SELECT id FROM allowed) AND ($5::uuid IS NULL OR u.id>$5) AND (NOT $6::boolean OR CASE WHEN $7::uuid IS NULL THEN u.parent_id IS NULL OR u.parent_id NOT IN (SELECT id FROM allowed) ELSE u.parent_id=$7 END) ORDER BY u.id LIMIT 21`,
          [
            ...scopeValues(session, 'organization:read'),
            after,
            parent !== undefined,
            parent ?? null,
          ],
        );
        const units = result.rows.slice(0, 20).map(project);
        return { units, nextCursor: result.rows.length > 20 ? units.at(-1)!.id : null };
      }),
    );
  }

  read(token: string, id: string) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.lockedSession(token, client, false);
        if (!session.permissions.includes('organization:read'))
          throw new ForbiddenException('No tienes permiso para consultar.');
        const result = await client.query<UnitRow>(
          `${scopeSql} SELECT ${scopeColumns} FROM auluniva.organizational_units u WHERE u.institution_id=$1 AND u.id=$5 AND u.id IN (SELECT id FROM allowed)`,
          [...scopeValues(session, 'organization:read'), id],
        );
        if (!result.rows[0]) throw unitAbsent();
        return { unit: project(result.rows[0]) };
      }),
    );
  }

  private async lockedSession(token: string, client: import('pg').PoolClient, write: boolean) {
    const first = await this.identity.readSession(token, client);
    await client.query(
      `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
      [first.institution.id],
    );
    return this.identity.readSession(token, client);
  }

  create(token: string, input: UnitInput) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        // Revalidar en la transacción, también si el servicio se invoca sin controlador.
        const session = await this.lockedSession(token, client, true);
        if (
          !session.permissions.includes('organization:create') ||
          (session.role !== 'administrator' && !input.parentId)
        )
          throw new ForbiddenException('No tienes permiso para crear aquí.');
        if (input.parentId)
          await requireUnit(client, session, input.parentId, 'organization:create');
        const saved = await client.query<UnitRow>(
          `INSERT INTO auluniva.organizational_units (institution_id, name, code, kind, parent_id) VALUES ($1, $2, $3, $4, $5) RETURNING ${columns}`,
          [session.institution.id, input.name, input.code, input.kind, input.parentId ?? null],
        );
        await client.query(
          "INSERT INTO auluniva.organization_events (institution_id, actor_user_id, unit_id, action) VALUES ($1, $2, $3, 'unit.created')",
          [session.institution.id, session.user.id, saved.rows[0].id],
        );
        return { unit: project(saved.rows[0]) };
      }),
    );
  }

  update(token: string, id: string, input: UnitUpdateInput) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.lockedSession(token, client, true);
        await requireUnit(client, session, id, 'organization:update');
        // Bloqueo acotado a la institución: dos ediciones no sobrescriben una versión vieja.
        const current = await client.query<UnitRow>(
          `SELECT ${columns} FROM auluniva.organizational_units WHERE institution_id = $1 AND id = $2 FOR UPDATE`,
          [session.institution.id, id],
        );
        const before = current.rows[0];
        if (!before)
          throw new NotFoundException({
            errorCode: 'NOT_FOUND',
            message: 'La unidad no está disponible.',
          });
        if (before.version !== input.version)
          throw new ConflictException({
            errorCode: 'VERSION_CONFLICT',
            message: 'Esta unidad cambió. Vuelve a consultarla antes de guardar.',
          });
        const parentId = input.parentId === undefined ? before.parent_id : input.parentId;
        if (parentId !== before.parent_id && !permits(session.role, 'organization:reparent'))
          throw new ForbiddenException('No tienes permiso para mover esta parte.');
        if (
          parentId &&
          !(
            await client.query(
              'SELECT id FROM auluniva.organizational_units WHERE institution_id = $1 AND id = $2',
              [session.institution.id, parentId],
            )
          ).rowCount
        )
          throw new NotFoundException({
            errorCode: 'NOT_FOUND',
            message: 'La unidad no está disponible.',
          });
        if (
          parentId !== before.parent_id &&
          (await moveAffectsResponsibilities(client, session.institution.id, id, parentId))
        )
          throw new ConflictException({
            errorCode: 'RESPONSIBILITY_MOVE_CONFLICT',
            message: 'Revisa o revoca las responsabilidades afectadas antes de mover esta parte.',
          });
        const saved = await client.query<UnitRow>(
          `UPDATE auluniva.organizational_units SET name = $3, code = $4, kind = $5, version = version + 1, updated_at = now(), parent_id = $7 WHERE institution_id = $1 AND id = $2 AND version = $6 RETURNING ${columns}`,
          [session.institution.id, id, input.name, input.code, input.kind, input.version, parentId],
        );
        const location = input.parentId !== undefined;
        await client.query(
          "INSERT INTO auluniva.organization_events (institution_id, actor_user_id, unit_id, action, changes) VALUES ($1, $2, $3, 'unit.updated', $4::jsonb)",
          [
            session.institution.id,
            session.user.id,
            id,
            JSON.stringify({
              before: { ...changes(before), ...(location ? { parentId: before.parent_id } : {}) },
              after: { ...changes(saved.rows[0]), ...(location ? { parentId } : {}) },
            }),
          ],
        );
        const visible = await client.query<UnitRow>(
          `${scopeSql} SELECT ${scopeColumns} FROM auluniva.organizational_units u WHERE u.institution_id=$1 AND u.id=$5 AND u.id IN (SELECT id FROM allowed)`,
          [...scopeValues(session, 'organization:read'), id],
        );
        return { unit: project(visible.rows[0]) };
      }),
    );
  }
}
