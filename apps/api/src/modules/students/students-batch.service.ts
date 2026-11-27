import { randomBytes } from 'node:crypto';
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
import { digest, hashPassword } from '../identity/identity.security.js';
import { changeCourseEnrollmentState, createCourseEnrollment } from './enrollment.persistence.js';
import { checkRoster, markTaken } from './roster.js';
import { accounts, project, type Account } from './students.service.js';

export type EnrollmentOutcome = 'enrolled' | 'reactivated' | 'already' | 'notFound' | 'inactive';
interface Current {
  id: string;
  account_id: string;
  course_id: string;
  active: boolean;
  version: number;
}
@Injectable()
export class StudentsBatchService {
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
          message: 'Otra operación creó uno de estos registros. Revisa la lista.',
        });
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación.',
      });
    }
  }
  private authorized<T>(token: string, fn: (c: PoolClient, i: string, u: string) => Promise<T>) {
    return this.db.transaction(async (c) => {
      const first = await this.identity.readSession(token, c);
      await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        first.institution.id,
      ]);
      const live = await this.identity.readSession(token, c);
      if (live.role !== 'administrator' || !live.permissions.includes('student:manage'))
        throw new ForbiddenException();
      return fn(c, live.institution.id, live.user.id);
    });
  }
  private async create(
    c: PoolClient,
    i: string,
    u: string,
    p: { name: string; email: string },
    placeholder: string,
  ) {
    const user = (
      await c.query<{ id: string }>(
        'INSERT INTO auluniva.users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id',
        [p.name, p.email, placeholder],
      )
    ).rows[0].id;
    await c.query(
      "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'student',NULL)",
      [i, user],
    );
    const account = (
      await c.query<{ id: string }>(
        'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
        [i, user],
      )
    ).rows[0].id;
    const secret = randomBytes(32).toString('base64url');
    await c.query(
      "INSERT INTO auluniva.student_invitations(institution_id,account_id,user_id,token_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '72 hours')",
      [i, account, user, digest(secret)],
    );
    await c.query(
      "INSERT INTO auluniva.student_events(institution_id,account_id,actor_user_id,action,changes) VALUES($1,$2,$3,'account.invited',$4::jsonb)",
      [i, account, u, JSON.stringify({ active: true, version: 1, source: 'batch' })],
    );
    const saved = (
      await c.query<Account>(accounts + ' WHERE a.institution_id=$1 AND a.id=$2', [i, account])
    ).rows[0];
    return {
      account: project(saved),
      invitation: { token: secret, expiresAt: saved.expires_at!.toISOString() },
    };
  }
  invite(token: string, input: { rows: { name: string; email: string }[]; dryRun: boolean }) {
    return this.execute(async () => {
      const placeholder = input.dryRun
        ? ''
        : await hashPassword(randomBytes(48).toString('base64url'));
      return this.authorized(token, async (c, i, u) => {
        const entries = await markTaken(c, checkRoster(input.rows));
        const results = [];
        for (const entry of entries)
          results.push(
            input.dryRun || entry.issue
              ? entry
              : { ...entry, ...(await this.create(c, i, u, entry, placeholder)) },
          );
        return { dryRun: input.dryRun, ready: entries.filter((e) => !e.issue).length, results };
      });
    });
  }
  private async targets(c: PoolClient, i: string, ids: string[], emails: string[]) {
    const rows = (
      await c.query<Account>(
        accounts +
          ' WHERE a.institution_id=$1 AND (a.id=ANY($2::uuid[]) OR u.email=ANY($3::text[]))',
        [i, ids, emails],
      )
    ).rows;
    return [
      ...ids.map((id) => ({ key: id, account: rows.find((r) => r.id === id) ?? null })),
      ...emails.map((email) => ({
        key: email,
        account: rows.find((r) => r.email === email) ?? null,
      })),
    ];
  }
  private async enrollOne(
    c: PoolClient,
    i: string,
    u: string,
    a: Account,
    courseId: string,
    dryRun: boolean,
  ): Promise<EnrollmentOutcome> {
    if (!a.active) return 'inactive';
    const current = (
      await c.query<Current>(
        'SELECT id,account_id,course_id,active,version FROM auluniva.course_enrollments WHERE institution_id=$1 AND account_id=$2 AND course_id=$3',
        [i, a.id, courseId],
      )
    ).rows[0];
    if (current?.active) return 'already';
    if (current) {
      if (!dryRun) await changeCourseEnrollmentState(c, i, u, current, true);
      return 'reactivated';
    }
    if (!dryRun) await createCourseEnrollment(c, i, u, a.id, courseId);
    return 'enrolled';
  }
  enroll(
    token: string,
    input: { courseId: string; accountIds: string[]; emails: string[]; dryRun: boolean },
  ) {
    return this.execute(() =>
      this.authorized(token, async (c, i, u) => {
        const course = await c.query(
          'SELECT 1 FROM auluniva.courses WHERE institution_id=$1 AND id=$2',
          [i, input.courseId],
        );
        if (!course.rowCount)
          throw new NotFoundException({
            errorCode: 'STUDENT_UNAVAILABLE',
            message: 'El registro no está disponible.',
          });
        const seen = new Set<string>();
        const results = [];
        for (const t of await this.targets(c, i, input.accountIds, input.emails)) {
          if (!t.account) {
            results.push({ key: t.key, outcome: 'notFound' as const, account: null });
            continue;
          }
          if (seen.has(t.account.id)) continue;
          seen.add(t.account.id);
          const outcome = await this.enrollOne(c, i, u, t.account, input.courseId, input.dryRun);
          results.push({ key: t.key, outcome, account: project(t.account) });
        }
        return { dryRun: input.dryRun, results };
      }),
    );
  }
}
