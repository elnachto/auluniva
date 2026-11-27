import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import {
  ConflictException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { digest, hashPassword, verifyPassword } from './identity.security.js';
import type { AdministratorInput, Credentials } from './identity.input.js';
import { administratorPermissions } from './access.policy.js';

const staffAccessSql = `(EXISTS (SELECT 1 FROM auluniva.responsibilities r WHERE r.institution_id=m.institution_id AND r.user_id=m.user_id AND r.active) OR EXISTS (SELECT 1 FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=m.institution_id AND a.user_id=m.user_id AND a.active AND t.active))`;
const studentAccessSql = `EXISTS(SELECT 1 FROM auluniva.student_accounts a WHERE a.institution_id=m.institution_id AND a.user_id=m.user_id AND a.active)`;
interface AccountRow {
  id: string;
  name: string;
  email: string;
  institution_id: string;
  password_hash: string;
}
interface SessionRow {
  id: string;
  name: string;
  email: string;
  institution_id: string;
  institution_name: string;
  code: string;
  role: 'administrator' | 'staff' | 'student';
  expires_at: Date;
}
interface ResponsibilityRow {
  id: string;
  unit_id: string;
  unit_name: string;
  title: string;
  capabilities: string[];
  include_descendants: boolean;
}

@Injectable()
export class IdentityService {
  constructor(private readonly database: DatabaseService) {}

  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException(
        'No se pudo completar el acceso. Comprueba los servicios y las migraciones.',
      );
    }
  }

  setupStatus() {
    return this.execute(async () => {
      const result = await this.database.query<{ administrator_user_id: string | null }>(
        'SELECT administrator_user_id FROM auluniva.installation_settings WHERE singleton = true',
      );
      return {
        institutionConfigured: Boolean(result.rowCount),
        administratorConfigured: Boolean(result.rows[0]?.administrator_user_id),
      };
    });
  }

  private async limitAttempts(address: string, email: string) {
    await this.database.query('DELETE FROM auluniva.auth_attempts WHERE resets_at <= now()');
    // El proxy no es de confianza por defecto: no aceptar X-Forwarded-For arbitrario.
    for (const [key, limit] of [
      [`ip:${address}`, 20],
      [`account:${email}`, 10],
    ] as const) {
      const result = await this.database.query<{ attempts: number }>(
        `
        INSERT INTO auluniva.auth_attempts (key_hash, attempts, resets_at)
        VALUES ($1, 1, now() + interval '10 minutes')
        ON CONFLICT (key_hash) DO UPDATE SET
          attempts = CASE WHEN auth_attempts.resets_at <= now() THEN 1 ELSE auth_attempts.attempts + 1 END,
          resets_at = CASE WHEN auth_attempts.resets_at <= now() THEN now() + interval '10 minutes' ELSE auth_attempts.resets_at END
        RETURNING attempts
      `,
        [digest(key)],
      );
      if (result.rows[0].attempts > limit)
        throw new HttpException(
          'Demasiados intentos. Espera diez minutos antes de volver a intentar.',
          429,
        );
    }
  }

  createAdministrator(input: AdministratorInput, address: string) {
    return this.execute(async () => {
      await this.limitAttempts(address, input.email);
      const status = await this.setupStatus();
      if (!status.institutionConfigured)
        throw new ConflictException('Registra primero tu institución.');
      if (status.administratorConfigured)
        throw new ConflictException('La primera cuenta administradora ya está creada.');
      const hash = await hashPassword(input.password);
      return this.database.transaction(async (client) => {
        await client.query('SELECT pg_advisory_xact_lock(1791417600)');
        const settings = await client.query<{
          institution_id: string;
          administrator_user_id: string | null;
        }>(
          'SELECT institution_id, administrator_user_id FROM auluniva.installation_settings WHERE singleton = true',
        );
        const active = settings.rows[0];
        if (!active || active.administrator_user_id)
          throw new ConflictException(
            'La primera cuenta administradora ya está creada o falta la institución.',
          );
        const result = await client.query<{ id: string }>(
          `
          INSERT INTO auluniva.users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id
        `,
          [input.name, input.email, hash],
        );
        await client.query(
          `INSERT INTO auluniva.institution_memberships (institution_id, user_id, role) VALUES ($1, $2, 'administrator')`,
          [active.institution_id, result.rows[0].id],
        );
        await client.query(
          'UPDATE auluniva.installation_settings SET administrator_user_id = $1 WHERE singleton = true AND administrator_user_id IS NULL',
          [result.rows[0].id],
        );
        return { administratorCreated: true };
      });
    });
  }

  login(input: Credentials, address: string, previous: string | null) {
    return this.execute(async () => {
      await this.limitAttempts(address, input.email);
      const result = await this.database.query<AccountRow>(
        `
        SELECT u.id, u.name, u.email, u.password_hash, m.institution_id
        FROM auluniva.users u JOIN auluniva.institution_memberships m ON m.user_id = u.id
        JOIN auluniva.installation_settings i ON i.institution_id = m.institution_id AND i.singleton = true
        WHERE u.email = $1 AND m.activated_at IS NOT NULL AND (m.role = 'administrator' OR
          (m.role = 'staff' AND ${staffAccessSql}) OR (m.role='student' AND ${studentAccessSql}))
      `,
        [input.email],
      );
      const account = result.rows[0];
      if (!(await verifyPassword(input.password, account?.password_hash)) || !account) {
        throw new UnauthorizedException('El correo o la contraseña no son correctos.');
      }
      const token = randomBytes(32).toString('base64url');
      await this.database.transaction(async (client) => {
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text, 1791673200))', [
          account.institution_id,
        ]);
        const live = await client.query(
          `SELECT 1 FROM auluniva.institution_memberships m
          JOIN auluniva.installation_settings i ON i.institution_id = m.institution_id AND i.singleton
          WHERE m.institution_id = $1 AND m.user_id = $2 AND m.activated_at IS NOT NULL AND
          (m.role = 'administrator' OR (m.role = 'staff' AND ${staffAccessSql}) OR (m.role='student' AND ${studentAccessSql})) AND
          EXISTS (SELECT 1 FROM auluniva.users u WHERE u.id = m.user_id AND u.password_hash = $3)`,
          [account.institution_id, account.id, account.password_hash],
        );
        if (!live.rowCount)
          throw new UnauthorizedException('El correo o la contraseña no son correctos.');
        await client.query('DELETE FROM auluniva.sessions WHERE expires_at <= now()');
        if (previous)
          await client.query('DELETE FROM auluniva.sessions WHERE token_hash = $1', [
            digest(previous),
          ]);
        await client.query(
          `INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, expires_at) VALUES ($1, $2, $3, now() + interval '8 hours')`,
          [digest(token), account.institution_id, account.id],
        );
      });
      return token;
    });
  }

  readSession(token: string | null, client?: PoolClient) {
    return this.execute(async () => {
      if (!token) throw new UnauthorizedException('Entra con tu cuenta para continuar.');
      const query = (text: string, values: unknown[]) =>
        client
          ? client.query<SessionRow>(text, values)
          : this.database.query<SessionRow>(text, values);
      const result = await query(
        `
        SELECT u.id, u.name, u.email, i.id AS institution_id, i.name AS institution_name, i.code, m.role, s.expires_at
        FROM auluniva.sessions s JOIN auluniva.users u ON u.id = s.user_id
        JOIN auluniva.institution_memberships m ON m.user_id = s.user_id AND m.institution_id = s.institution_id
        JOIN auluniva.institutions i ON i.id = m.institution_id
        JOIN auluniva.installation_settings active ON active.institution_id = i.id AND active.singleton = true
        WHERE s.token_hash = $1 AND s.expires_at > now() AND m.activated_at IS NOT NULL AND (m.role IN ('administrator', 'staff') OR (m.role='student' AND ${studentAccessSql}))
      `,
        [digest(token)],
      );
      const session = result.rows[0];
      if (!session) throw new UnauthorizedException('Tu sesión terminó. Vuelve a entrar.');
      const scopes =
        session.role === 'staff'
          ? (
              await (client
                ? client.query<ResponsibilityRow>(
                    `SELECT r.id,r.unit_id,u.name AS unit_name,r.title,r.capabilities,r.include_descendants FROM auluniva.responsibilities r JOIN auluniva.organizational_units u ON u.institution_id = r.institution_id AND u.id = r.unit_id WHERE r.institution_id = $1 AND r.user_id = $2 AND r.active ORDER BY r.id`,
                    [session.institution_id, session.id],
                  )
                : this.database.query<ResponsibilityRow>(
                    `SELECT r.id,r.unit_id,u.name AS unit_name,r.title,r.capabilities,r.include_descendants FROM auluniva.responsibilities r JOIN auluniva.organizational_units u ON u.institution_id = r.institution_id AND u.id = r.unit_id WHERE r.institution_id = $1 AND r.user_id = $2 AND r.active ORDER BY r.id`,
                    [session.institution_id, session.id],
                  ))
            ).rows
          : [];
      const teachingQuery = `SELECT DISTINCT unnest(g.capabilities) AS capability FROM auluniva.teaching_grants g JOIN auluniva.teaching_accounts a ON (a.institution_id,a.id)=(g.institution_id,g.account_id) JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=$1 AND a.user_id=$2 AND a.active AND t.active AND g.active`;
      const teacherQuery = (sql: string) =>
        client
          ? client.query<{ capability: string }>(sql, [session.institution_id, session.id])
          : this.database.query<{ capability: string }>(sql, [session.institution_id, session.id]);
      const hasTeaching =
        session.role === 'staff' &&
        (
          await teacherQuery(
            `SELECT 1 FROM auluniva.teaching_accounts a JOIN auluniva.teachers t ON (t.institution_id,t.id)=(a.institution_id,a.teacher_id) WHERE a.institution_id=$1 AND a.user_id=$2 AND a.active AND t.active LIMIT 1`,
          )
        ).rowCount !== 0;
      const teachingCaps = hasTeaching
        ? (await teacherQuery(teachingQuery)).rows.map((r) => r.capability)
        : [];
      if (session.role === 'staff' && !scopes.length && !hasTeaching)
        throw new UnauthorizedException('Tu sesión terminó. Vuelve a entrar.');
      return {
        user: { id: session.id, name: session.name, email: session.email },
        institution: {
          id: session.institution_id,
          name: session.institution_name,
          code: session.code,
        },
        role: session.role,
        expiresAt: session.expires_at.toISOString(),
        permissions:
          session.role === 'administrator'
            ? [...administratorPermissions]
            : session.role === 'student'
              ? ['session:read', 'course:read', 'submission:write']
              : [
                  ...new Set([
                    'session:read',
                    ...scopes.flatMap((scope) => scope.capabilities),
                    ...(hasTeaching ? ['course:read', 'course:preview', ...teachingCaps] : []),
                  ]),
                ],
        responsibilities: scopes.map((scope) => ({
          id: scope.id,
          unit: { id: scope.unit_id, name: scope.unit_name },
          title: scope.title,
          capabilities: scope.capabilities,
          includeDescendants: scope.include_descendants,
        })),
      };
    });
  }

  limitActivation(address: string, token: string) {
    return this.limitAttempts(address, 'activation:' + digest(token));
  }

  limitPasswordChange(address: string, userId: string) {
    return this.limitAttempts(address, 'password:' + userId);
  }

  limitPasswordReset(address: string, token: string) {
    return this.limitAttempts(address, 'reset:' + digest(token));
  }

  logout(token: string | null) {
    return this.execute(async () => {
      if (token)
        await this.database.query('DELETE FROM auluniva.sessions WHERE token_hash = $1', [
          digest(token),
        ]);
      return { signedOut: true };
    });
  }
}
