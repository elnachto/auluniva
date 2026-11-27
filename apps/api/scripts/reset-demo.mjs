import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const demoEmails = [
  'admin@demo.auluniva.test',
  'docente@demo.auluniva.test',
  'ana.quispe@demo.auluniva.test',
  'mateo.vargas@demo.auluniva.test',
  'sofia.rojas@demo.auluniva.test',
  'diego.mamani@demo.auluniva.test',
  'valeria.chavez@demo.auluniva.test',
  'lucas.flores@demo.auluniva.test',
];

export function validateReset(databaseUrl, args) {
  if (args.length !== 1 || args[0] !== '--yes')
    throw new Error('Confirmación obligatoria: pnpm demo:reset --yes. Elimina el progreso demo.');
  let url;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error('Falta una URL PostgreSQL válida.');
  }
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !/^auluniva_[a-zA-Z0-9_]+$/.test(decodeURIComponent(url.pathname.slice(1)))
  )
    throw new Error('Bloqueado: demo:reset solo admite bases auluniva_*.');
  return databaseUrl;
}

export async function clearDemo(client) {
  await client.query("SET LOCAL lock_timeout = '5s'");
  await client.query('SELECT pg_advisory_xact_lock(1791417600)');
  const installation = await client.query(`
    SELECT i.id, i.code FROM auluniva.installation_settings s
    JOIN auluniva.institutions i ON i.id=s.institution_id WHERE s.singleton=true FOR UPDATE OF s`);
  if (!installation.rowCount) {
    const existing = await client.query('SELECT 1 FROM auluniva.institutions LIMIT 1');
    if (existing.rowCount)
      throw new Error('Instalación sin configurar con instituciones existentes.');
    return;
  }
  const institution = installation.rows[0];
  if (institution.code !== 'demo') throw new Error('La instalación no es la institución demo.');
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
    institution.id,
  ]);
  const foreign = await client.query(
    `
    SELECT 1 FROM auluniva.institution_memberships m JOIN auluniva.users u ON u.id=m.user_id
    WHERE m.institution_id=$1 AND NOT (lower(u.email)=ANY($2::text[])) LIMIT 1`,
    [institution.id, demoEmails],
  );
  if (foreign.rowCount)
    throw new Error('La institución contiene cuentas ajenas a la demo; reinicio rechazado.');
  const shared = await client.query(
    `SELECT 1 FROM auluniva.institution_memberships m
    JOIN auluniva.users u ON u.id=m.user_id WHERE m.institution_id<>$1
    AND lower(u.email)=ANY($2::text[]) LIMIT 1`,
    [institution.id, demoEmails],
  );
  if (shared.rowCount) throw new Error('Las cuentas demo tienen pertenencias en otra institución.');
  const courses = await client.query(
    `
    SELECT id FROM auluniva.courses WHERE institution_id=$1
    AND lower(code)=ANY($2::text[]) FOR UPDATE`,
    [institution.id, ['sis-112', 'sis-211', 'sis-122']],
  );
  const scope = [institution.id, courses.rows.map((row) => row.id)];
  for (const table of ['submission_events', 'submission_attachments', 'submission_feedback'])
    await client.query(
      `DELETE FROM auluniva.${table} WHERE institution_id=$1 AND course_id=ANY($2::uuid[])`,
      scope,
    );
  const versions = await client.query(
    `SELECT DISTINCT version FROM auluniva.submission_grade_revisions
    WHERE institution_id=$1 AND course_id=ANY($2::uuid[]) ORDER BY version DESC`,
    scope,
  );
  for (const { version } of versions.rows)
    await client.query(
      `DELETE FROM auluniva.submission_grade_revisions
      WHERE institution_id=$1 AND course_id=ANY($2::uuid[]) AND version=$3`,
      [...scope, version],
    );
  for (const table of [
    'assignment_submissions',
    'assignment_events',
    'course_assignments',
    'quiz_attempt_answers',
    'quiz_attempts',
    'course_quiz_items',
    'course_quizzes',
    'course_quiz_questions',
    'forum_posts',
    'forum_topics',
    'course_forums',
    'course_grade_categories',
  ])
    await client.query(
      `DELETE FROM auluniva.${table} WHERE institution_id=$1 AND course_id=ANY($2::uuid[])`,
      scope,
    );
  for (const table of ['notifications', 'sessions'])
    await client.query(
      `DELETE FROM auluniva.${table} WHERE institution_id=$1
      AND user_id IN (SELECT id FROM auluniva.users WHERE lower(email)=ANY($2::text[]))`,
      [institution.id, demoEmails],
    );
  await client.query(
    `UPDATE auluniva.institution_memberships SET activated_at=now()
    WHERE institution_id=$1 AND user_id IN (SELECT id FROM auluniva.users WHERE lower(email)=ANY($2::text[]))`,
    [institution.id, demoEmails],
  );
  for (const table of ['student_accounts', 'teaching_accounts'])
    await client.query(
      `UPDATE auluniva.${table} SET active=true WHERE institution_id=$1
      AND user_id IN (SELECT id FROM auluniva.users WHERE lower(email)=ANY($2::text[]))`,
      [institution.id, demoEmails],
    );
  await client.query(
    `UPDATE auluniva.teachers SET active=true WHERE institution_id=$1
    AND lower(email)='docente@demo.auluniva.test'`,
    [institution.id],
  );
  await client.query(
    'UPDATE auluniva.course_enrollments SET active=true WHERE institution_id=$1 AND course_id=ANY($2::uuid[])',
    scope,
  );
  await client.query('DELETE FROM auluniva.auth_attempts WHERE key_hash=ANY($1::text[])', [
    demoEmails.map((email) => createHash('sha256').update(`account:${email}`).digest('hex')),
  ]);
}

export async function resetDemo(databaseUrl, args) {
  validateReset(databaseUrl, args);
  const { seedDemo } = await import('./seed-demo.mjs');
  await seedDemo(databaseUrl, { beforeSeed: clearDemo });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const env = fileURLToPath(new URL('../.env.migration', import.meta.url));
    if (existsSync(env)) process.loadEnvFile(env);
    const args = process.argv.slice(2).filter((arg) => arg !== '--');
    await resetDemo(process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL, args);
    console.log('Demo reiniciada. Vuelve a iniciar sesión con las cuentas demo.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
