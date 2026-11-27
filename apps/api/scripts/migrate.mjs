import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runner } from 'node-pg-migrate';

export function migrate(databaseUrl) {
  return runner({
    databaseUrl,
    dir: fileURLToPath(new URL('../migrations', import.meta.url)),
    migrationsTable: 'schema_migrations',
    direction: 'up',
    singleTransaction: true,
    checkOrder: true,
    log: () => {},
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (existsSync('.env.migration')) process.loadEnvFile('.env.migration');
    if (!process.env.MIGRATION_DATABASE_URL) throw new Error('Falta MIGRATION_DATABASE_URL.');
    const applied = await migrate(process.env.MIGRATION_DATABASE_URL);
    console.log(`Migraciones aplicadas: ${applied.length}.`);
  } catch {
    console.error(
      'No se pudieron aplicar las migraciones. Comprueba PostgreSQL y .env.migration; utiliza el propietario de la base.',
    );
    process.exitCode = 1;
  }
}
