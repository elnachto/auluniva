import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from '../identity/identity.service.js';
import { digest, hashPassword } from '../identity/identity.security.js';
import { checkRoster, markTaken, type RosterEntry } from '../students/roster.js';
import { accountProject, accounts, type Account } from './teaching.service.js';

interface Person {
  name: string;
  email: string;
  category: string;
}
@Injectable()
export class TeachingDirectoryService {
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
          message: 'Ya existe una cuenta con ese correo.',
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
      if (
        live.role !== 'administrator' ||
        !live.permissions.includes('teaching:manage') ||
        !live.permissions.includes('teacher:manage')
      )
        throw new ForbiddenException();
      return fn(c, live.institution.id, live.user.id);
    });
  }
  private async create(c: PoolClient, i: string, u: string, p: Person, placeholder: string) {
    const teacher = (
      await c.query<{ id: string }>(
        'INSERT INTO auluniva.teachers(institution_id,unit_id,name,email,category) VALUES($1,NULL,$2,$3,$4) RETURNING id',
        [i, p.name, p.email, p.category],
      )
    ).rows[0].id;
    await c.query(
      "INSERT INTO auluniva.teacher_events(institution_id,teacher_id,actor_user_id,action,changes) VALUES($1,$2,$3,'teacher.created',$4::jsonb)",
      [i, teacher, u, JSON.stringify({ after: { active: true, version: 1 } })],
    );
    const user = (
      await c.query<{ id: string }>(
        'INSERT INTO auluniva.users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id',
        [p.name, p.email, placeholder],
      )
    ).rows[0].id;
    await c.query(
      "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'staff',NULL)",
      [i, user],
    );
    const account = (
      await c.query<{ id: string }>(
        'INSERT INTO auluniva.teaching_accounts(institution_id,teacher_id,user_id) VALUES($1,$2,$3) RETURNING id',
        [i, teacher, user],
      )
    ).rows[0].id;
    const secret = randomBytes(32).toString('base64url');
    await c.query(
      "INSERT INTO auluniva.teaching_invitations(institution_id,account_id,user_id,token_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '72 hours')",
      [i, account, user, digest(secret)],
    );
    await c.query(
      "INSERT INTO auluniva.teaching_events(institution_id,account_id,actor_user_id,action,changes) VALUES($1,$2,$3,'account.invited',$4::jsonb)",
      [i, account, u, JSON.stringify({ teacherId: teacher, active: true, version: 1 })],
    );
    const saved = (
      await c.query<Account>(accounts + ' WHERE a.institution_id=$1 AND a.id=$2', [i, account])
    ).rows[0];
    return {
      account: accountProject(saved),
      invitation: { token: secret, expiresAt: saved.expires_at!.toISOString() },
    };
  }
  invite(token: string, input: Person) {
    return this.execute(async () => {
      const placeholder = await hashPassword(randomBytes(48).toString('base64url'));
      return this.authorized(token, async (c, i, u) => {
        const [entry] = await markTaken(c, checkRoster([input]));
        if (entry.issue === 'taken')
          throw new ConflictException({
            errorCode: 'TEACHING_DUPLICATE',
            message: 'Ya existe una cuenta con ese correo.',
          });
        if (entry.issue) throw new BadRequestException();
        return this.create(c, i, u, { ...input, email: entry.email }, placeholder);
      });
    });
  }
  batch(token: string, input: { rows: { name: string; email: string }[]; dryRun: boolean }) {
    return this.execute(async () => {
      const placeholder = input.dryRun
        ? ''
        : await hashPassword(randomBytes(48).toString('base64url'));
      return this.authorized(token, async (c, i, u) => {
        const entries = await markTaken(c, checkRoster(input.rows));
        const results: (RosterEntry & Partial<Awaited<ReturnType<typeof this.create>>>)[] = [];
        for (const entry of entries) {
          if (input.dryRun || entry.issue) results.push(entry);
          else
            results.push({
              ...entry,
              ...(await this.create(
                c,
                i,
                u,
                { name: entry.name, email: entry.email, category: '' },
                placeholder,
              )),
            });
        }
        return {
          dryRun: input.dryRun,
          ready: entries.filter((e) => !e.issue).length,
          results,
        };
      });
    });
  }
}
