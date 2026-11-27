import type { PoolClient } from 'pg';

export interface EnrollmentState {
  id: string;
  account_id: string;
  course_id: string;
  active: boolean;
  version: number;
}
export interface EnrollmentSource {
  groupId: string;
  memberId: string;
}
// Operaciones internas: el llamador autoriza, valida referencias y mantiene el
// bloqueo institucional durante toda la transacción, incluido el evento.
async function event(
  c: PoolClient,
  institution: string,
  actor: string,
  account: string,
  id: string,
  action: string,
  changes: object,
) {
  await c.query(
    'INSERT INTO auluniva.student_events(institution_id,account_id,actor_user_id,action,changes,enrollment_id) VALUES($1,$2,$3,$4,$5::jsonb,$6)',
    [institution, account, actor, action, JSON.stringify(changes), id],
  );
}
export async function createCourseEnrollment(
  c: PoolClient,
  institution: string,
  actor: string,
  account: string,
  course: string,
  source?: EnrollmentSource,
) {
  const id = (
    await c.query<{ id: string }>(
      'INSERT INTO auluniva.course_enrollments(institution_id,account_id,course_id) VALUES($1,$2,$3) RETURNING id',
      [institution, account, course],
    )
  ).rows[0].id;
  await event(c, institution, actor, account, id, 'enrollment.created', {
    courseId: course,
    active: true,
    version: 1,
    ...(source ? { source } : {}),
  });
  return id;
}
export async function changeCourseEnrollmentState(
  c: PoolClient,
  institution: string,
  actor: string,
  before: EnrollmentState,
  active: boolean,
  source?: EnrollmentSource,
) {
  await c.query(
    'UPDATE auluniva.course_enrollments SET active=$3,version=version+1,updated_at=now() WHERE institution_id=$1 AND id=$2',
    [institution, before.id, active],
  );
  await event(c, institution, actor, before.account_id, before.id, 'enrollment.updated', {
    before: { active: before.active, version: before.version },
    after: { active, version: before.version + 1 },
    ...(source ? { source } : {}),
  });
}
