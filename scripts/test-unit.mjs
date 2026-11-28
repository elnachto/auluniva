import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const apiUnitTests = [
  'cors.test.mjs',
  'files.test.mjs',
  'forums.test.mjs',
  'gradebook.test.mjs',
  'notifications.test.mjs',
  'problem-details.test.mjs',
  'quizzes.test.mjs',
  'rich-text.test.mjs',
  'submission-roster-input.test.mjs',
  'swagger.test.mjs',
  'swagger-http.test.mjs',
  'validation.test.mjs',
];

export const apiPostgresTests = [
  'academics.test.mjs',
  'admin-batch.test.mjs',
  'admin-reset.test.mjs',
  'announcements.test.mjs',
  'appearance.test.mjs',
  'assignment-units.test.mjs',
  'assignments.test.mjs',
  'course-structure.test.mjs',
  'courses.test.mjs',
  'dto-endpoints.test.mjs',
  'group-members.test.mjs',
  'identity.test.mjs',
  'installation.test.mjs',
  'integration.test.mjs',
  'organization-structure.test.mjs',
  'organization.test.mjs',
  'passwords.test.mjs',
  'proxy-trust.test.mjs',
  'responsibilities.test.mjs',
  'rich-text-security.test.mjs',
  'students.test.mjs',
  'subjects.test.mjs',
  'submissions.test.mjs',
  'teachers.test.mjs',
  'teaching.test.mjs',
];

export function testGroups(root = fileURLToPath(new URL('../', import.meta.url))) {
  const files = (directory) =>
    readdirSync(resolve(root, directory))
      .filter((name) => name.endsWith('.test.mjs'))
      .sort();
  const apiFiles = files('apps/api/test');
  const classified = [...apiUnitTests, ...apiPostgresTests];
  if (
    new Set(classified).size !== classified.length ||
    apiFiles.some((file) => !classified.includes(file)) ||
    classified.some((file) => !apiFiles.includes(file))
  )
    throw new Error(
      'Clasifica cada suite API nueva como unitaria o PostgreSQL en scripts/test-unit.mjs.',
    );
  return [
    { directory: 'apps/web', tests: files('apps/web/test').map((name) => 'test/' + name) },
    {
      directory: 'packages/appearance',
      tests: files('packages/appearance/test').map((name) => 'test/' + name),
    },
    {
      directory: 'packages/scheduling',
      tests: files('packages/scheduling/test').map((name) => 'test/' + name),
    },
    { directory: 'apps/api', tests: apiUnitTests.map((name) => 'test/' + name) },
    { directory: '.', tests: files('tests/repo').map((name) => 'tests/repo/' + name) },
  ].map((group) => ({ ...group, cwd: resolve(root, group.directory) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    for (const group of testGroups()) {
      console.log(`\nSuite sin PostgreSQL: ${group.directory} (${group.tests.length} archivos)`);
      const result = spawnSync(process.execPath, ['--test', ...group.tests], {
        cwd: group.cwd,
        stdio: 'inherit',
      });
      if (result.error || result.status !== 0)
        throw new Error(`Falló la suite ${group.directory}.`);
    }
    console.log('\nTodas las suites sin PostgreSQL terminaron correctamente.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
