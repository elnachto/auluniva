import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { testGroups, apiUnitTests, apiPostgresTests } from '../../scripts/test-unit.mjs';

const require = createRequire(new URL('../../package.json', import.meta.url));
const yaml = createRequire(require.resolve('eslint/package.json'))('js-yaml');
const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('CI filtra main, limita permisos y condiciona PostgreSQL a un script real', () => {
  const workflow = yaml.load(read('.github/workflows/ci.yml'));
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.deepEqual(workflow.on.pull_request.branches, ['main']);
  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.equal(workflow.jobs.integration.services.postgres.image, 'postgres:18');
  assert.equal(
    workflow.jobs.integration.if,
    "${{ needs.checks.outputs.integration_available == 'true' }}",
  );
  const commands = workflow.jobs.integration.steps.map((step) => step.run ?? '').join('\n');
  assert.ok(commands.includes('infrastructure/postgres/init/001-app-role.sh'));
  assert.ok(commands.includes('pnpm db:migrate'));
  assert.ok(commands.includes('pnpm test:integration'));
  assert.ok(commands.includes('pnpm test:coverage'));
  const report = workflow.jobs.integration.steps.find((step) =>
    step.uses?.startsWith('actions/upload-artifact@'),
  );
  assert.equal(report.with.path, 'apps/api/coverage');
  const checks = workflow.jobs.checks.steps;
  assert.ok(checks.some((step) => step.run === 'pnpm install --frozen-lockfile'));
  assert.ok(checks.some((step) => step.with?.cache === 'pnpm'));
  for (const command of ['pnpm lint', 'pnpm typecheck', 'pnpm test:unit'])
    assert.ok(checks.some((step) => step.run === command));
});

test('el ejecutor cubre suites reales y separa las que crean bases PostgreSQL', () => {
  const groups = testGroups();
  assert.equal(groups.length, 5);
  assert.ok(groups.every((group) => group.tests.length));
  assert.ok(apiUnitTests.includes('swagger-http.test.mjs'));
  assert.ok(apiPostgresTests.includes('rich-text-security.test.mjs'));
  assert.ok(apiUnitTests.every((file) => !apiPostgresTests.includes(file)));
});
