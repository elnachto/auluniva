import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';

export const raiz = fileURLToPath(new URL('../../', import.meta.url));
export const salida = join(raiz, 'video-out');
export const puertoWeb = Number(process.env.DEMO_VIDEO_PUERTO_WEB ?? 3300);
export const puertoApi = Number(process.env.DEMO_VIDEO_PUERTO_API ?? 3301);
export const origen = `http://127.0.0.1:${puertoWeb}`;

const api = join(raiz, 'apps', 'api');
const web = join(raiz, 'apps', 'web');
const base = process.env.DEMO_VIDEO_BASE ?? 'auluniva_claude_video';

function urlLocal(texto) {
  const url = new URL(texto);
  if (!['127.0.0.1', 'localhost'].includes(url.hostname))
    throw new Error('La grabación solo admite PostgreSQL local.');
  if (!/^auluniva_[a-zA-Z0-9_]+$/.test(base))
    throw new Error('La base de la grabación debe llamarse auluniva_*.');
  url.pathname = `/${base}`;
  return url;
}

function configuracion() {
  const leer = (nombre) => {
    const ruta = join(api, nombre);
    if (!existsSync(ruta)) throw new Error(`Falta apps/api/${nombre}.`);
    return parseEnv(readFileSync(ruta, 'utf8'));
  };
  const propietario = leer('.env.migration');
  const ejecucion = leer('.env');
  return {
    propietario: urlLocal(propietario.MIGRATION_DATABASE_URL),
    aplicacion: urlLocal(ejecucion.DATABASE_URL),
  };
}

function ejecutar(orden, entorno = {}) {
  console.log(`> ${orden}`);
  const resultado = spawnSync(orden, {
    cwd: raiz,
    shell: true,
    stdio: 'inherit',
    env: { ...process.env, ...entorno },
  });
  if (resultado.status !== 0) throw new Error(`Falló: ${orden}`);
}

export function compilar() {
  ejecutar('pnpm --filter @auluniva/api build');
  ejecutar('pnpm --filter @auluniva/web build', {
    API_INTERNAL_URL: `http://127.0.0.1:${puertoApi}`,
  });
}

export async function prepararDatos() {
  const { propietario, aplicacion } = configuracion();
  const { Client } = createRequire(join(api, 'package.json'))('pg');
  const mantenimiento = new URL(propietario);
  mantenimiento.pathname = '/postgres';
  const cliente = new Client({
    connectionString: mantenimiento.href,
    connectionTimeoutMillis: 5000,
  });
  await cliente.connect();
  try {
    const existe = await cliente.query('SELECT 1 FROM pg_database WHERE datname=$1', [base]);
    if (!existe.rowCount) await cliente.query(`CREATE DATABASE ${base}`);
    const rol = decodeURIComponent(aplicacion.username);
    if (!/^[a-z_]+$/.test(rol)) throw new Error('Rol de aplicación no válido.');
    await cliente.query(`GRANT CONNECT ON DATABASE ${base} TO ${rol}`);
  } finally {
    await cliente.end();
  }
  const { migrate } = await import(pathToFileURL(join(api, 'scripts', 'migrate.mjs')).href);
  const aplicadas = await migrate(propietario.href);
  console.log(`Base ${base}: ${aplicadas.length} migraciones nuevas.`);
  const entorno = { MIGRATION_DATABASE_URL: propietario.href, DATABASE_URL: propietario.href };
  ejecutar('pnpm demo:reset --yes', entorno);
  if (existsSync(join(api, 'scripts', 'seed-semestre.mjs')))
    ejecutar('node apps/api/scripts/seed-semestre.mjs', entorno);
}

function puertoLibre(puerto) {
  return new Promise((resolver, rechazar) => {
    const servidor = createServer();
    servidor.once('error', () => rechazar(new Error(`El puerto ${puerto} ya está ocupado.`)));
    servidor.listen(puerto, '127.0.0.1', () => servidor.close(resolver));
  });
}

async function esperar(url, proceso) {
  const limite = Date.now() + 90000;
  while (Date.now() < limite) {
    if (proceso.exitCode !== null) throw new Error(`Un servidor terminó antes de ${url}.`);
    try {
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (respuesta.ok) return;
    } catch {
      await new Promise((resolver) => setTimeout(resolver, 500));
      continue;
    }
    await new Promise((resolver) => setTimeout(resolver, 500));
  }
  throw new Error(`Sin respuesta en ${url}.`);
}

function lanzar(nombre, directorio, argumentos, entorno) {
  const registro = createWriteStream(join(salida, 'registros', `${nombre}.log`));
  const proceso = spawn(process.execPath, argumentos, {
    cwd: directorio,
    env: { ...process.env, ...entorno },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  proceso.stdout.pipe(registro, { end: false });
  proceso.stderr.pipe(registro, { end: false });
  return proceso;
}

function terminar(proceso) {
  if (proceso.exitCode !== null) return;
  if (process.platform === 'win32')
    spawnSync('taskkill', ['/PID', String(proceso.pid), '/T', '/F'], { stdio: 'ignore' });
  else proceso.kill('SIGTERM');
}

export async function levantar() {
  const { aplicacion } = configuracion();
  mkdirSync(join(salida, 'registros'), { recursive: true });
  await puertoLibre(puertoApi);
  await puertoLibre(puertoWeb);
  const procesos = [];
  const detener = () => procesos.forEach(terminar);
  try {
    const servidorApi = lanzar('api', api, ['dist/main.js'], {
      NODE_ENV: 'development',
      HTTP_HOST: '127.0.0.1',
      PORT: String(puertoApi),
      DATABASE_URL: aplicacion.href,
      WEB_ORIGIN: origen,
      SWAGGER_ENABLED: 'true',
      TRUST_PROXY: 'false',
    });
    procesos.push(servidorApi);
    await esperar(`http://127.0.0.1:${puertoApi}/api/v1/health/ready`, servidorApi);
    const servidorWeb = lanzar(
      'web',
      web,
      [
        join(web, 'node_modules', 'next', 'dist', 'bin', 'next'),
        'start',
        '--hostname',
        '127.0.0.1',
        '--port',
        String(puertoWeb),
      ],
      {
        NODE_ENV: 'production',
        API_INTERNAL_URL: `http://127.0.0.1:${puertoApi}`,
        PUBLIC_DEMO_ACCOUNTS: 'false',
      },
    );
    procesos.push(servidorWeb);
    await esperar(`${origen}/acceso`, servidorWeb);
  } catch (error) {
    detener();
    throw error;
  }
  return detener;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const detener = { actual: () => {} };
  try {
    compilar();
    await prepararDatos();
    detener.actual = await levantar();
    console.log(`Instancia de ensayo en ${origen}. Ctrl+C para apagarla.`);
    process.on('SIGINT', () => {
      detener.actual();
      process.exit(0);
    });
  } catch (error) {
    detener.actual();
    console.error(error.message);
    process.exitCode = 1;
  }
}
