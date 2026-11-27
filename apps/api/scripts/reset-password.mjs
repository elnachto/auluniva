import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import pg from 'pg';
import { hashPassword } from '../dist/modules/identity/identity.security.js';

if (existsSync('.env.migration')) process.loadEnvFile('.env.migration');
const url = process.env.MIGRATION_DATABASE_URL;
if (!url) throw new Error('Falta MIGRATION_DATABASE_URL en apps/api/.env.migration.');

const client = new pg.Client({ connectionString: url });
const rl = createInterface({ input: stdin, output: stdout });
await client.connect();

try {
  const { rows } = await client.query(`
    SELECT u.email, u.name, string_agg(DISTINCT m.role, ', ') AS roles
    FROM auluniva.users u
    LEFT JOIN auluniva.institution_memberships m ON m.user_id = u.id
    GROUP BY u.id
    ORDER BY roles, u.email
  `);
  console.table(rows);

  const email = (await rl.question('Correo de la cuenta: ')).trim().toLowerCase();
  const password = await rl.question('Nueva contraseña (15 a 128 caracteres): ');
  if (password.length < 15 || password.length > 128) {
    throw new Error('La contraseña debe tener entre 15 y 128 caracteres.');
  }

  await client.query('BEGIN');
  const updated = await client.query(
    'UPDATE auluniva.users SET password_hash = $1 WHERE email = $2 RETURNING id',
    [await hashPassword(password), email],
  );
  if (updated.rowCount !== 1) throw new Error('No existe una cuenta con ese correo.');
  await client.query('DELETE FROM auluniva.sessions WHERE user_id = $1', [updated.rows[0].id]);
  await client.query('DELETE FROM auluniva.auth_attempts');
  await client.query('COMMIT');
  console.log('Contraseña actualizada. Ya puedes entrar en /acceso.');
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await client.end();
}
