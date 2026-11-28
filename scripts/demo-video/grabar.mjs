import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compilar, levantar, origen, prepararDatos, raiz, salida } from './entorno.mjs';
import { comprobarFfmpeg, crearEstudio, ejecutarFfmpeg, marcaSvg, pausa } from './grabadora.mjs';
import { desplazarAlFinal } from './superposiciones.mjs';

const nombreVideo = 'auluniva-demo';
const parcial = process.argv.some((argumento) => argumento.startsWith('--solo='));
const cuentas = {
  estudiante: { correo: 'ana.quispe@demo.auluniva.test', variable: 'DEMO_CLAVE_ESTUDIANTE' },
  docente: { correo: 'docente@demo.auluniva.test', variable: 'DEMO_CLAVE_DOCENTE' },
  admin: { correo: 'admin@demo.auluniva.test', variable: 'DEMO_CLAVE_ADMIN' },
};
const secretos = [];

function cargarClaves() {
  let documento = '';
  const leer = () =>
    (documento ||= readFileSync(join(raiz, 'docs', 'sprint', 'cuentas-demo.md'), 'utf8'));
  for (const cuenta of Object.values(cuentas)) {
    let clave = process.env[cuenta.variable];
    if (!clave) {
      const fila = leer()
        .split(/\r?\n/)
        .find((linea) => linea.includes(`\`${cuenta.correo}\``));
      clave = fila?.match(/`[^`]+`\s*\|\s*`([^`]+)`/)?.[1];
    }
    if (!clave) throw new Error(`Falta la clave de ${cuenta.correo}: define ${cuenta.variable}.`);
    cuenta.clave = clave;
    secretos.push(clave);
  }
}

const censurar = (texto) =>
  secretos.reduce((resultado, clave) => resultado.replaceAll(clave, '********'), String(texto));

const visible = (localizador) => localizador.filter({ visible: true }).first();
const enlaceMenu = (pagina, nombre) =>
  visible(pagina.getByRole('navigation').getByRole('link', { name: nombre, exact: true }));
const pestana = (pagina, nombre) => {
  const opciones = typeof nombre === 'string' ? { name: nombre, exact: true } : { name: nombre };
  return visible(pagina.getByRole('tab', opciones).or(pagina.getByRole('button', opciones)));
};
const boton = (pagina, nombre) => visible(pagina.getByRole('button', { name: nombre }));
const deTarea = (pagina, titulo, nombre) => {
  const accion = pagina.getByRole('button', { name: nombre, exact: true });
  return pagina
    .locator('article, li, section, div')
    .filter({ has: pagina.getByRole('heading', { name: titulo }) })
    .filter({ has: accion })
    .last()
    .getByRole('button', { name: nombre, exact: true });
};
const reposar = async (pagina, ms) => {
  await pagina.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
  await pausa(ms);
};

async function abrirAcceso(pagina) {
  await pagina.goto(`${origen}/acceso`);
  await pagina.locator('form input[type=email]').waitFor();
  await reposar(pagina, 800);
}

async function acceder(pagina, h, cuenta) {
  const correo = pagina.locator('form input[type=email]');
  const clave = pagina.locator('form input[autocomplete="current-password"]');
  await h.escribir(correo, cuenta.correo, 45);
  await h.clic(clave, 200);
  assert.equal(await clave.getAttribute('type'), 'password');
  await h.teclear(cuenta.clave, 55);
  await pausa(500);
  await h.clic(pagina.locator('form button[type=submit]'), 0);
  await pagina.waitForURL((url) => !url.pathname.startsWith('/acceso'));
  await reposar(pagina, 900);
}

async function abrirCurso(pagina, h, nombre) {
  await h.clic(enlaceMenu(pagina, 'Cursos'), 0);
  await pagina.waitForURL(/\/cursos$/);
  await reposar(pagina, 900);
  await h.clic(visible(pagina.getByRole('link', { name: nombre })), 0);
  await pagina.waitForURL(/\/cursos\/[0-9a-f-]{36}$/);
  await reposar(pagina, 900);
}

async function tarjeta(pagina, titulo, lineas) {
  await pagina.goto(origen);
  await reposar(pagina, 800);
  await pagina.evaluate(
    ({ logo, titulo: encabezado, lineas: textos }) => {
      const fuenteTitulo = getComputedStyle(document.querySelector('h1')).fontFamily;
      const fuenteTexto = getComputedStyle(document.body).fontFamily;
      const panel = document.createElement('div');
      panel.setAttribute('popover', 'manual');
      panel.style.cssText =
        'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;text-align:center;';
      const imagen = document.createElement('img');
      imagen.src = logo;
      imagen.style.cssText = 'height:110px;';
      const principal = document.createElement('div');
      principal.textContent = encabezado;
      principal.style.cssText = `font:700 60px/1.15 ${fuenteTitulo};color:#242424;letter-spacing:-1px;`;
      panel.append(imagen, principal);
      for (const texto of textos) {
        const linea = document.createElement('div');
        linea.textContent = texto;
        linea.style.cssText = `font:500 30px/1.3 ${fuenteTexto};color:#ce3225;`;
        panel.appendChild(linea);
      }
      document.documentElement.appendChild(panel);
      panel.showPopover();
    },
    { logo: marcaSvg(raiz), titulo, lineas },
  );
  await pagina.locator('img[src^="data:image/svg"]').evaluate((imagen) => imagen.decode());
  await pausa(500);
}

async function prepararPortada(pagina) {
  await pagina.goto(origen);
  await reposar(pagina, 500);
  await pagina.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolver) => setTimeout(resolver, 120));
    }
    await Promise.all([...document.images].map((imagen) => imagen.decode().catch(() => undefined)));
    scrollTo({ top: 0, behavior: 'instant' });
  });
  await reposar(pagina, 1200);
}

async function portada(pagina, h) {
  await h.subtitulo('Portada pública: un LMS libre que cada institución puede personalizar');
  await pausa(5000);
  const secciones = [
    ['Un LMS real. Listo para recorrer.', 'Qué hace hoy: aula, tareas, cuestionarios y más'],
    ['Que se sienta como tu casa.', 'Personalización visual de la institución'],
    ['Lo que ya funciona. Y lo que sigue.', 'Alcance honesto: lo que existe y lo que falta'],
  ];
  for (const [titulo, texto] of secciones) {
    await h.subtitulo(texto);
    await h.revelar(pagina.getByRole('heading', { name: titulo }), true);
    await pausa(3800);
  }
  await h.subtitulo('Desde la portada se entra a la demo');
  const demo = visible(pagina.getByRole('link', { name: /Probar la demo/ }));
  await h.clic(demo, 0);
  await pagina.waitForURL(/\/acceso/);
  await reposar(pagina, 2500);
}

async function estudiante(pagina, h) {
  await h.subtitulo('Estudiante: Ana Quispe entra a su aula');
  await acceder(pagina, h, cuentas.estudiante);
  await h.subtitulo('El aula empieza por lo que vence pronto');
  await pausa(3500);
  await h.revelar(pagina.getByRole('heading', { name: 'Tus cursos activos' }), true);
  await pausa(2500);

  await h.subtitulo('SIS-215 Tecnologías Web II: el curso de esta materia');
  await abrirCurso(pagina, h, 'Tecnologías Web II');
  await pausa(3000);
  await h.subtitulo('Unidades publicadas con materiales y tareas del semestre');
  await h.revelar(pagina.getByRole('heading', { name: /^Unidad I:/ }), true);
  await pausa(3000);
  await h.revelar(pagina.getByRole('heading', { name: /^Unidad III:/ }), true);
  await pausa(2800);

  await h.subtitulo('Programación I: tareas con fecha límite y cierre definitivo');
  await abrirCurso(pagina, h, 'Programación I');
  await h.clic(pestana(pagina, /^Tareas/), 2800);
  await h.clic(deTarea(pagina, /Laboratorio 0/, 'Tu respuesta'), 900);
  const recibo = pagina.locator('dialog[open]');
  await recibo.getByText('90 de 100').waitFor();
  await h.subtitulo('Recibo de entrega: fecha, texto y archivo adjunto');
  await pausa(4500);
  await h.subtitulo('La entrega queda fija y muestra la nota publicada');
  await h.revelar(recibo.getByText(/^Publicada el/));
  await pausa(3500);
  await h.clic(recibo.getByRole('button', { name: 'Cerrar formulario' }), 700);

  await h.subtitulo('Un cuestionario completo, de principio a fin');
  await h.clic(pestana(pagina, /^Cuestionarios/), 1200);
  await h.clic(visible(pagina.getByRole('link', { name: /Rendir cuestionario/ })), 0);
  await pagina.waitForURL(/\/cuestionarios\//);
  await reposar(pagina, 3000);
  await h.clic(boton(pagina, /Empezar cuestionario/), 1200);
  await h.subtitulo('El tiempo lo controla el servidor y cada respuesta se guarda sola');
  const opcion = (texto) => visible(pagina.locator('label').filter({ hasText: texto }));
  const siguiente = () => boton(pagina, /^Siguiente/);
  await pausa(2000);
  await h.clic(opcion('O(log n)'), 1500);
  await h.clic(siguiente(), 1000);
  await h.subtitulo('Opción múltiple con puntaje parcial');
  await h.clic(opcion('Mismo resultado ante las mismas entradas'), 600);
  await h.clic(opcion('No produce efectos secundarios externos'), 1200);
  await h.clic(siguiente(), 900);
  await h.subtitulo('Verdadero o falso, respuesta corta y numérica');
  await h.clic(opcion('Verdadero'), 1100);
  await h.clic(siguiente(), 700);
  await h.escribir(visible(pagina.getByPlaceholder('Escribe tu respuesta breve…')), 'Pila', 110);
  await pausa(800);
  await h.clic(siguiente(), 700);
  await h.escribir(visible(pagina.getByPlaceholder('Ingresa un número…')), '5', 110);
  await pausa(800);
  await h.clic(siguiente(), 700);
  await h.subtitulo('Ensayo: lo revisará el docente');
  await h.escribir(
    visible(pagina.getByPlaceholder('Desarrolla tu respuesta…')),
    'Probaría un arreglo vacío, uno de un solo elemento y un valor inexistente.',
    38,
  );
  await pausa(1800);
  await h.subtitulo('Antes de enviar, un resumen de lo respondido');
  await h.clic(boton(pagina, /Revisar antes de enviar/), 800);
  await pagina.getByRole('heading', { name: 'Resumen antes de enviar' }).waitFor();
  await pausa(2800);
  await h.clic(boton(pagina, /Enviar cuestionario/), 0);
  await pagina.getByText('Tu intento quedó registrado.').waitFor();
  await h.subtitulo('Intento registrado: el ensayo queda pendiente de revisión');
  await pausa(4500);

  await h.subtitulo('Mis notas: resultados propios por actividad');
  await h.clic(visible(pagina.getByRole('link', { name: /Volver al curso/ })), 0);
  await pagina.waitForURL(/\/cursos\/[0-9a-f-]{36}$/);
  await reposar(pagina, 800);
  await h.clic(pestana(pagina, 'Mis notas'), 1500);
  await h.revelar(pagina.getByRole('heading', { name: 'Detalle por actividad' }), true);
  await pausa(4500);

  await h.subtitulo('Calendario: próximos plazos de tareas y cuestionarios');
  await h.clic(enlaceMenu(pagina, 'Calendario'), 0);
  await pagina.waitForURL(/\/calendario$/);
  await reposar(pagina, 800);
  await pausa(4000);
  const eventos = pagina.getByRole('link', { name: /^Abrir/ });
  await h.subtitulo('Todas las fechas de sus cursos en una sola agenda');
  await h.revelar(eventos.nth(5), true);
  await pausa(3000);
  await h.revelar(eventos.nth(11), true);
  await pausa(3500);
}

async function mostrarCsv(pagina, nombre, contenido) {
  const filas = contenido
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
    .map((linea) => linea.split(';').map((celda) => celda.replace(/^"|"$/g, '')));
  await pagina.evaluate(
    ({ titulo, datos }) => {
      const panel = document.createElement('div');
      panel.id = 'demo-csv';
      panel.setAttribute('popover', 'manual');
      panel.style.cssText = `position:fixed;inset:0;margin:auto;width:92vw;height:max-content;max-height:76vh;padding:30px;border:0;border-radius:24px;background:#fff;color:#242424;box-shadow:0 0 0 100vmax rgba(20,20,20,.55);font-family:${getComputedStyle(document.body).fontFamily};`;
      const encabezado = document.createElement('div');
      encabezado.textContent = `Archivo descargado: ${titulo}`;
      encabezado.style.cssText = 'font-size:24px;font-weight:700;margin-bottom:18px;';
      const tabla = document.createElement('table');
      tabla.style.cssText = 'width:100%;border-collapse:collapse;font-size:16px;';
      datos.forEach((fila, indice) => {
        const renglon = tabla.insertRow();
        for (const valor of fila) {
          const celda = renglon.insertCell();
          celda.textContent = valor;
          celda.style.cssText = `border:1px solid #d8d8d8;padding:9px 12px;${indice ? '' : 'font-weight:700;background:#f4f4f4;'}`;
        }
      });
      panel.append(encabezado, tabla);
      document.documentElement.appendChild(panel);
      panel.showPopover();
      window.demoVideo.elevar();
    },
    { titulo: nombre, datos: filas },
  );
}

async function docente(pagina, h) {
  await h.subtitulo('Docente: Prof. Carlos Mendoza entra a corregir');
  await acceder(pagina, h, cuentas.docente);
  await pausa(1500);
  await abrirCurso(pagina, h, /Programación I/);
  await h.clic(pestana(pagina, 'Tareas'), 1500);
  await h.clic(deTarea(pagina, /Laboratorio 0/, 'Entregas recibidas'), 0);
  const revision = pagina.locator('dialog[open]').filter({ hasText: 'Entregas recibidas' });
  await revision.getByText('Excelente claridad').waitFor();
  await h.subtitulo('Entregas recibidas: estado, fecha y nota de cada estudiante');
  await pausa(4500);
  const ficha = (quien) =>
    revision.getByText(`Entrega verificable de ${quien} para`, { exact: false });
  await h.subtitulo('Atajos de corrección: J siguiente, K anterior, N calificar');
  await pausa(2000);
  await h.atajo('j');
  await ficha('Diego Mamani').waitFor();
  await pausa(2200);
  await h.atajo('j');
  await ficha('Mateo Vargas').waitFor();
  await pausa(2200);
  await h.atajo('k');
  await ficha('Diego Mamani').waitFor();
  await pausa(2200);
  await h.atajo('n');
  const puntaje = revision.getByRole('textbox', { name: /Puntaje de 0 a 100/ });
  await puntaje.waitFor();
  assert.ok(await puntaje.evaluate((campo) => campo === document.activeElement));
  await h.subtitulo('N abre la nota: se escribe y se publica');
  await pausa(900);
  await h.teclear('86', 220);
  await pausa(1200);
  await h.clic(revision.getByRole('button', { name: 'Publicar nota' }), 0);
  const publicada = revision.getByText('Calificación publicada.');
  await publicada.waitFor();
  await h.subtitulo('Nota publicada: el estudiante ya puede verla');
  await h.revelar(publicada);
  await pausa(3500);
  await h.subtitulo('Libro de calificaciones con ponderaciones por categoría');
  await h.clic(revision.getByRole('button', { name: 'Cerrar formulario' }), 900);

  await h.clic(pestana(pagina, 'Calificaciones'), 900);
  await h.clic(visible(pagina.getByRole('link', { name: /Abrir libro de calificaciones/ })), 0);
  await pagina.waitForURL(/\/calificaciones$/);
  const exportar = visible(pagina.getByRole('link', { name: /Exportar CSV/ }));
  await exportar.waitFor();
  await reposar(pagina, 800);
  await pausa(3500);
  await h.revelar(pagina.locator('table').first(), true);
  await h.subtitulo('Notas por actividad de cada estudiante');
  await pausa(3000);
  await h.subtitulo('Y la nota final ponderada');
  await pagina.locator('table').first().evaluate(desplazarAlFinal);
  await pausa(3500);
  await h.subtitulo('Exportación CSV compatible con Excel');
  await h.mover(exportar);
  const [descarga] = await Promise.all([pagina.waitForEvent('download'), h.clic(exportar, 400)]);
  const archivo = join(salida, 'descargas', descarga.suggestedFilename());
  await descarga.saveAs(archivo);
  const contenido = readFileSync(archivo, 'utf8');
  assert.match(contenido, /Diego Mamani;.*86,0/);
  await mostrarCsv(pagina, descarga.suggestedFilename(), contenido);
  await h.subtitulo('Contenido del CSV descargado, con la nota recién publicada');
  await pausa(6500);
  await pagina.locator('#demo-csv').evaluate((panel) => panel.remove());
  await pausa(600);
}

async function administracion(pagina, h) {
  await h.subtitulo('Administración de la institución');
  await acceder(pagina, h, cuentas.admin);
  await h.subtitulo('Inicio: pendientes, cursos y actividad reciente');
  await pausa(3500);
  await h.revelar(pagina.getByRole('heading', { name: 'Actividad reciente' }), true);
  await pausa(3000);

  await h.subtitulo('Importar estudiantes por CSV: primero se revisa');
  await h.clic(enlaceMenu(pagina, 'Estudiantes'), 0);
  await pagina.waitForURL(/\/estudiantes$/);
  const cuentasEstudiantes = pagina.getByRole('button', { name: /^Revisar cuenta de/ });
  await cuentasEstudiantes.first().waitFor();
  const antes = await cuentasEstudiantes.count();
  await reposar(pagina, 800);
  await pausa(2500);
  const csv = join(salida, 'estudiantes-demo.csv');
  writeFileSync(
    csv,
    'nombre,email\nCarla Méndez,carla.mendez@demo.auluniva.test\nJorge Paredes,jorge.paredes@\n',
    'utf8',
  );
  const importacion = pagina.locator('.roster-import');
  const archivo = importacion.locator('input[type=file]');
  await h.mover(archivo);
  const [selector] = await Promise.all([
    pagina.waitForEvent('filechooser'),
    archivo.click({ position: { x: 50, y: 12 } }),
  ]);
  await selector.setFiles(csv);
  await pausa(2500);
  await h.clic(importacion.getByRole('button', { name: 'Revisar filas' }), 0);
  await importacion.getByText('Correo no válido').waitFor();
  await h.subtitulo('Vista previa: una fila lista y otra con correo no válido');
  await h.revelar(importacion.getByText('Correo no válido'), true);
  await pausa(6000);
  await h.subtitulo('Cancelamos: se vacían las filas y no se crea ninguna cuenta');
  await h.clic(importacion.locator('textarea'), 600);
  await pagina.keyboard.press('Control+a');
  await pausa(900);
  await pagina.keyboard.press('Backspace');
  await importacion.getByText('Correo no válido').waitFor({ state: 'detached' });
  await pausa(3000);
  assert.equal(await cuentasEstudiantes.count(), antes);

  await h.subtitulo('Acceso docente con plantillas de permisos');
  await abrirCurso(pagina, h, /Programación I/);
  await h.clic(pestana(pagina, 'Personas'), 1500);
  await h.clic(boton(pagina, 'Permisos de Prof. Carlos Mendoza'), 1200);
  const permisos = pagina.locator('dialog[open]').filter({ hasText: 'Qué puede hacer' });
  await pausa(1500);
  await h.clic(permisos.locator('summary'), 1000);
  const plantilla = (nombre) => permisos.getByRole('radio', { name: new RegExp(`^${nombre}`) });
  for (const [nombre, texto] of [
    ['Auxiliar', 'Auxiliar: anuncia, revisa entregas y califica'],
    ['Solo lectura', 'Solo lectura: consulta sin cambiar nada'],
    ['Titular', 'Titular: gestiona contenido, tareas, cuestionarios y notas'],
  ]) {
    await h.subtitulo(texto);
    await h.clic(plantilla(nombre), 900);
    await h.revelar(permisos.getByText('Qué puede hacer en este curso'), 24);
    await pausa(2300);
  }
  await h.subtitulo('Cerramos sin guardar; el servidor comprueba cada permiso');
  await h.clic(permisos.getByRole('button', { name: 'Cancelar' }), 2000);

  await h.subtitulo('Studio de apariencia: la identidad de la institución');
  await h.clic(enlaceMenu(pagina, 'Apariencia'), 0);
  await pagina.waitForURL(/\/apariencia$/);
  const color = pagina.getByRole('textbox', { name: 'Color principal', exact: true });
  await color.waitFor();
  await reposar(pagina, 1200);
  const original = await color.inputValue();
  await pausa(3000);
  await h.subtitulo('Cambiamos el color principal');
  await h.clic(color, 400);
  await pagina.keyboard.press('Control+a');
  await pausa(500);
  await h.teclear('#1d5fd0', 170);
  await pausa(900);
  await h.subtitulo('La vista previa muestra el cambio al instante, sin publicar');
  await h.revelar(pagina.getByRole('heading', { name: 'Tu acceso, en vivo' }), true);
  await pausa(5000);
  await h.subtitulo('Deshacer recupera el color original');
  const deshacer = pagina.getByRole('button', { name: 'Deshacer', exact: true });
  for (let intento = 0; intento < 8 && (await color.inputValue()) !== original; intento += 1)
    await h.clic(deshacer, 800);
  assert.equal(await color.inputValue(), original);
  await pausa(3500);
}

async function documentacionApi(pagina, h) {
  await h.subtitulo('La API REST está documentada con Swagger en /api/docs');
  await pausa(5000);
  const sesion = pagina
    .locator('.opblock-get')
    .filter({ has: pagina.locator('[data-path="/api/v1/identity/session"]') });
  await h.clic(sesion.locator('.opblock-summary-control'), 1200);
  const problema = sesion.getByText('Error en formato RFC 7807.');
  await problema.waitFor();
  await h.subtitulo('Cada operación declara sus errores como application/problem+json');
  await h.revelar(problema, true);
  await pausa(5500);
  const modelo = pagina.locator('#model-ProblemDetails');
  await h.subtitulo('Schema ProblemDetails: un formato de error uniforme, RFC 7807');
  await modelo.evaluate((elemento) =>
    elemento.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await pausa(1500);
  await h.clic(modelo.locator('button').first(), 1200);
  const propiedad = (nombre) =>
    modelo.locator('tr').filter({ hasText: new RegExp(`^${nombre}\*?`) });
  await propiedad('instance').waitFor();
  await h.revelar(modelo, true);
  await pausa(1500);
  await h.clic(propiedad('status').locator('button').first(), 900);
  await h.subtitulo('instance es la plantilla de la ruta y se omite si ninguna coincide');
  await h.clic(propiedad('instance').locator('button').first(), 900);
  await h.revelar(propiedad('instance'), true);
  await pausa(6500);
}

async function grabar() {
  const estudio = await crearEstudio();
  try {
    await estudio.segmento(
      '00-inicio',
      (pagina) =>
        tarjeta(pagina, 'Auluniva — LMS de código abierto', ['Tecnologías Web II · Demostración']),
      () => pausa(5000),
    );
    await estudio.segmento('01-portada', prepararPortada, portada);
    await estudio.segmento('02-estudiante', abrirAcceso, estudiante);
    await estudio.segmento('03-docente', abrirAcceso, docente);
    await estudio.segmento('04-administracion', abrirAcceso, administracion);
    await estudio.segmento(
      '05-api',
      async (pagina) => {
        await pagina.goto(`${origen}/api/docs`);
        await pagina.locator('.opblock').first().waitFor();
        await pagina.addStyleTag({ content: 'body { zoom: 1.2; }' });
        await reposar(pagina, 800);
      },
      documentacionApi,
    );
    await estudio.segmento(
      '06-cierre',
      (pagina) =>
        tarjeta(pagina, 'Gracias', [
          'https://auluniva.org',
          'https://github.com/elnachto/auluniva',
        ]),
      () => pausa(7000),
    );
    const nombre = parcial ? 'ensayo-parcial' : nombreVideo;
    return { ...(await estudio.montar(nombre)), fallos: estudio.fallos };
  } finally {
    await estudio.cerrar();
  }
}

function extraerFotogramas(video) {
  const carpeta = join(salida, 'revision');
  rmSync(carpeta, { recursive: true, force: true });
  mkdirSync(carpeta, { recursive: true });
  ejecutarFfmpeg([
    '-i',
    video,
    '-vf',
    "select='not(mod(n,900))'",
    '-fps_mode',
    'vfr',
    join(carpeta, 'fotograma-%02d.png'),
  ]);
  return carpeta;
}

let detener = () => {};
try {
  comprobarFfmpeg();
  cargarClaves();
  rmSync(join(salida, 'partes'), { recursive: true, force: true });
  mkdirSync(join(salida, 'descargas'), { recursive: true });
  if (!process.argv.includes('--sin-compilar')) compilar();
  await prepararDatos();
  detener = await levantar();
  const { video, srt, segundos, fallos } = await grabar();
  const revision = extraerFotogramas(video);
  const minutos = `${Math.floor(segundos / 60)}:${String(Math.round(segundos % 60)).padStart(2, '0')}`;
  console.log(`Video: ${video}\nSubtítulos: ${srt}\nFotogramas: ${revision}`);
  console.log(`Duración: ${minutos} (${segundos.toFixed(1)} s)`);
  if (fallos.length) console.log(`Avisos del navegador:\n${censurar(fallos.join('\n'))}`);
  if (!parcial && (segundos < 360 || segundos > 480))
    throw new Error('La duración quedó fuera del rango de 6 a 8 minutos.');
} catch (error) {
  console.error(censurar(error.stack ?? error.message));
  process.exitCode = 1;
} finally {
  detener();
}
