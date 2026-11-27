import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  BadRequestException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';
import { digest, hashPassword } from '../identity/identity.security.js';
import type { InvitationInput, ResponsibilityUpdate } from './responsibilities.input.js';

interface Row {
  id: string;
  user_id: string;
  name: string;
  email: string;
  unit_id: string;
  title: string;
  capabilities: string[];
  include_descendants: boolean;
  active: boolean;
  version: number;
  updated_at: Date;
  activated_at: Date | null;
  expires_at: Date | null;
}
const columns =
  'r.id,r.user_id,u.name,u.email,r.unit_id,r.title,r.capabilities,r.include_descendants,r.active,r.version,r.updated_at,m.activated_at,i.expires_at';
const joins =
  'JOIN auluniva.users u ON u.id=r.user_id JOIN auluniva.institution_memberships m ON m.institution_id=r.institution_id AND m.user_id=r.user_id LEFT JOIN auluniva.member_invitations i ON i.institution_id=r.institution_id AND i.user_id=r.user_id';
const project = (r: Row) => ({
  id: r.id,
  user: { id: r.user_id, name: r.name, email: r.email },
  unitId: r.unit_id,
  title: r.title,
  capabilities: r.capabilities,
  includeDescendants: r.include_descendants,
  active: r.active,
  version: r.version,
  updatedAt: r.updated_at.toISOString(),
  activated: Boolean(r.activated_at),
  invitationExpiresAt: r.expires_at?.toISOString() ?? null,
});
const snapshot = (r: Row) => ({
  unitId: r.unit_id,
  title: r.title,
  capabilities: r.capabilities,
  includeDescendants: r.include_descendants,
  active: r.active,
  version: r.version,
});
const absent = () =>
  new NotFoundException({ errorCode: 'NOT_FOUND', message: 'La asignación no está disponible.' });
const conflict = () =>
  new ConflictException({
    errorCode: 'RESPONSIBILITY_CONFLICT',
    message: 'La asignación cambió. Vuelve a consultarla.',
  });

@Injectable()
export class ResponsibilitiesService {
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
          errorCode: 'ACCOUNT_UNAVAILABLE',
          message: 'No se pudo invitar esta cuenta. Comprueba el correo.',
        });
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
    if (
      live.role !== 'administrator' ||
      !live.permissions.includes(write ? 'responsibility:manage' : 'responsibility:read')
    )
      throw new ForbiddenException('No tienes permiso para gestionar responsables.');
    return live;
  }
  private async unit(client: PoolClient, institution: string, id: string) {
    if (
      !(
        await client.query(
          'SELECT 1 FROM auluniva.organizational_units WHERE institution_id=$1 AND id=$2',
          [institution, id],
        )
      ).rowCount
    )
      throw absent();
  }
  private async row(client: PoolClient, institution: string, id: string) {
    const row = (
      await client.query<Row>(
        `SELECT ${columns} FROM auluniva.responsibilities r ${joins} WHERE r.institution_id=$1 AND r.id=$2`,
        [institution, id],
      )
    ).rows[0];
    if (!row) throw absent();
    return row;
  }
  list(token: string, unitId: string, after: string | null) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, false);
        await this.unit(client, session.institution.id, unitId);
        const rows = (
          await client.query<Row>(
            `SELECT ${columns} FROM auluniva.responsibilities r ${joins} WHERE r.institution_id=$1 AND r.unit_id=$2 AND ($3::uuid IS NULL OR r.id>$3) ORDER BY r.id LIMIT 21`,
            [session.institution.id, unitId, after],
          )
        ).rows;
        const responsibilities = rows.slice(0, 20).map(project);
        return {
          responsibilities,
          nextCursor: rows.length > 20 ? responsibilities.at(-1)!.id : null,
        };
      }),
    );
  }
  invite(token: string, input: InvitationInput) {
    return this.execute(async () => {
      // No contraseña compartida: un hash aleatorio inutilizable hasta activar.
      const placeholder = await hashPassword(randomBytes(48).toString('base64url'));
      const invitationToken = randomBytes(32).toString('base64url');
      return this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, true);
        const institution = session.institution.id;
        await this.unit(client, institution, input.unitId);
        const user = (
          await client.query<{ id: string }>(
            'INSERT INTO auluniva.users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING id',
            [input.name, input.email, placeholder],
          )
        ).rows[0];
        await client.query(
          "INSERT INTO auluniva.institution_memberships (institution_id,user_id,role,activated_at) VALUES ($1,$2,'staff',NULL)",
          [institution, user.id],
        );
        const r = (
          await client.query<{ id: string }>(
            'INSERT INTO auluniva.responsibilities (institution_id,user_id,unit_id,title,capabilities,include_descendants) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
            [
              institution,
              user.id,
              input.unitId,
              input.title,
              input.capabilities,
              input.includeDescendants,
            ],
          )
        ).rows[0];
        await client.query(
          "INSERT INTO auluniva.member_invitations (institution_id,user_id,responsibility_id,token_hash,expires_at) VALUES ($1,$2,$3,$4,now()+interval '72 hours')",
          [institution, user.id, r.id, digest(invitationToken)],
        );
        const saved = await this.row(client, institution, r.id);
        await client.query(
          "INSERT INTO auluniva.responsibility_events (institution_id,responsibility_id,actor_user_id,action,changes) VALUES ($1,$2,$3,'invited',$4::jsonb)",
          [institution, r.id, session.user.id, JSON.stringify({ after: snapshot(saved) })],
        );
        return {
          responsibility: project(saved),
          invitation: { token: invitationToken, expiresAt: saved.expires_at!.toISOString() },
        };
      });
    });
  }
  update(token: string, id: string, input: ResponsibilityUpdate) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, true);
        const institution = session.institution.id;
        const before = await this.row(client, institution, id);
        if (before.version !== input.version) throw conflict();
        await this.unit(client, institution, input.unitId);
        await client.query(
          'UPDATE auluniva.responsibilities SET unit_id=$3,title=$4,capabilities=$5,include_descendants=$6,active=$7,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
          [
            institution,
            id,
            input.unitId,
            input.title,
            input.capabilities,
            input.includeDescendants,
            input.active,
          ],
        );
        if (!input.active)
          await client.query(
            'UPDATE auluniva.member_invitations SET expires_at=now() WHERE institution_id=$1 AND user_id=$2 AND consumed_at IS NULL',
            [institution, before.user_id],
          );
        if (!input.active)
          await client.query(
            'DELETE FROM auluniva.sessions WHERE institution_id=$1 AND user_id=$2 AND NOT EXISTS (SELECT 1 FROM auluniva.responsibilities WHERE institution_id=$1 AND user_id=$2 AND active) AND NOT EXISTS (SELECT 1 FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=$1 AND a.user_id=$2 AND a.active AND t.active)',
            [institution, before.user_id],
          );
        const saved = await this.row(client, institution, id);
        await client.query(
          "INSERT INTO auluniva.responsibility_events (institution_id,responsibility_id,actor_user_id,action,changes) VALUES ($1,$2,$3,'updated',$4::jsonb)",
          [
            institution,
            id,
            session.user.id,
            JSON.stringify({ before: snapshot(before), after: snapshot(saved) }),
          ],
        );
        return { responsibility: project(saved) };
      }),
    );
  }
  reissue(token: string, id: string, version: number) {
    return this.execute(() =>
      this.database.transaction(async (client) => {
        const session = await this.authorize(token, client, true);
        const institution = session.institution.id;
        const before = await this.row(client, institution, id);
        if (before.version !== version || before.activated_at || !before.active) throw conflict();
        const invitationToken = randomBytes(32).toString('base64url');
        await client.query(
          "UPDATE auluniva.member_invitations SET token_hash=$3,expires_at=now()+interval '72 hours' WHERE institution_id=$1 AND user_id=$2 AND consumed_at IS NULL",
          [institution, before.user_id, digest(invitationToken)],
        );
        await client.query(
          'UPDATE auluniva.responsibilities SET version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
          [institution, id],
        );
        const saved = await this.row(client, institution, id);
        await client.query(
          "INSERT INTO auluniva.responsibility_events (institution_id,responsibility_id,actor_user_id,action,changes) VALUES ($1,$2,$3,'invitation.reissued',$4::jsonb)",
          [
            institution,
            id,
            session.user.id,
            JSON.stringify({ before: { version }, after: { version: saved.version } }),
          ],
        );
        return {
          responsibility: project(saved),
          invitation: { token: invitationToken, expiresAt: saved.expires_at!.toISOString() },
        };
      }),
    );
  }
  activate(token: string, password: string, address: string) {
    return this.execute(async () => {
      await this.identity.limitActivation(address, token);
      const hash = await hashPassword(password);
      const result = await this.database.query<{ activated: boolean }>(
        'SELECT auluniva.activate_member($1,$2) AS activated',
        [digest(token), hash],
      );
      if (!result.rows[0].activated)
        throw new BadRequestException({
          errorCode: 'INVITATION_UNAVAILABLE',
          message: 'La invitación ya no está disponible. Solicita una nueva.',
        });
      return { activated: true };
    });
  }
}
