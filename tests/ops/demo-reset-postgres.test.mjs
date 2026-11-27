import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { migrate } from '../../apps/api/scripts/migrate.mjs';
import { seedDemo } from '../../apps/api/scripts/seed-demo.mjs';
import { resetDemo, clearDemo } from '../../apps/api/scripts/reset-demo.mjs';

const require = createRequire(new URL('../../apps/api/package.json', import.meta.url));
const { Client } = require('pg');

test('reinicio real: fixtures, aislamiento, rollback, repetición y rechazo de institución ajena', async () => {
  const env = new URL('../../apps/api/.env.migration', import.meta.url);
  if (existsSync(env)) process.loadEnvFile(env);
  const source = new URL(process.env.MIGRATION_DATABASE_URL);
  const dbName = 'auluniva_test_' + randomBytes(6).toString('hex');
  const maintenance = new Client({ connectionString: source.href });
  await maintenance.connect();
  let owner;
  let created = false;
  const oldStorage = process.env.FILE_STORAGE_DIR;
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join, resolve, relative, isAbsolute } = await import('node:path');
  const storage = await mkdtemp(join(tmpdir(), 'auluniva-reset-test-'));
  process.env.FILE_STORAGE_DIR = storage;
  try {
    await maintenance.query(`CREATE DATABASE "${dbName}"`);
    created = true;
    source.pathname = '/' + dbName;
    await migrate(source.href);
    await resetDemo(source.href, ['--yes']);
    owner = new Client({ connectionString: source.href });
    await owner.connect();
    const counts = async () => {
      const result = {};
      for (const table of [
        'quiz_attempts',
        'quiz_attempt_answers',
        'assignment_submissions',
        'submission_grade_revisions',
        'forum_topics',
        'forum_posts',
        'notifications',
      ])
        result[table] = (
          await owner.query(`SELECT count(*)::int AS n FROM auluniva.${table}`)
        ).rows[0].n;
      return result;
    };
    const baseline = await counts();
    assert.equal(baseline.quiz_attempts, 9);
    assert.equal(baseline.assignment_submissions, 12);
    await owner.query('UPDATE auluniva.notifications SET read_at=now()');
    await owner.query(
      `UPDATE auluniva.quiz_attempts SET manual_score_units=100,total_score_units=auto_score_units+100`,
    );
    await owner.query(`INSERT INTO auluniva.submission_grade_revisions
      (institution_id,course_id,assignment_id,submission_id,version,score_units,reason,author_user_id)
      SELECT institution_id,course_id,assignment_id,submission_id,2,100,'ensayo',author_user_id
      FROM auluniva.submission_grade_revisions WHERE version=1`);
    const modified = await counts();
    await assert.rejects(
      seedDemo(source.href, {
        beforeSeed: async (client) => {
          await clearDemo(client);
          throw new Error('rollback de prueba');
        },
      }),
      /rollback de prueba/,
    );
    assert.deepEqual(await counts(), modified);
    await resetDemo(source.href, ['--yes']);
    assert.deepEqual(await counts(), baseline);
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.notifications WHERE read_at IS NOT NULL',
        )
      ).rows[0].n,
      0,
    );
    assert.equal(
      (
        await owner.query(`SELECT count(*)::int AS n FROM auluniva.quiz_attempts q
      JOIN auluniva.student_accounts s ON s.id=q.account_id JOIN auluniva.users u ON u.id=s.user_id
      WHERE u.email='ana.quispe@demo.auluniva.test'`)
      ).rows[0].n,
      0,
    );
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.course_quizzes WHERE close_at>now()',
        )
      ).rows[0].n,
      3,
    );
    await resetDemo(source.href, ['--yes']);
    assert.deepEqual(await counts(), baseline);
    await owner.query("UPDATE auluniva.institutions SET code='institucion-real'");
    await assert.rejects(resetDemo(source.href, ['--yes']), /no es la institución demo/);
    assert.deepEqual(await counts(), baseline);
  } finally {
    if (oldStorage === undefined) delete process.env.FILE_STORAGE_DIR;
    else process.env.FILE_STORAGE_DIR = oldStorage;
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(dbName))
      await maintenance.query(`DROP DATABASE "${dbName}" WITH (FORCE)`);
    await maintenance.end();
    const withinTmp = relative(resolve(tmpdir()), resolve(storage));
    if (
      !withinTmp.startsWith('..') &&
      !isAbsolute(withinTmp) &&
      withinTmp.startsWith('auluniva-reset-test-')
    )
      await rm(storage, { recursive: true, force: true });
  }
});
