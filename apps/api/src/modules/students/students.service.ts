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
import { createCourseEnrollment, changeCourseEnrollmentState } from './enrollment.persistence.js';
import { digest, hashPassword } from '../identity/identity.security.js';
import {
  issuePasswordReset,
  revokePasswordResets,
} from '../identity/password-reset.persistence.js';
export interface Account {
  id: string;
  user_id: string;
  name: string;
  email: string;
  active: boolean;
  version: number;
  activated_at: Date | null;
  expires_at: Date | null;
}
interface Enrollment {
  id: string;
  account_id: string;
  course_id: string;
  name: string;
  email: string;
  active: boolean;
  version: number;
  account_active: boolean;
  activated_at: Date | null;
}
export const accounts = `SELECT a.id,a.user_id,u.name,u.email,a.active,a.version,m.activated_at,i.expires_at FROM auluniva.student_accounts a JOIN auluniva.users u ON u.id=a.user_id JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) AND m.role='student' LEFT JOIN auluniva.student_invitations i ON (i.institution_id,i.account_id)=(a.institution_id,a.id)`;
const enrollments = `SELECT e.id,e.account_id,e.course_id,u.name,u.email,e.active,e.version,a.active AS account_active,m.activated_at FROM auluniva.course_enrollments e JOIN auluniva.student_accounts a ON (a.institution_id,a.id)=(e.institution_id,e.account_id) JOIN auluniva.users u ON u.id=a.user_id JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) AND m.role='student'`;
export const project = (r: Account) => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  email: r.email,
  active: r.active,
  version: r.version,
  activated: !!r.activated_at,
  invitationExpiresAt: r.expires_at?.toISOString() ?? null,
});
const enrollmentProject = (r: Enrollment) => ({
  id: r.id,
  accountId: r.account_id,
  courseId: r.course_id,
  name: r.name,
  email: r.email,
  active: r.active,
  version: r.version,
  effective: r.active && r.account_active && !!r.activated_at,
});
const absent = () =>
  new NotFoundException({
    errorCode: 'STUDENT_UNAVAILABLE',
    message: 'El registro no está disponible.',
  });
const conflict = () =>
  new ConflictException({
    errorCode: 'STUDENT_CONFLICT',
    message: 'El registro cambió. Vuelve a consultar.',
  });
@Injectable()
export class StudentsService {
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
          errorCode: 'STUDENT_DUPLICATE',
          message: 'No se pudo crear el registro. Comprueba los datos y las cuentas existentes.',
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
        const initial = await this.identity.readSession(token, c);
        await c.query(
          `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
          [initial.institution.id],
        );
        const live = await this.identity.readSession(token, c);
        if (
          live.role !== 'administrator' ||
          !live.permissions.includes(write ? 'student:manage' : 'student:read')
        )
          throw new ForbiddenException();
        return fn(c, live.institution.id, live.user.id);
      }),
    );
  }
  private async account(c: PoolClient, i: string, id: string) {
    const a = (await c.query<Account>(accounts + ' WHERE a.institution_id=$1 AND a.id=$2', [i, id]))
      .rows[0];
    if (!a) throw absent();
    return a;
  }
  private async course(c: PoolClient, i: string, id: string) {
    if (
      !(await c.query('SELECT 1 FROM auluniva.courses WHERE institution_id=$1 AND id=$2', [i, id]))
        .rowCount
    )
      throw absent();
  }
  private event(
    c: PoolClient,
    i: string,
    u: string,
    a: string,
    action: string,
    changes: object,
    enrollment: string | null = null,
  ) {
    return c.query(
      'INSERT INTO auluniva.student_events(institution_id,account_id,actor_user_id,action,changes,enrollment_id) VALUES($1,$2,$3,$4,$5::jsonb,$6)',
      [i, a, u, action, JSON.stringify(changes), enrollment],
    );
  }
  listAccounts(token: string, q: { q: string; after: string | null }) {
    return this.authorized(token, false, async (c, i) => {
      const rows = (
        await c.query<Account>(
          accounts +
            " WHERE a.institution_id=$1 AND strpos(lower(u.name||' '||u.email),lower($2))>0 AND ($3::uuid IS NULL OR a.id>$3) ORDER BY a.id LIMIT 21",
          [i, q.q, q.after],
        )
      ).rows;
      return {
        accounts: rows.slice(0, 20).map(project),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  invite(token: string, input: { name: string; email: string }) {
    return this.execute(async () => {
      const placeholder = await hashPassword(randomBytes(48).toString('base64url')),
        secret = randomBytes(32).toString('base64url');
      return this.authorized(token, true, async (c, i, u) => {
        const person = (
          await c.query<{ id: string }>(
            'INSERT INTO auluniva.users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id',
            [input.name, input.email, placeholder],
          )
        ).rows[0];
        await c.query(
          "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'student',NULL)",
          [i, person.id],
        );
        const a = (
          await c.query<{ id: string }>(
            'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
            [i, person.id],
          )
        ).rows[0];
        await c.query(
          "INSERT INTO auluniva.student_invitations(institution_id,account_id,user_id,token_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '72 hours')",
          [i, a.id, person.id, digest(secret)],
        );
        await this.event(c, i, u, a.id, 'account.invited', { active: true, version: 1 });
        const saved = await this.account(c, i, a.id);
        return {
          account: project(saved),
          invitation: { token: secret, expiresAt: saved.expires_at!.toISOString() },
        };
      });
    });
  }
  updateAccount(token: string, id: string, input: { active: boolean; version: number }) {
    return this.authorized(token, true, async (c, i, u) => {
      const a = await this.account(c, i, id);
      if (a.version !== input.version) throw conflict();
      await c.query(
        'UPDATE auluniva.student_accounts SET active=$3,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
        [i, id, input.active],
      );
      if (!input.active) {
        await c.query(
          'UPDATE auluniva.student_invitations SET expires_at=now() WHERE institution_id=$1 AND account_id=$2 AND consumed_at IS NULL',
          [i, id],
        );
        await c.query('DELETE FROM auluniva.sessions WHERE institution_id=$1 AND user_id=$2', [
          i,
          a.user_id,
        ]);
        await revokePasswordResets(c, i, a.user_id);
      }
      await this.event(c, i, u, id, 'account.updated', {
        before: { active: a.active, version: a.version },
        after: { active: input.active, version: a.version + 1 },
      });
      return { account: project(await this.account(c, i, id)) };
    });
  }
  reissue(token: string, id: string, version: number) {
    return this.authorized(token, true, async (c, i, u) => {
      const a = await this.account(c, i, id);
      if (a.version !== version || a.activated_at || !a.active) throw conflict();
      const secret = randomBytes(32).toString('base64url');
      await c.query(
        "UPDATE auluniva.student_invitations SET token_hash=$3,expires_at=now()+interval '72 hours' WHERE institution_id=$1 AND account_id=$2 AND consumed_at IS NULL",
        [i, id, digest(secret)],
      );
      await c.query(
        'UPDATE auluniva.student_accounts SET version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
        [i, id],
      );
      await this.event(c, i, u, id, 'invitation.reissued', {
        before: { version },
        after: { version: version + 1 },
      });
      const saved = await this.account(c, i, id);
      return {
        account: project(saved),
        invitation: { token: secret, expiresAt: saved.expires_at!.toISOString() },
      };
    });
  }
  resetAccess(token: string, id: string) {
    return this.authorized(token, true, async (c, i, u) => {
      const a = await this.account(c, i, id);
      if (!a.active || !a.activated_at) throw conflict();
      return issuePasswordReset(c, {
        institution: i,
        actor: u,
        userId: a.user_id,
        studentAccountId: a.id,
        teachingAccountId: null,
      });
    });
  }
  activate(secret: string, password: string, address: string) {
    return this.execute(async () => {
      await this.identity.limitActivation(address, secret);
      const hash = await hashPassword(password);
      const r = await this.db.query<{ activated: boolean }>(
        'SELECT auluniva.activate_student($1,$2) AS activated',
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
  listEnrollments(token: string, courseId: string, after: string | null) {
    return this.authorized(token, false, async (c, i) => {
      await this.course(c, i, courseId);
      const rows = (
        await c.query<Enrollment>(
          enrollments +
            ' WHERE e.institution_id=$1 AND e.course_id=$2 AND ($3::uuid IS NULL OR e.id>$3) ORDER BY e.id LIMIT 21',
          [i, courseId, after],
        )
      ).rows;
      return {
        enrollments: rows.slice(0, 20).map(enrollmentProject),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  enroll(token: string, input: { accountId: string; courseId: string }) {
    return this.authorized(token, true, async (c, i, u) => {
      const a = await this.account(c, i, input.accountId);
      if (!a.active) throw conflict();
      await this.course(c, i, input.courseId);
      const id = await createCourseEnrollment(c, i, u, a.id, input.courseId);
      return {
        enrollment: enrollmentProject(
          (
            await c.query<Enrollment>(enrollments + ' WHERE e.institution_id=$1 AND e.id=$2', [
              i,
              id,
            ])
          ).rows[0],
        ),
      };
    });
  }
  updateEnrollment(token: string, id: string, input: { active: boolean; version: number }) {
    return this.authorized(token, true, async (c, i, u) => {
      const e = (
        await c.query<Enrollment>(enrollments + ' WHERE e.institution_id=$1 AND e.id=$2', [i, id])
      ).rows[0];
      if (!e) throw absent();
      if (e.version !== input.version || (input.active && !e.account_active)) throw conflict();
      await changeCourseEnrollmentState(c, i, u, e, input.active);
      return {
        enrollment: enrollmentProject(
          (
            await c.query<Enrollment>(enrollments + ' WHERE e.institution_id=$1 AND e.id=$2', [
              i,
              id,
            ])
          ).rows[0],
        ),
      };
    });
  }
}
