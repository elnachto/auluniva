import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { Client } from 'pg';
import { migrate } from './migrate.mjs';

const database = 'auluniva_claude';
const migration = parseEnv(readFileSync(new URL('../.env.migration', import.meta.url), 'utf8'));
const runtime = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
const ownerUrl = new URL(migration.MIGRATION_DATABASE_URL);
const runtimeUrl = new URL(runtime.DATABASE_URL);
if (
  ownerUrl.pathname !== `/${database}` ||
  runtimeUrl.pathname !== `/${database}` ||
  decodeURIComponent(runtimeUrl.username) !== 'auluniva_app'
) {
  throw new Error('La configuración debe apuntar solo a auluniva_claude con el rol auluniva_app.');
}
const maintenanceUrl = new URL(ownerUrl);
maintenanceUrl.pathname = '/postgres';
const maintenance = new Client({
  connectionString: maintenanceUrl.href,
  connectionTimeoutMillis: 2000,
});

try {
  await maintenance.connect();
  const role = (
    await maintenance.query(
      "SELECT rolsuper,rolcreatedb,rolcreaterole,rolreplication,rolcanlogin FROM pg_roles WHERE rolname='auluniva_app'",
    )
  ).rows[0];
  if (
    !role ||
    role.rolsuper ||
    role.rolcreatedb ||
    role.rolcreaterole ||
    role.rolreplication ||
    !role.rolcanlogin
  ) {
    throw new Error(
      'El rol existente no coincide con infrastructure/postgres/init/001-app-role.sh.',
    );
  }
  const owner = (await maintenance.query('SELECT current_user AS name')).rows[0].name;
  const existing = (
    await maintenance.query(
      'SELECT pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=$1',
      [database],
    )
  ).rows[0];
  if (existing && existing.owner !== owner)
    throw new Error('La base aislada existente tiene otro propietario.');
  if (!existing) await maintenance.query('CREATE DATABASE auluniva_claude');
  await maintenance.query('GRANT CONNECT ON DATABASE auluniva_claude TO auluniva_app');
  const applied = await migrate(ownerUrl.href);
  console.log(`Base aislada preparada. Migraciones aplicadas: ${applied.length}.`);
} catch (error) {
  console.error('No se pudo preparar auluniva_claude:', error.code ?? error.message);
  process.exitCode = 1;
} finally {
  await maintenance.end();
}
