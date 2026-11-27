import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import { digest } from './identity.security.js';

export function revokePasswordResets(client: PoolClient, institution: string, userId: string) {
  return client.query(
    'UPDATE auluniva.password_resets SET revoked_at=now() WHERE institution_id=$1 AND user_id=$2 AND consumed_at IS NULL AND revoked_at IS NULL',
    [institution, userId],
  );
}

export async function issuePasswordReset(
  client: PoolClient,
  target: {
    institution: string;
    actor: string;
    userId: string;
    studentAccountId: string | null;
    teachingAccountId: string | null;
  },
) {
  await revokePasswordResets(client, target.institution, target.userId);
  const token = randomBytes(32).toString('base64url');
  const saved = await client.query<{ expires_at: Date }>(
    "INSERT INTO auluniva.password_resets(institution_id,user_id,student_account_id,teaching_account_id,created_by,token_hash,expires_at) VALUES($1,$2,$3,$4,$5,$6,now()+interval '72 hours') RETURNING expires_at",
    [
      target.institution,
      target.userId,
      target.studentAccountId,
      target.teachingAccountId,
      target.actor,
      digest(token),
    ],
  );
  return { reset: { token, expiresAt: saved.rows[0].expires_at.toISOString() } };
}
