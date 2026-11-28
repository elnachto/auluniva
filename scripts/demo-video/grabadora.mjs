import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { salida } from './entorno.mjs';
import { desplazarHasta, superposiciones } from './superposiciones.mjs';

export const cuadrosPorSegundo = 30;
export const tamano = { width: 1920, height: 1080 };
const vista = { width: 1536, height: 864 };
const escala = tamano.width / vista.width;
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';

export const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

function cargarPlaywright() {
  const carpeta = process.env.DEMO_VIDEO_PLAYWRIGHT || join(salida, 'herramientas');
  if (!existsSync(join(carpeta, 'node_modules', 'playwright')))
    throw new Error('Falta Playwright. Sigue la preparación de scripts/demo-video/README.md.');
  return createRequire(join(carpeta, 'package.json'))('playwright');
}

export function ejecutarFfmpeg(argumentos) {
  const resultado = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...argumentos], {
    stdio: 'inherit',
  });
  if (resultado.status !== 0) throw new Error('ffmpeg no pudo completar el montaje.');
}

export function comprobarFfmpeg() {
  if (spawnSync(ffmpeg, ['-version'], { stdio: 'ignore' }).status !== 0)
    throw new Error('No se encontró ffmpeg. Instálalo o define FFMPEG_PATH.');
}

async function codificar(pagina, destino) {
  const proceso = spawn(
    ffmpeg,
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-c:v',
      'mjpeg',
      '-framerate',
      String(cuadrosPorSegundo),
      '-i',
      '-',
      '-vf',
      'scale=1920:1080:in_range=full:out_range=tv,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-r',
      String(cuadrosPorSegundo),
      destino,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const cierre = once(proceso, 'close');
  let imagen;
  let inicio;
  let escritos = 0;
  const volcar = () => {
    if (!imagen) return;
    const debidos = Math.floor(((performance.now() - inicio) * cuadrosPorSegundo) / 1000);
    while (escritos < debidos) {
      proceso.stdin.write(imagen);
      escritos += 1;
    }
  };
  let recibido;
  const primero = new Promise((resolver) => (recibido = resolver));
  await pagina.screencast.start({
    size: tamano,
    quality: 92,
    onFrame: ({ data }) => {
      inicio ??= performance.now();
      volcar();
      imagen = data;
      recibido();
    },
  });
  await primero;
  const reloj = setInterval(volcar, 20);
  return {
    segundos: () => (performance.now() - inicio) / 1000,
    async detener() {
      await pagina.screencast.stop();
      clearInterval(reloj);
      volcar();
      proceso.stdin.end();
      const [codigo] = await cierre;
      if (codigo !== 0) throw new Error('ffmpeg no pudo codificar un segmento.');
      return escritos / cuadrosPorSegundo;
    },
  };
}

export async function crearEstudio() {
  const { chromium } = cargarPlaywright();
  const navegador = await chromium.launch({
    args: [`--force-device-scale-factor=${escala}`, '--hide-scrollbars'],
  });
  const partes = join(salida, 'partes');
  mkdirSync(partes, { recursive: true });
  const archivos = [];
  const solo = process.argv
    .filter((argumento) => argumento.startsWith('--solo='))
    .flatMap((argumento) => argumento.slice(7).split(','));
  const subtitulos = [];
  const fallos = [];
  let acumulado = 0;
  let grabacion = null;
  let abierto = null;

  const cerrarSubtitulo = () => {
    if (!abierto) return;
    abierto.fin = acumulado + grabacion.segundos();
    subtitulos.push(abierto);
    abierto = null;
  };

  function herramientas(pagina) {
    let punto = { x: 760, y: 620 };

    const subtitulo = async (texto) => {
      cerrarSubtitulo();
      if (texto) abierto = { texto, inicio: acumulado + grabacion.segundos() };
      await pagina.evaluate((valor) => window.demoVideo.subtitulo(valor), texto);
    };

    const revelar = async (objetivo, forzar = false) => {
      await objetivo.waitFor({ state: 'visible' });
      await objetivo.evaluate(desplazarHasta, forzar);
      await pausa(250);
    };

    const mover = async (objetivo) => {
      await revelar(objetivo);
      const caja = await objetivo.boundingBox();
      const destino = {
        x: caja.x + Math.min(caja.width / 2, 240),
        y: caja.y + caja.height / 2,
      };
      const distancia = Math.hypot(destino.x - punto.x, destino.y - punto.y);
      const pasos = Math.max(12, Math.min(38, Math.round(distancia / 22)));
      for (let i = 1; i <= pasos; i += 1) {
        const t = i / pasos;
        const suave = t * t * (3 - 2 * t);
        await pagina.mouse.move(
          punto.x + (destino.x - punto.x) * suave,
          punto.y + (destino.y - punto.y) * suave,
        );
        await pausa(14);
      }
      punto = destino;
      await pausa(220);
      return caja;
    };

    const clic = async (objetivo, despues = 600) => {
      const caja = await mover(objetivo);
      await objetivo.click({
        delay: 90,
        position: { x: Math.min(caja.width / 2, 240), y: caja.height / 2 },
      });
      await pausa(despues);
    };

    const teclear = async (texto, ritmo = 55) => {
      for (const letra of texto) {
        await pagina.keyboard.type(letra);
        await pausa(ritmo);
      }
    };

    const escribir = async (objetivo, texto, ritmo) => {
      await clic(objetivo, 200);
      await teclear(texto, ritmo);
      await pausa(350);
    };

    const atajo = async (letra) => {
      await pagina.evaluate((nombre) => window.demoVideo.tecla(nombre), letra.toUpperCase());
      await pausa(250);
      await pagina.keyboard.press(letra);
    };

    return { subtitulo, revelar, mover, clic, teclear, escribir, atajo };
  }

  async function segmento(nombre, preparar, escena) {
    if (solo.length && !solo.some((parte) => nombre.includes(parte))) return;
    console.log(`Grabando: ${nombre}`);
    const contexto = await navegador.newContext({
      viewport: vista,
      deviceScaleFactor: escala,
      locale: 'es-BO',
      timezoneId: 'America/La_Paz',
      colorScheme: 'light',
      acceptDownloads: true,
    });
    await contexto.addInitScript(superposiciones);
    const pagina = await contexto.newPage();
    pagina.setDefaultTimeout(20000);
    pagina.on('pageerror', (error) => fallos.push(`${nombre}: ${error.message}`));
    pagina.on('response', (respuesta) => {
      if (respuesta.status() >= 500 || respuesta.status() === 429)
        fallos.push(`${nombre}: HTTP ${respuesta.status()} ${new URL(respuesta.url()).pathname}`);
    });
    try {
      await preparar(pagina);
      const destino = join(partes, `${nombre}.mp4`);
      grabacion = await codificar(pagina, destino);
      try {
        await escena(pagina, herramientas(pagina));
        cerrarSubtitulo();
      } catch (error) {
        await pagina.screenshot({ path: join(salida, `fallo-${nombre}.png`) }).catch(() => {});
        await grabacion.detener().catch(() => {});
        throw error;
      }
      acumulado += await grabacion.detener();
      archivos.push(destino);
      console.log(`  acumulado ${acumulado.toFixed(1)} s`);
    } finally {
      await contexto.close();
    }
  }

  const marca = (segundos) => {
    const ms = Math.round(segundos * 1000);
    const dos = (n) => String(n).padStart(2, '0');
    return `${dos(Math.floor(ms / 3600000))}:${dos(Math.floor(ms / 60000) % 60)}:${dos(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
  };

  async function montar(nombre) {
    const lista = join(partes, 'lista.txt');
    writeFileSync(
      lista,
      archivos.map((archivo) => `file '${archivo.replaceAll('\\', '/')}'`).join('\n'),
    );
    const video = join(salida, `${nombre}.mp4`);
    ejecutarFfmpeg([
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      lista,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      video,
    ]);
    const srt = join(salida, `${nombre}.srt`);
    writeFileSync(
      srt,
      subtitulos
        .map((s, i) => {
          const fin = Math.min(s.fin, subtitulos[i + 1]?.inicio ?? s.fin) - 0.02;
          return `${i + 1}\n${marca(s.inicio)} --> ${marca(fin)}\n${s.texto}\n`;
        })
        .join('\n'),
      'utf8',
    );
    return { video, srt, segundos: acumulado };
  }

  return { segmento, montar, fallos, cerrar: () => navegador.close() };
}

export function marcaSvg(raiz) {
  const svg = readFileSync(join(raiz, 'apps', 'web', 'public', 'marca', 'auluniva.svg'));
  return `data:image/svg+xml;base64,${svg.toString('base64')}`;
}
