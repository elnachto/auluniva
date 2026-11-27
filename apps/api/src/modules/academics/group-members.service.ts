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
import {
  createCourseEnrollment,
  changeCourseEnrollmentState,
} from '../students/enrollment.persistence.js';
import type { GroupEnrollmentInput } from './group-enrollment.input.js';
interface Group {
  id: string;
  name: string;
  code: string;
  active: boolean;
  version: number;
  course_id: string | null;
  course_name: string | null;
}
interface Member {
  id: string;
  account_id: string;
  name: string;
  email: string;
  active: boolean;
  version: number;
  account_active: boolean;
  activated: boolean;
  enrolled: boolean;
  enrollment_active: boolean;
  enrollment_id: string | null;
  enrollment_version: number | null;
}
const select = `SELECT gm.id,gm.account_id,gm.active,gm.version,u.name,u.email,a.active AS account_active,
  (im.activated_at IS NOT NULL) AS activated,(e.id IS NOT NULL) AS enrolled,COALESCE(e.active,false) AS enrollment_active,e.id AS enrollment_id,e.version AS enrollment_version
  FROM auluniva.teaching_group_members gm
  JOIN auluniva.teaching_groups g ON (g.institution_id,g.id)=(gm.institution_id,gm.group_id)
  JOIN auluniva.student_accounts a ON (a.institution_id,a.id)=(gm.institution_id,gm.account_id)
  JOIN auluniva.institution_memberships im ON (im.institution_id,im.user_id)=(a.institution_id,a.user_id) AND im.role='student'
  JOIN auluniva.users u ON u.id=a.user_id
  LEFT JOIN auluniva.course_enrollments e ON (e.institution_id,e.account_id,e.course_id)=(gm.institution_id,gm.account_id,g.course_id)`;
const absent = () =>
  new NotFoundException({
    errorCode: 'GROUP_MEMBER_UNAVAILABLE',
    message: 'El registro no está disponible.',
  });
const conflict = () =>
  new ConflictException({
    errorCode: 'GROUP_MEMBER_CONFLICT',
    message: 'El registro cambió. Vuelve a consultar.',
  });
const project = (m: Member, g: Group) => ({
  id: m.id,
  accountId: m.account_id,
  name: m.name,
  email: m.email,
  active: m.active,
  version: m.version,
  accountActive: m.account_active,
  enrollment: m.enrollment_id
    ? { id: m.enrollment_id, active: m.enrollment_active, version: m.enrollment_version! }
    : null,
  courseAccess: !g.course_id
    ? 'no-course'
    : !m.account_active
      ? 'account-inactive'
      : !m.activated
        ? 'activation-pending'
        : !m.enrolled
          ? 'not-enrolled'
          : !m.enrollment_active
            ? 'enrollment-inactive'
            : 'available',
});
@Injectable()
export class GroupMembersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  private async authorized<T>(
    token: string,
    write: boolean,
    fn: (c: PoolClient, i: string, u: string) => Promise<T>,
    extra: Permission[] = [],
  ) {
    try {
      return await this.db.transaction(async (c) => {
        const initial = await this.identity.readSession(token, c);
        await c.query(
          `SELECT ${write ? 'pg_advisory_xact_lock' : 'pg_advisory_xact_lock_shared'}(hashtextextended($1::text,1791673200))`,
          [initial.institution.id],
        );
        const live = await this.identity.readSession(token, c);
        if (
          live.role !== 'administrator' ||
          !live.permissions.includes(write ? 'group:members:manage' : 'group:members:read') ||
          extra.some((p) => !live.permissions.includes(p))
        )
          throw new ForbiddenException();
        return fn(c, live.institution.id, live.user.id);
      });
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (e && typeof e === 'object' && 'code' in e && e.code === '23505')
        throw new ConflictException(
          extra.includes('group:enrollment:manage')
            ? {
                errorCode: 'GROUP_ENROLLMENT_CONFLICT',
                message: 'La matrícula cambió. Vuelve a consultar.',
              }
            : {
                errorCode: 'GROUP_MEMBER_DUPLICATE',
                message: 'Ya existe una pertenencia. Consulta la lista para restaurarla.',
              },
        );
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación.',
      });
    }
  }
  private async group(c: PoolClient, i: string, id: string) {
    const g = (
      await c.query<Group>(
        `SELECT g.id,g.name,g.code,g.active,g.version,g.course_id,c.name AS course_name
      FROM auluniva.teaching_groups g LEFT JOIN auluniva.courses c ON (c.institution_id,c.id)=(g.institution_id,g.course_id)
      WHERE g.institution_id=$1 AND g.id=$2`,
        [i, id],
      )
    ).rows[0];
    if (!g) throw absent();
    return g;
  }
  private async member(c: PoolClient, i: string, g: string, id: string) {
    const m = (
      await c.query<Member>(
        select + ' WHERE gm.institution_id=$1 AND gm.group_id=$2 AND gm.id=$3',
        [i, g, id],
      )
    ).rows[0];
    if (!m) throw absent();
    return m;
  }
  private event(
    c: PoolClient,
    i: string,
    u: string,
    g: string,
    m: Member,
    action: string,
    changes: object,
  ) {
    return c.query(
      `INSERT INTO auluniva.group_member_events(institution_id,actor_user_id,group_id,member_id,account_id,action,changes) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [i, u, g, m.id, m.account_id, action, JSON.stringify(changes)],
    );
  }
  list(token: string, groupId: string, after: string | null) {
    return this.authorized(token, false, async (c, i) => {
      const g = await this.group(c, i, groupId);
      const rows = (
        await c.query<Member>(
          select +
            ' WHERE gm.institution_id=$1 AND gm.group_id=$2 AND ($3::uuid IS NULL OR gm.id>$3) ORDER BY gm.id LIMIT 21',
          [i, groupId, after],
        )
      ).rows;
      return {
        group: {
          id: g.id,
          name: g.name,
          code: g.code,
          active: g.active,
          version: g.version,
          course: g.course_id ? { id: g.course_id, name: g.course_name! } : null,
        },
        members: rows.slice(0, 20).map((m) => project(m, g)),
        nextCursor: rows.length > 20 ? rows[19].id : null,
      };
    });
  }
  add(token: string, groupId: string, accountId: string) {
    return this.authorized(token, true, async (c, i, u) => {
      const g = await this.group(c, i, groupId);
      const account = (
        await c.query<{ active: boolean }>(
          `SELECT a.active FROM auluniva.student_accounts a
      JOIN auluniva.institution_memberships im ON (im.institution_id,im.user_id)=(a.institution_id,a.user_id) AND im.role='student'
      WHERE a.institution_id=$1 AND a.id=$2`,
          [i, accountId],
        )
      ).rows[0];
      if (!account) throw absent();
      if (!g.active || !account.active) throw conflict();
      const id = (
        await c.query<{ id: string }>(
          'INSERT INTO auluniva.teaching_group_members(institution_id,group_id,account_id) VALUES($1,$2,$3) RETURNING id',
          [i, groupId, accountId],
        )
      ).rows[0].id;
      const m = await this.member(c, i, groupId, id);
      await this.event(c, i, u, groupId, m, 'member.added', {
        after: { active: true, version: 1 },
      });
      return { member: project(m, g) };
    });
  }
  update(token: string, groupId: string, id: string, input: { active: boolean; version: number }) {
    return this.authorized(token, true, async (c, i, u) => {
      const g = await this.group(c, i, groupId),
        before = await this.member(c, i, groupId, id);
      if (
        before.version !== input.version ||
        (input.active && (!g.active || !before.account_active))
      )
        throw conflict();
      await c.query(
        'UPDATE auluniva.teaching_group_members SET active=$4,version=version+1,updated_at=now() WHERE institution_id=$1 AND group_id=$2 AND id=$3',
        [i, groupId, id, input.active],
      );
      const m = await this.member(c, i, groupId, id);
      await this.event(c, i, u, groupId, m, 'member.updated', {
        before: { active: before.active, version: before.version },
        after: { active: m.active, version: m.version },
      });
      return { member: project(m, g) };
    });
  }
  enroll(token: string, groupId: string, id: string, input: GroupEnrollmentInput) {
    return this.authorized(
      token,
      true,
      async (c, i, u) => {
        const g = await this.group(c, i, groupId),
          m = await this.member(c, i, groupId, id);
        const changed = () =>
          new ConflictException({
            errorCode: 'GROUP_ENROLLMENT_CONFLICT',
            message: 'La matrícula o el grupo cambiaron. Revisa los datos antes de confirmar.',
          });
        if (
          !g.active ||
          !m.active ||
          !m.account_active ||
          g.version !== input.groupVersion ||
          m.version !== input.memberVersion ||
          !g.course_id ||
          g.course_id !== input.courseId
        )
          throw changed();
        if (m.enrollment_id) {
          if (
            m.enrollment_active ||
            !input.enrollment ||
            m.enrollment_id !== input.enrollment.id ||
            m.enrollment_version !== input.enrollment.version
          )
            throw changed();
          await changeCourseEnrollmentState(
            c,
            i,
            u,
            {
              id: m.enrollment_id,
              account_id: m.account_id,
              course_id: g.course_id,
              active: false,
              version: m.enrollment_version!,
            },
            true,
            { groupId, memberId: id },
          );
        } else {
          if (input.enrollment !== null) throw changed();
          await createCourseEnrollment(c, i, u, m.account_id, g.course_id, {
            groupId,
            memberId: id,
          });
        }
        return { member: project(await this.member(c, i, groupId, id), g) };
      },
      ['group:enrollment:manage', 'student:manage'],
    );
  }
}
