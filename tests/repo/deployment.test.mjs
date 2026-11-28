import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(new URL('../../package.json', import.meta.url));
const yaml = createRequire(require.resolve('eslint/package.json'))('js-yaml');
const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('Compose mantiene DB/API privadas y añade únicamente la entrada HTTPS del VPS', () => {
  const base = yaml.load(read('compose.prod.yaml'));
  const vps = yaml.load(read('compose.vps.yaml'));
  assert.equal(base.services.postgres.ports, undefined);
  assert.equal(base.services.api.ports, undefined);
  assert.equal(base.services.web.ports.length, 1);
  assert.ok(base.services.web.ports[0].startsWith('${WEB_BIND_HOST:-127.0.0.1}:'));
  assert.deepEqual(vps.services.caddy.ports, ['80:80', '443:443', '443:443/udp']);
  assert.ok(
    vps.services.caddy.volumes.some((volume) => volume.endsWith('/etc/caddy/Caddyfile:ro')),
  );
  for (const name of ['caddy_data', 'caddy_config']) assert.ok(Object.hasOwn(vps.volumes, name));
  assert.equal(base.services.api.environment.SWAGGER_ENABLED, '${SWAGGER_ENABLED:-false}');
  assert.equal(base.services.api.environment.TRUST_PROXY, undefined);
  assert.equal(vps.services.api.environment.TRUST_PROXY, 'true');
  assert.equal(vps.services.api.ports, undefined);
});

test('las redes separan la entrada pública de la base de datos', () => {
  const base = yaml.load(read('compose.prod.yaml'));
  const vps = yaml.load(read('compose.vps.yaml'));
  const networks = { ...base.services, caddy: vps.services.caddy };
  assert.deepEqual(
    Object.fromEntries(Object.entries(networks).map(([name, s]) => [name, s.networks])),
    {
      postgres: ['backend'],
      migrate: ['backend'],
      api: ['edge', 'backend'],
      web: ['edge'],
      caddy: ['edge'],
    },
  );
  assert.deepEqual(Object.keys(base.networks), ['edge', 'backend']);
  for (const override of Object.values(vps.services))
    assert.ok(!override.networks?.includes('backend'));
});

test('Caddy envía www al dominio principal conservando la ruta y anuncia HSTS', () => {
  const source = read('deploy/Caddyfile').replaceAll('\r\n', '\n');
  assert.match(source, /^www\.auluniva\.org \{$/m);
  assert.match(source, /^  redir https:\/\/auluniva\.org\{uri\} permanent$/m);
  assert.match(source, /^auluniva\.org \{$/m);
  const hsts = source.match(
    /^  header Strict-Transport-Security "max-age=15552000; includeSubDomains"$/gm,
  );
  assert.equal(hsts.length, 2);
  assert.doesNotMatch(source, /preload/);
});

test('Git ignora datos privados y conserva las plantillas de entorno', () => {
  const paths = [
    '.env',
    '.env.production',
    'apps/api/.env',
    'apps/web/.env.local',
    'storage/demo.pdf',
    'apps/api/storage/files/demo.pdf',
    'volumes/data',
    'pgdata/PG_VERSION',
    '.ucb26-transfer/export.json',
    '.cloudflared/cert.pem',
  ];
  const ignored = execFileSync('git', ['check-ignore', '--no-index', ...paths], {
    cwd: root,
    encoding: 'utf8',
  })
    .trim()
    .split(/\r?\n/);
  assert.deepEqual(ignored, paths);
  for (const template of [
    '.env.example',
    '.env.production.example',
    'apps/api/.env.example',
    'apps/api/.env.migration.example',
  ]) {
    assert.equal(
      spawnSync('git', ['check-ignore', '--no-index', template], { cwd: root }).status,
      1,
      template,
    );
  }
});

test('el script preparado preserva volúmenes y usa finales LF', () => {
  const source = read('deploy/vps-setup.sh');
  assert.ok(source.startsWith('#!/usr/bin/env bash\n'));
  assert.ok(!source.includes('\r'));
  assert.doesNotMatch(source, /down\s+-v|volume\s+(rm|prune)|rm\s+-rf/);
  assert.ok(source.includes('NODE_ENV=production'));
  assert.ok(source.includes('WEB_ORIGIN=https://auluniva.org'));
  assert.ok(source.includes('SWAGGER_ENABLED=false'));
});

test('la demo pública mantiene el mismo nombre en plantillas, script y guía antes de arrancar', () => {
  const source = read('deploy/vps-setup.sh');
  assert.ok(source.includes('POSTGRES_DB=auluniva_demo'));
  const guard = source.indexOf('if [ "$database_name" != auluniva_demo ]');
  assert.ok(guard > 0 && guard < source.indexOf('"${compose[@]}" up --build'));
  assert.match(read('.env.production.example'), /^POSTGRES_DB=auluniva_demo$/m);
  assert.match(read('apps/api/.env.production.example'), /DATABASE_URL=.*\/auluniva_demo$/m);
  assert.ok(!read('docs/entrega/despliegue-auluniva-org.md').includes('auluniva_demo_*'));
});
