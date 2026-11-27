import type { PoolClient } from 'pg';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { IdentityService } from '../identity/identity.service.js';

export type Principal = Awaited<ReturnType<IdentityService['readSession']>>;
// La unión admite asignaciones superpuestas sin revelar ramas no autorizadas.
export const scopeSql = `WITH RECURSIVE scope(id,deep) AS (
  SELECT unit_id,include_descendants FROM auluniva.responsibilities
  WHERE institution_id=$1 AND user_id=$2 AND active AND $3=ANY(capabilities)
  UNION
  SELECT u.id,true FROM auluniva.organizational_units u JOIN scope p ON u.parent_id=p.id
  WHERE u.institution_id=$1 AND p.deep
), allowed AS (
  SELECT DISTINCT id FROM scope UNION SELECT id FROM auluniva.organizational_units WHERE institution_id=$1 AND $4::boolean
)`;
export const scopeValues = (session: Principal, permission: string) => [
  session.institution.id,
  session.user.id,
  permission,
  session.role === 'administrator',
];
export const scopeColumns =
  'u.id,u.name,u.code,u.kind,CASE WHEN u.parent_id IN (SELECT id FROM allowed) THEN u.parent_id ELSE NULL END AS parent_id,u.created_at,u.updated_at,u.version';
export const unitAbsent = () =>
  new NotFoundException({ errorCode: 'NOT_FOUND', message: 'La unidad no está disponible.' });
export async function requireUnit(
  client: PoolClient,
  session: Principal,
  id: string,
  permission: string,
) {
  if (!session.permissions.includes(permission))
    throw new ForbiddenException('No tienes permiso para esta acción.');
  if (
    !(
      await client.query(`${scopeSql} SELECT 1 FROM allowed WHERE id=$5`, [
        ...scopeValues(session, permission),
        id,
      ])
    ).rowCount
  )
    throw unitAbsent();
}
export async function moveAffectsResponsibilities(
  client: PoolClient,
  institution: string,
  id: string,
  parentId: string | null,
) {
  const result = await client.query(
    `WITH RECURSIVE moving(id) AS (
    SELECT id FROM auluniva.organizational_units WHERE institution_id=$1 AND id=$2
    UNION SELECT u.id FROM auluniva.organizational_units u JOIN moving p ON u.parent_id=p.id WHERE u.institution_id=$1
  ), inherited(id) AS (
    SELECT unit_id FROM auluniva.responsibilities WHERE institution_id=$1 AND active AND include_descendants
    UNION SELECT u.id FROM auluniva.organizational_units u JOIN inherited p ON u.parent_id=p.id WHERE u.institution_id=$1
  ) SELECT EXISTS (SELECT 1 FROM auluniva.responsibilities WHERE institution_id=$1 AND active AND unit_id IN (SELECT id FROM moving))
    OR EXISTS (SELECT 1 FROM inherited WHERE id=$2 OR id=$3::uuid) AS affected`,
    [institution, id, parentId],
  );
  return result.rows[0].affected as boolean;
}
