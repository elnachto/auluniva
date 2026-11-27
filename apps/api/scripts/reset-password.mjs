import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { hashPassword } from '../dist/modules/identity/identity.security.js';

export function createPrompt(input, output) {
  let muted = false;
  const echo = new Writable({
    write(chunk, encoding, done) {
      if (!muted) output.write(chunk, encoding);
      done();
    },
  });
  const terminal = Boolean(input.isTTY);
  const reader = createInterface({ input, output: echo, terminal });
  const lines = reader[Symbol.asyncIterator]();
  return {
    async ask(label, { hidden = false } = {}) {
      output.write(label);
      muted = hidden;
      try {
        const { value, done } = await lines.next();
        if (done) throw new Error('Operación cancelada. No se cambió nada.');
        return value;
      } finally {
        muted = false;
        if (hidden || !terminal) output.write('\n');
      }
    },
    close: () => reader.close(),
  };
}

export async function resetAccountPassword(client, email, password) {
  if (password.length < 15 || password.length > 128 || Buffer.byteLength(password, 'utf8') > 512)
    throw new Error('La contraseña debe tener entre 15 y 128 caracteres. No se cambió nada.');
  const hash = await hashPassword(password);
  await client.query('BEGIN');
  try {
    await client.query(
      'SELECT pg_advisory_xact_lock(hashtextextended(m.institution_id::text,1791673200)) FROM auluniva.institution_memberships m JOIN auluniva.users u ON u.id=m.user_id WHERE u.email=$1',
      [email],
    );
    const updated = await client.query(
      'UPDATE auluniva.users SET password_hash=$1 WHERE email=$2 RETURNING id',
      [hash, email],
    );
    if (updated.rowCount !== 1)
      throw new Error('No existe una cuenta con ese correo. No se cambió nada.');
    const { id } = updated.rows[0];
    const sessions = await client.query('DELETE FROM auluniva.sessions WHERE user_id=$1', [id]);
    await client.query(
      'UPDATE auluniva.password_resets SET revoked_at=now() WHERE user_id=$1 AND consumed_at IS NULL AND revoked_at IS NULL',
      [id],
    );
    await client.query('DELETE FROM auluniva.auth_attempts');
    await client.query('COMMIT');
    return { sessions: sessions.rowCount };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function main() {
  if (!process.env.MIGRATION_DATABASE_URL && existsSync('.env.migration'))
    process.loadEnvFile('.env.migration');
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) throw new Error('Falta MIGRATION_DATABASE_URL en apps/api/.env.migration.');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  let prompt;
  try {
    const { rows } = await client.query(`
      SELECT u.email, u.name, string_agg(DISTINCT m.role, ', ') AS roles,
        COALESCE(bool_or(m.activated_at IS NOT NULL), false) AS activada
      FROM auluniva.users u
      LEFT JOIN auluniva.institution_memberships m ON m.user_id = u.id
      GROUP BY u.id
      ORDER BY roles, u.email
    `);
    console.table(rows);
    prompt = createPrompt(process.stdin, process.stdout);
    const email = (await prompt.ask('Correo de la cuenta: ')).trim().toLowerCase();
    const password = await prompt.ask('Nueva contraseña (15 a 128 caracteres): ', { hidden: true });
    if (password !== (await prompt.ask('Repite la contraseña: ', { hidden: true })))
      throw new Error('Las contraseñas no coinciden. No se cambió nada.');
    const { sessions } = await resetAccountPassword(client, email, password);
    console.log(`Contraseña actualizada. Sesiones cerradas: ${sessions}. Entra en /acceso.`);
  } finally {
    prompt?.close();
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
