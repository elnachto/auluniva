import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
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
import { digest, hashPassword } from '../identity/identity.security.js';
import {
  issuePasswordReset,
  revokePasswordResets,
} from '../identity/password-reset.persistence.js';
export interface Account {
  id: string;
  teacher_id: string;
  teacher_name: string;
  unit_name: string;
  user_id: string;
  email: string;
  active: boolean;
  teacher_active: boolean;
  version: number;
  activated_at: Date | null;
  expires_at: Date | null;
}
interface Grant {
  id: string;
  account_id: string;
  course_id: string;
  teacher_name: string;
  email: string;
  capabilities: string[];
  active: boolean;
  version: number;
  account_active: boolean;
  teacher_active: boolean;
  activated_at: Date | null;
}
export const accounts = `SELECT a.id,a.teacher_id,t.name AS teacher_name,COALESCE(o.name,'') AS unit_name,a.user_id,u.email,a.active,t.active AS teacher_active,a.version,m.activated_at,i.expires_at FROM auluniva.teaching_accounts a
 JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id)
 LEFT JOIN auluniva.organizational_units o ON (o.institution_id,o.id)=(t.institution_id,t.unit_id)
 JOIN auluniva.users u ON u.id=a.user_id JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id)
 LEFT JOIN auluniva.teaching_invitations i ON (i.institution_id,i.account_id)=(a.institution_id,a.id)`;
const grants = `SELECT g.id,g.account_id,g.course_id,t.name AS teacher_name,u.email,g.capabilities,g.active,g.version,a.active AS account_active,t.active AS teacher_active,m.activated_at
 FROM auluniva.teaching_grants g JOIN auluniva.teaching_accounts a ON (a.institution_id,a.id)=(g.institution_id,g.account_id)
 JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id)
 JOIN auluniva.users u ON u.id=a.user_id JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id)`;
export const accountProject = (r: Account) => ({
  id: r.id,
  teacherId: r.teacher_id,
  name: r.teacher_name,
  unitName: r.unit_name,
  userId: r.user_id,
  email: r.email,
  active: r.active,
  teacherActive: r.teacher_active,
  version: r.version,
  activated: !!r.activated_at,
  invitationExpiresAt: r.expires_at?.toISOString() ?? null,
});
const grantProject = (r: Grant) => ({
  id: r.id,
  accountId: r.account_id,
  courseId: r.course_id,
  name: r.teacher_name,
  email: r.email,
  capabilities: r.capabilities,
  active: r.active,
  version: r.version,
  effective: r.active && r.account_active && r.teacher_active && !!r.activated_at,
  pending: !r.activated_at,
});
const absent = () =>
  new NotFoundException({
    errorCode: 'TEACHING_NOT_FOUND',
    message: 'El registro no está disponible.',
  });
const conflict = () =>
  new ConflictException({
    errorCode: 'TEACHING_CONFLICT',
    message: 'El registro cambió. Vuelve a consultar.',
  });
@Injectable()
export class TeachingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  private async execute<T>(fn: () => Promise<T>) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (e && typeof e === 'object' && 'code' in e && e.code === '23505')
        throw new ConflictException({
          errorCode: 'TEACHING_DUPLICATE',
          message: 'Ya existe la cuenta o asignación. Consulta lo guardado.',
        });
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación.',
      });
    }
  }
  private authorized<T>(
    token: string,
    write: boolean,
    fn: (c: PoolClient, i: string, u: string) => Promise<T>,
  ) {
    return this.execute(() =>
      this.db.transaction(async (c) => {
        const first = await this.identity.readSession(token, c);
        await c.query(
          `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
          [first.institution.id],
        );
        const live = await this.identity.readSession(token, c);
        if (
          live.role !== 'administrator' ||
          !live.permissions.includes(write ? 'teaching:manage' : 'teaching:read')
        )
          throw new ForbiddenException();
        return fn(c, live.institution.id, live.user.id);
      }),
    );
  }
  private async account(c: PoolClient, i: string, id: string) {
    const r = (await c.query<Account>(accounts + ' WHERE a.institution_id=$1 AND a.id=$2', [i, id]))
      .rows[0];
    if (!r) throw absent();
    return r;
  }
  private async event(
    c: PoolClient,
    i: string,
    u: string,
    a: string,
    action: string,
    changes: object,
    grant: string | null = null,
  ) {
    await c.query(
      'INSERT INTO auluniva.teaching_events(institution_id,account_id,actor_user_id,action,changes,grant_id) VALUES($1,$2,$3,$4,$5::jsonb,$6)',
      [i, a, u, action, JSON.stringify(changes), grant],
    );
  }
  private async course(c: PoolClient, i: string, id: string) {
    if (
      !(await c.query('SELECT 1 FROM auluniva.courses WHERE institution_id=$1 AND id=$2', [i, id]))
        .rowCount
    )
      throw absent();
  }
  listAccounts(token: string, q: { teacherId: string | null; after: string | null; q: string }) {
    return this.authorized(token, false, async (c, i) => {
      if (q.teacherId) {
        if (
          !(
            await c.query('SELECT 1 FROM auluniva.teachers WHERE institution_id=$1 AND id=$2', [
              i,
              q.teacherId,
            ])
          ).rowCount
        )
          throw absent();
        const r = (
          await c.query<Account>(accounts + ' WHERE a.institution_id=$1 AND a.teacher_id=$2', [
            i,
            q.teacherId,
          ])
        ).rows[0];
        return { account: r ? accountProject(r) : null };
      }
      const rows = (
        await c.query<Account>(
          accounts +
            " WHERE a.institution_id=$1 AND strpos(lower(t.name||' '||COALESCE(o.name,'')||' '||u.email),lower($2))>0 AND ($3::uuid IS NULL OR a.id>$3) ORDER BY a.id LIMIT 21",
          [i, q.q, q.after],
        )
      ).rows;
      return {
        accounts: rows.slice(0, 20).map(accountProject),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  invite(token: string, input: { teacherId: string; email: string }) {
    return this.execute(async () => {
      const placeholder = await hashPassword(randomBytes(48).toString('base64url')),
        secret = randomBytes(32).toString('base64url');
      return this.authorized(token, true, async (c, i, u) => {
        const teacher = (
          await c.query<{ name: string; active: boolean }>(
            'SELECT name,active FROM auluniva.teachers WHERE institution_id=$1 AND id=$2',
            [i, input.teacherId],
          )
        ).rows[0];
        if (!teacher) throw absent();
        if (!teacher.active) throw conflict();
        const person = (
          await c.query<{ id: string }>(
            'INSERT INTO auluniva.users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id',
            [teacher.name, input.email, placeholder],
          )
        ).rows[0];
        await c.query(
          "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'staff',NULL)",
          [i, person.id],
        );
        const a = (
          await c.query<{ id: string }>(
            'INSERT INTO auluniva.teaching_accounts(institution_id,teacher_id,user_id) VALUES($1,$2,$3) RETURNING id',
            [i, input.teacherId, person.id],
          )
        ).rows[0];
        await c.query(
          "INSERT INTO auluniva.teaching_invitations(institution_id,account_id,user_id,token_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '72 hours')",
          [i, a.id, person.id, digest(secret)],
        );
        await this.event(c, i, u, a.id, 'account.invited', {
          teacherId: input.teacherId,
          active: true,
          version: 1,
        });
        const r = await this.account(c, i, a.id);
        return {
          account: accountProject(r),
          invitation: { token: secret, expiresAt: r.expires_at!.toISOString() },
        };
      });
    });
  }
  updateAccount(token: string, id: string, input: { active: boolean; version: number }) {
    return this.authorized(token, true, async (c, i, u) => {
      const r = await this.account(c, i, id);
      if (r.version !== input.version || (!r.teacher_active && input.active)) throw conflict();
      await c.query(
        'UPDATE auluniva.teaching_accounts SET active=$3,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
        [i, id, input.active],
      );
      if (!input.active) {
        await c.query(
          'UPDATE auluniva.teaching_invitations SET expires_at=now() WHERE institution_id=$1 AND account_id=$2 AND consumed_at IS NULL',
          [i, id],
        );
        await c.query(
          `DELETE FROM auluniva.sessions WHERE institution_id=$1 AND user_id=$2 AND NOT EXISTS(SELECT 1 FROM auluniva.responsibilities WHERE institution_id=$1 AND user_id=$2 AND active) AND NOT EXISTS(SELECT 1 FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=$1 AND a.user_id=$2 AND a.active AND t.active)`,
          [i, r.user_id],
        );
        await revokePasswordResets(c, i, r.user_id);
      }
      await this.event(c, i, u, id, 'account.updated', {
        before: { active: r.active, version: r.version },
        after: { active: input.active, version: r.version + 1 },
      });
      return { account: accountProject(await this.account(c, i, id)) };
    });
  }
  reissue(token: string, id: string, version: number) {
    return this.authorized(token, true, async (c, i, u) => {
      const r = await this.account(c, i, id);
      if (r.version !== version || r.activated_at || !r.active || !r.teacher_active)
        throw conflict();
      const secret = randomBytes(32).toString('base64url');
      await c.query(
        "UPDATE auluniva.teaching_invitations SET token_hash=$3,expires_at=now()+interval '72 hours' WHERE institution_id=$1 AND account_id=$2 AND consumed_at IS NULL",
        [i, id, digest(secret)],
      );
      await c.query(
        'UPDATE auluniva.teaching_accounts SET version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
        [i, id],
      );
      await this.event(c, i, u, id, 'invitation.reissued', {
        before: { version },
        after: { version: version + 1 },
      });
      const saved = await this.account(c, i, id);
      return {
        account: accountProject(saved),
        invitation: { token: secret, expiresAt: saved.expires_at!.toISOString() },
      };
    });
  }
  resetAccess(token: string, id: string) {
    return this.authorized(token, true, async (c, i, u) => {
      const r = await this.account(c, i, id);
      if (!r.active || !r.teacher_active || !r.activated_at) throw conflict();
      return issuePasswordReset(c, {
        institution: i,
        actor: u,
        userId: r.user_id,
        studentAccountId: null,
        teachingAccountId: r.id,
      });
    });
  }
  activate(secret: string, password: string, address: string) {
    return this.execute(async () => {
      await this.identity.limitActivation(address, secret);
      const hash = await hashPassword(password);
      const r = await this.db.query<{ activated: boolean }>(
        'SELECT auluniva.activate_teacher($1,$2) AS activated',
        [digest(secret), hash],
      );
      if (!r.rows[0].activated)
        throw new BadRequestException({
          errorCode: 'INVITATION_UNAVAILABLE',
          message: 'La invitación no está disponible.',
        });
      return { activated: true };
    });
  }
  listGrants(token: string, courseId: string, after: string | null) {
    return this.authorized(token, false, async (c, i) => {
      await this.course(c, i, courseId);
      const rows = (
        await c.query<Grant>(
          grants +
            ' WHERE g.institution_id=$1 AND g.course_id=$2 AND ($3::uuid IS NULL OR g.id>$3) ORDER BY g.id LIMIT 21',
          [i, courseId, after],
        )
      ).rows;
      return {
        grants: rows.slice(0, 20).map(grantProject),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  createGrant(
    token: string,
    input: { accountId: string; courseId: string; capabilities: string[] },
  ) {
    return this.authorized(token, true, async (c, i, u) => {
      const a = await this.account(c, i, input.accountId);
      if (!a.active || !a.teacher_active) throw conflict();
      await this.course(c, i, input.courseId);
      const id = (
        await c.query<{ id: string }>(
          'INSERT INTO auluniva.teaching_grants(institution_id,account_id,course_id,capabilities) VALUES($1,$2,$3,$4) RETURNING id',
          [i, a.id, input.courseId, input.capabilities],
        )
      ).rows[0].id;
      await this.event(
        c,
        i,
        u,
        a.id,
        'grant.created',
        {
          after: {
            courseId: input.courseId,
            capabilities: input.capabilities,
            active: true,
            version: 1,
          },
        },
        id,
      );
      return {
        grant: grantProject(
          (await c.query<Grant>(grants + ' WHERE g.institution_id=$1 AND g.id=$2', [i, id]))
            .rows[0],
        ),
      };
    });
  }
  updateGrant(
    token: string,
    id: string,
    input: { capabilities: string[]; active: boolean; version: number },
  ) {
    return this.authorized(token, true, async (c, i, u) => {
      const r = (await c.query<Grant>(grants + ' WHERE g.institution_id=$1 AND g.id=$2', [i, id]))
        .rows[0];
      if (!r) throw absent();
      if (r.version !== input.version || (input.active && (!r.account_active || !r.teacher_active)))
        throw conflict();
      await c.query(
        'UPDATE auluniva.teaching_grants SET capabilities=$3,active=$4,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
        [i, id, input.capabilities, input.active],
      );
      await this.event(
        c,
        i,
        u,
        r.account_id,
        'grant.updated',
        {
          before: { capabilities: r.capabilities, active: r.active, version: r.version },
          after: { capabilities: input.capabilities, active: input.active, version: r.version + 1 },
        },
        id,
      );
      return {
        grant: grantProject(
          (await c.query<Grant>(grants + ' WHERE g.institution_id=$1 AND g.id=$2', [i, id]))
            .rows[0],
        ),
      };
    });
  }
}
