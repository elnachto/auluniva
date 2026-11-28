import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { apiPostgresTests, apiUnitTests, testGroups } from './test-unit.mjs';

testGroups();
const api = fileURLToPath(new URL('../apps/api/', import.meta.url));
const c8 = fileURLToPath(new URL('../apps/api/node_modules/c8/bin/c8.js', import.meta.url));
const tests = [...apiUnitTests, ...apiPostgresTests].map((name) => 'test/' + name);
const result = spawnSync(
  process.execPath,
  [c8, process.execPath, '--test', '--test-concurrency=1', ...tests],
  { cwd: api, stdio: 'inherit' },
);
process.exitCode = result.status ?? 1;
