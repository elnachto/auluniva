# Entrega 43: administración (ronda 2, Claude)

Rama `ronda2/admin` en `Auluniva-claude`. Web 3300, API 3301, base `auluniva_claude`.
Sin merge a main ni push. Decisiones en ADR 0040.

## Bloque A · Administración

### Qué hace

- **C1 · Docentes**: nueva página `/administracion/docentes`. Se invita a un docente
  con nombre y correo, sin crear un área antes. El enlace de activación se copia con
  un botón y en el mismo paso se le puede asignar un curso. En el curso, «Personas»
  ofrece las plantillas Titular, Auxiliar y Solo lectura con un clic; las diez
  casillas finas quedan en «Avanzado». Se puede asignar a un docente que aún no
  activó su cuenta: el permiso aparece como «Tendrá efecto cuando active su cuenta».
- **C2 · Lotes**: importación CSV de estudiantes (en Estudiantes) y de docentes (en
  Docentes). Acepta coma o punto y coma, cabeceras Nombre/Correo o Name/Email, o sin
  cabecera. Primero muestra la vista previa con errores por fila (nombre o correo
  inválido, repetido en el archivo, cuenta existente) y solo crea al confirmar. Se
  pueden copiar todos los enlaces de una vez. En cada curso, «Matricular varios»
  permite marcar estudiantes de la lista o pegar correos, revisar el resultado
  (nueva, se reactiva, ya matriculado, no existe, desactivada) y confirmar. Todos
  los enlaces de invitación tienen botón Copiar.
- **C3 · Asignatura → periodo → curso**: el formulario «Nuevo curso» exige
  asignatura, admite periodo y completa el nombre desde la asignatura. La lista de
  cursos filtra por periodo (todos, sin periodo o uno concreto) y muestra
  asignatura · periodo. En Asignaturas, «Importar plan de estudios» lee un JSON con
  la forma de `ucb-planes-2026.json`, permite elegir carrera, revisar y crear las
  asignaturas sin duplicar las existentes. Las materias sin código (libres) se omiten.
- **C6 · Inicio de administración**: saludo, título en dos tonos con las entregas
  pendientes reales, anillo de entregas calificadas, cifras de cursos con
  estudiantes, estudiantes, docentes y entregas sin calificar, barras por curso y
  actividad reciente. Los docentes conservan su inicio anterior.
- **C12/C13**: mensajes de éxito y error junto al botón que los provoca (docentes,
  cursos, lotes, permisos, matrícula). «Volver a consultar» solo aparece tras un
  error en Sedes, Periodos, Asignaturas, Docentes de área, Responsabilidades,
  Integrantes, Estudiantes, Personas del curso.
- **D1/D2**: Sedes y áreas, Periodos y grupos, Apariencia, Cursos, Docentes,
  Estudiantes, Asignaturas y la página del curso en administración usan
  `PageHeading` de dos tonos con un único `VolumeObject`. Se retiró el icono en
  baldosa del curso y el avatar de iniciales del inicio docente.
- Corrección previa: el cliente web rechazaba los permisos `quiz:manage` y
  `quiz:grade` que la API ya devolvía, por lo que Cursos e Inicio mostraban
  «respuesta inesperada» con los datos demo.

### Cómo probarlo

1. `pnpm install`, `pnpm db:prepare:claude` (solo crea/migra `auluniva_claude`) y
   `pnpm db:seed:demo`. API: `pnpm --filter @auluniva/api dev` con `PORT=3301`.
   Web: `pnpm --filter @auluniva/web exec next dev --hostname 127.0.0.1 --port 3300`.
2. Entrar en http://127.0.0.1:3300/acceso con `admin@demo.auluniva.test`
   (contraseña en `docs/sprint/cuentas-demo.md`).
3. Inicio: comprobar cifras (3 cursos con estudiantes, 3 entregas sin calificar con
   la siembra) y la actividad reciente.
4. `/administracion/docentes`: invitar «Lucía Fernández / lucia@…», pulsar Copiar,
   asignarla a SIS-112 como Auxiliar. En SIS-112 → Personas debe verse «Permisos:
   Auxiliar · Tendrá efecto cuando active su cuenta». Abrir el enlace copiado en otra
   ventana privada, activar y comprobar que entra y ve SIS-112.
5. En la misma página, pegar un CSV con una fila válida, una repetida, un correo
   inválido y un correo existente; «Revisar filas» no crea nada; «Invitar N» crea
   solo las válidas y muestra sus enlaces.
6. `/administracion/estudiantes`: repetir con estudiantes. En SIS-112 → Personas →
   «Matricular varios», marcar los visibles, «Revisar», «Matricular N».
7. `/administracion/asignaturas`: «Importar plan de estudios» con
   `ucb-planes-2026.json`, carrera Ingeniería de Sistemas (49 con código, 2 libres
   omitidas), revisar e importar. Repetir la revisión: 0 nuevas.
8. `/administracion/cursos`: crear un curso eligiendo asignatura y periodo y
   filtrar por ese periodo.
9. Repetir 3–8 a 375 px y en inglés (Preferencias → English).
10. Pruebas: `pnpm test:admin` (API + web), `pnpm test:teaching`, `pnpm test:courses`,
    `pnpm test:students`, `pnpm test:subjects`, `pnpm --filter @auluniva/web exec node --test test/*.test.mjs`.

### Resultados registrados

- `pnpm typecheck` y `pnpm lint`: correctos antes de cada commit.
- `node --test test/admin-batch.test.mjs` (API, PostgreSQL aislado): 7/7. Incluye
  permisos denegados: estudiante y docente reciben 403 y sin sesión 401 en todos los
  lotes, invitaciones, importación de planes, creación de cursos y resumen; un
  docente con `course:update` no puede cambiar asignatura ni periodo.
- `teaching`, `courses`: 31/31 tras ajustar dos aserciones que cambian por diseño
  (proyección del curso con 4 campos nuevos; concesión a cuenta pendiente 201 en
  lugar de 409). `students`, `subjects`, `teachers`, `academics`: sin fallos.
- Web: 79/79 (`test/*.test.mjs`), incluidas 7 nuevas de CSV, plantillas y plan.
- Navegador (Chrome, datos demo en 3300): recorridos 4–8 vistos funcionando en
  escritorio. A 375 px se revisaron con Chrome headless (script local de CDP con
  sesión de administración demo): Docentes, Inicio, Sedes, Periodos, Cursos y
  curso SIS-112 sin desbordamiento horizontal (`scrollWidth` = 375). La importación
  de plan y la creación de curso también se vieron a 596 px en Chrome.
- No se probó en inglés en el navegador; los textos existen en ambos catálogos.

### Limitaciones reales

- No se envían correos: los enlaces se copian. El CSV no admite celdas con saltos
  de línea entre comillas.
- La lista de docentes no muestra aún los cursos asignados a cada uno.
- Los cursos sembrados por `db:seed:demo` no están vinculados a asignatura ni periodo.
- El resumen del inicio muestra las 8 actividades más recientes y los 6 cursos con
  más trabajo pendiente; no es un historial completo.
- Al reiniciar el servidor web una vez, Turbopack sirvió una hoja CSS antigua
  hasta reiniciarlo; tras el reinicio se comprobó la versión correcta.

### Coordinación para el orquestador

1. **Orden de migraciones**: resuelto según el orquestador (instalaciones nuevas
   aplican en orden y la base principal está corregida). En `auluniva_claude`, que
   aplicó `1796000100000` después de quizzes, `pnpm db:migrate` sigue rechazando el
   orden; las pendientes se aplican con `checkOrder: false` solo en esa base.
2. Menú «Docentes» y paginación del aula: hechos (ver «Ajustes tras la integración»).

## Bloque B · Editor enriquecido

### Punto de partida

ChatGPT dejó en main la migración `1796000100000-rich-course-content`
(`content_format` `plain`/`html` en unidades, tareas, anuncios y en la instantánea
de entregas), el editor Tiptap (`rich-editor.tsx`, `rich-editor-links.tsx`), la
lectura `rich-content.tsx` con resaltado lowlight y la limpieza en servidor con
`sanitize-html` y lista blanca estricta (`contracts/rich-text.ts`), con pruebas de
XSS. No se creó otra migración. Sus pruebas pasaban; cinco pruebas de contrato y
permisos de anuncios, tareas y unidades fallaban ya en main (pasaban el objeto
`reader` en lugar de su cookie y no esperaban la clave `format`) y se corrigieron.

### Qué se completó

- Botón **Cursiva** (también Ctrl+I); negrita, listas, enlaces, bloques de código
  con lenguaje e imágenes por URL HTTPS con descripción obligatoria ya existían.
- Insertar una imagen ya no reemplaza el texto seleccionado.
- Un editor vacío empieza sin un salto de línea fantasma; líneas en blanco del
  texto plano antiguo se convierten en párrafos vacíos, no en `<br>`.
- Las listas muestran viñetas y números en el editor y en la lectura (la base de
  Tailwind los quitaba). Sin rayas decorativas en citas.
- Bloques de código con lenguaje desconocido usan detección automática.
- **Defensa en profundidad**: además de limpiar al guardar, la API vuelve a limpiar
  el HTML al leer unidades, tareas, anuncios e instantáneas de entrega. Lo escrito
  directamente en la base nunca llega sin limpiar al navegador.
- Texto plano existente: se conserva literal (`content_format = 'plain'`), nunca se
  interpreta como HTML; se convierte a párrafos escapados solo al abrirlo en el editor.

### Pruebas de XSS

`apps/api/test/rich-text.test.mjs` (existente) y `rich-text-security.test.mjs`
(nueva) neutralizan: `<script>` (también en mayúsculas), atributos `on*`
(onclick, onerror, onmouseover, ontoggle), `javascript:` (mayúsculas, con
tabulador y con entidades), `vbscript:`, `data:` en enlaces e imágenes, `iframe`,
`object`, `embed`, `form`/`formaction`, `style`, `base`, `meta refresh`, `svg`
con `xlink:href`, `srcset`, URLs `//` y `http:` en imágenes. La limpieza es
idempotente. Una prueba HTTP crea una unidad con HTML malicioso (se guarda limpio)
y después inyecta HTML peligroso directamente en PostgreSQL: la lectura por API lo
devuelve limpio. Texto plano con `<b>` se devuelve literal.

### Cómo probarlo

1. `pnpm test:editor` (API 7/7, web 4/4) y `node --test test/announcements.test.mjs
   test/assignments.test.mjs test/course-structure.test.mjs` desde `apps/api` (34/34).
2. En SIS-112 → Contenido → Unidades de aprendizaje → Nueva unidad: escribir texto
   con Ctrl+B y Ctrl+I, «- » para lista, botón Bloque de código, Enlace con una URL
   HTTPS e Imagen con `data:…` (debe rechazarse) y luego con una URL HTTPS y
   descripción. Guardar y publicar: la unidad muestra formato, viñetas y código
   resaltado.

### Resultado en navegador

Visto en Chrome (administración, 596 px de ancho): barra con Cursiva, rechazo de
`data:`, guardado y lectura con negrita, cursiva, viñetas, bloque de código con
resaltado (tras el ajuste) e imagen con su texto alternativo. La primera prueba
reveló el reemplazo de la selección por la imagen y el `<br>` inicial; ambos
quedaron corregidos y cubiertos por pruebas. Tras corregirlos se comprobó en
Chrome el resaltado de la unidad guardada y que un editor nuevo empieza sin salto
inicial; la inserción de imagen con texto seleccionado no se repitió en el navegador.
La vista del estudiante (Chrome headless como Ana) muestra la unidad HTML con
etiquetas literales: ver coordinación.

### Inventario de archivos (bloque B)

- apps/api/src/contracts/rich-text.ts: TypeScript/sanitize-html: `readRichText` para limpiar al leer.
- apps/api/src/modules/announcements/announcements.service.ts: NestJS: cuerpo de anuncio limpio al leer.
- apps/api/src/modules/assignments/assignments.service.ts: NestJS: instrucciones limpias al leer.
- apps/api/src/modules/assignments/submissions.service.ts: NestJS: instrucciones e instantáneas limpias al leer.
- apps/api/src/modules/course-structure/course-structure.service.ts: NestJS: contenido de unidad limpio al leer.
- apps/api/test/rich-text-security.test.mjs: node:test/PostgreSQL: vectores XSS adicionales e inyección directa en la base.
- apps/api/test/announcements.test.mjs: node:test: cookie del lector y clave `format`.
- apps/api/test/assignments.test.mjs: node:test: cookie del lector y clave `format`.
- apps/api/test/course-structure.test.mjs: node:test: cookie del lector.
- apps/web/src/components/rich-editor.tsx: React/Tiptap: botón Cursiva.
- apps/web/src/components/rich-editor-links.tsx: React/Tiptap: la imagen se inserta tras la selección.
- apps/web/src/components/rich-content.tsx: React/lowlight: resaltado automático para lenguajes desconocidos.
- apps/web/src/lib/rich-text.ts: TypeScript: editor vacío sin salto inicial y párrafos vacíos.
- apps/web/src/styles/rich-content.css: CSS: listas, separación, citas, cursiva y negrita.
- apps/web/test/rich-text.test.mjs: node:test: conversión a editor y URLs permitidas.
- package.json, apps/api/package.json, apps/web/package.json: JSON/pnpm: script `test:editor`.

## Ajustes tras la integración (autorizados por el orquestador)

### Qué cambió

- «Docentes» en el menú de administración, después de Estudiantes, visible con
  `teaching:manage`, en la barra lateral y en el menú móvil.
- El recorrido del estudiante muestra el contenido de las unidades con `RichContent`
  en lugar de las etiquetas HTML. Tareas y anuncios de esa vista ya lo usaban.
- Anuncios, tareas, unidades, selector de unidad y revisión de entregas usan
  «Primera página» y «Página siguiente».

### Cómo probarlo

1. Como administración: «Docentes» aparece bajo «Estudiantes» y queda marcado al abrirlo.
2. Como `ana.quispe@demo.auluniva.test`: en SIS-112 → Unidades, una unidad creada con
   el editor muestra negrita, cursiva, lista y código, sin etiquetas.
3. En un curso con más de 20 anuncios, tareas o unidades, la paginación dice
   «Página siguiente».
4. `pnpm test:admin` y, desde `apps/api`, `pnpm test:files`, `test:gradebook`,
   `test:forums`, `test:notifications`, `test:quizzes`.

### Resultados

- Web 83/83. Menú comprobado en Chrome a 596 px (orden y elemento actual); vista del
  estudiante en Chrome headless a 375 y 1280 px sin desbordamiento horizontal.
  La paginación se comprobó con prueba sobre el código, no con 21 registros reales.
- Suites de main: files 8/8, gradebook 3/3, forums 4/4, notifications 3/3,
  quizzes 6/6. Las cinco usan dobles del cliente de base de datos y no abren
  PostgreSQL, así que no validan SQL ni migraciones.
- Comprobación adicional de solo lectura contra `auluniva_claude` por API:
  materiales, libro, CSV, foros, notificaciones, cuestionarios, banco y estadísticas
  responden 200; el estudiante recibe 403 en el libro del curso. En esa lectura no
  había foros porque mi base no se había vuelto a sembrar; `seed-demo.mjs` ya los
  crea (comprobado después: dos foros con temas y respuestas en cada curso).

### Título de la pestaña

Con permiso del orquestador se añadió el caso `/administracion/docentes` al efecto
de títulos del shell. Comprobado en Chrome navegando entre Docentes y Sedes: cada
una conserva su título.

### Archivos

- apps/web/src/components/institutional-shell.tsx: React: enlace «Docentes» en el menú.
- apps/web/src/components/student-course-journey.tsx: React: contenido de unidad con `RichContent`.
- apps/web/src/components/course-announcements.tsx: React: etiquetas de paginación genéricas.
- apps/web/src/components/course-assignments.tsx: React: etiquetas de paginación genéricas.
- apps/web/src/components/course-units.tsx: React: etiquetas de paginación genéricas.
- apps/web/src/components/assignment-unit-picker.tsx: React: etiquetas de paginación genéricas.
- apps/web/src/components/teacher-assignment-review.tsx: React: etiquetas de paginación genéricas.
- apps/web/test/admin-coordination.test.mjs: node:test: menú, lectura sanitizada y paginación.
- apps/web/package.json: JSON/pnpm: `test:admin` incluye la prueba nueva.

## Pruebas de integración con PostgreSQL real

### Qué hace

`pnpm test:integration` crea una base `auluniva_test_*` desde una conexión a
`postgres`, aplica las 35 migraciones en orden (y comprueba que el registro coincide
con los archivos), arranca la API con una carpeta temporal de archivos, ejecuta los
recorridos por HTTP y borra base y carpeta, también si la preparación falla. No
conecta con `auluniva`.

Recorridos: entrega con adjunto, descarga y calificación; cuestionario con los seis
tipos de pregunta; libro, CSV y «Mis notas» con ponderación; respuesta de foro que
notifica a quien abrió el tema; accesos denegados sin sesión, con origen ajeno, para
otro estudiante, estudiante sin matrícula, docente de solo lectura y docente de otro
curso, comprobando que nada cambió.

### Cómo probarlo

`pnpm test:integration` con PostgreSQL en marcha y `.env`/`.env.migration` copiados.

### Resultado (27 de noviembre de 2026): la suite está en rojo

Sobre `origin/main` en `ce7701d` ya integrado: 10 correctas y 1 fallo real.

1. **Fallo · calificar ensayos no funciona.** `POST .../essays/:questionId/grade`
   responde 503. PostgreSQL: `42P08 inconsistent types deduced for parameter $6` en
   `QuizzesService.gradeEssay` (`awarded_units=$6, is_correct=($6 >= $7)`). La
   sentencia no se puede preparar, así que afecta a cualquier instalación. Arreglo
   comprobado temporalmente sobre `dist` (la prueba pasaba): `$6::int` y
   `($6::int >= $7::int)`. No se cambió el código fuente: cuestionarios es zona de
   Gemini.
2. Resuelto en main (`8a7b422`): «Mis notas» mostraba el puntaje de un cuestionario
   con `resultsPolicy: never`. La suite lo reprodujo antes de integrar y ahora lo
   protege como prueba normal. `after_close` no tiene prueba propia.
3. Observado en el código, sin prueba: `gradebook/me` llamado por personal con
   permiso de calificar devuelve las notas del primer estudiante como propias; y un
   intento con ensayo pendiente aparece en el libro con la nota parcial.

Tras integrar main: typecheck y lint correctos; admin 7/7 y 11/11, editor 7/7 y
4/4, files 8/8, gradebook 4/4, forums 4/4, notifications 3/3, quizzes 6/6 y web
84/84. No se ejecutaron las suites de Swagger ni `tests/repo` que trajo main.

### Archivos

- apps/api/test/integration.test.mjs: node:test/PostgreSQL/HTTP: recorridos clave y permisos denegados.
- apps/api/test/support/course-cast.mjs: node:test: cursos, docentes y estudiantes de la prueba.
- apps/api/test/support/harness.mjs: node:test/PostgreSQL: base temporal vía `postgres`, entorno extra y limpieza ante fallos.
- apps/api/package.json, package.json: JSON/pnpm: script `test:integration`.
- apps/web/src/components/institutional-shell.tsx: React: título de pestaña de Docentes.
- apps/web/test/admin-coordination.test.mjs: node:test: caso del título.

## Inventario de archivos (bloque A)

- package.json: JSON/pnpm: scripts `db:prepare:claude` y `test:admin`.
- apps/api/package.json: JSON/pnpm: script `test:admin`.
- apps/web/package.json: JSON/pnpm: script `test:admin`.
- apps/api/scripts/prepare-claude-database.mjs: Node/PostgreSQL: crea y migra solo `auluniva_claude` con el rol `auluniva_app`.
- apps/api/migrations/1796200000000-teacher-directory.js: SQL/node-pg-migrate: `teachers.unit_id` opcional e índice de docentes sin área.
- apps/api/migrations/1796200100000-course-subject-period.js: SQL/node-pg-migrate: `courses.subject_id`/`period_id` con FK compuestas e índices.
- apps/api/src/modules/courses/course.input.ts: TypeScript/NestJS: asignatura y periodo opcionales y filtro `periodId`.
- apps/api/src/modules/courses/courses.service.ts: NestJS/PostgreSQL: proyección con asignatura/periodo, validación de vínculos y filtro.
- apps/api/src/modules/courses/courses.controller.ts: NestJS: rutas `GET /courses?periodId` y `GET /courses/summary`.
- apps/api/src/modules/courses/courses.module.ts: NestJS: registro del servicio de resumen.
- apps/api/src/modules/courses/courses-summary.service.ts: NestJS/PostgreSQL: totales, cursos con trabajo pendiente y actividad reciente.
- apps/api/src/modules/students/roster.ts: TypeScript: validación por fila de nombre/correo, duplicados y cuentas existentes.
- apps/api/src/modules/students/students-batch.service.ts: NestJS/PostgreSQL: invitaciones en lote y matrícula masiva con vista previa.
- apps/api/src/modules/students/students.controller.ts: NestJS: rutas `accounts/batch` y `enrollments/batch`.
- apps/api/src/modules/students/students.input.ts: TypeScript: validación de la matrícula masiva.
- apps/api/src/modules/students/students.module.ts: NestJS: registro del servicio de lotes.
- apps/api/src/modules/students/students.service.ts: TypeScript: exporta consulta y proyección de cuentas.
- apps/api/src/modules/subjects/subjects.controller.ts: NestJS: ruta `POST /subjects/batch`.
- apps/api/src/modules/subjects/subjects.input.ts: TypeScript: validación del lote de asignaturas.
- apps/api/src/modules/subjects/subjects.service.ts: NestJS/PostgreSQL: creación en lote con existentes y repetidas.
- apps/api/src/modules/teaching/teaching-directory.controller.ts: NestJS: invitación directa y lote de docentes.
- apps/api/src/modules/teaching/teaching-directory.service.ts: NestJS/PostgreSQL: docente sin área, cuenta, invitación y eventos en una transacción.
- apps/api/src/modules/teaching/teaching.input.ts: TypeScript: acepta `quiz:manage`/`quiz:grade` (hasta 10 capacidades).
- apps/api/src/modules/teaching/teaching.module.ts: NestJS: registro del directorio docente.
- apps/api/src/modules/teaching/teaching.service.ts: NestJS/PostgreSQL: docentes sin área en listados y concesiones a cuentas pendientes.
- apps/api/test/support/harness.mjs: node:test/PostgreSQL: base aislada, instalación y sesión de administración para pruebas.
- apps/api/test/admin-batch.test.mjs: node:test: docentes sin área, lotes, matrícula masiva, cursos vinculados, resumen y roles denegados.
- apps/api/test/courses.test.mjs: node:test: proyección con los campos nuevos.
- apps/api/test/teaching.test.mjs: node:test: concesión a cuenta pendiente sin efecto hasta activar.
- apps/web/src/app/globals.css: CSS: importa la hoja de administración.
- apps/web/src/styles/administration.css: CSS: estilos de administración con tokens Apertura 3.
- apps/web/src/app/administracion/docentes/page.tsx: Next.js: página Docentes.
- apps/web/src/app/administracion/estudiantes/page.tsx: Next.js: página Estudiantes con importación.
- apps/web/src/app/administracion/asignaturas/page.tsx: Next.js: página Asignaturas con importación de plan.
- apps/web/src/app/administracion/cursos/page.tsx: Next.js: página Cursos de administración.
- apps/web/src/app/administracion/organizacion/page.tsx: Next.js: cabecera Apertura en Sedes y áreas.
- apps/web/src/app/administracion/planificacion/page.tsx: Next.js: cabecera Apertura en Periodos y grupos.
- apps/web/src/app/administracion/apariencia/page.tsx: Next.js: cabecera Apertura en Apariencia.
- apps/web/src/components/admin-heading.tsx: React: PageHeading con VolumeObject para Sedes, Periodos y Apariencia.
- apps/web/src/components/administrator-home.tsx: React: inicio de administración o inicio docente según rol.
- apps/web/src/components/admin-dashboard.tsx: React: inicio con cifras, anillo, barras y accesos.
- apps/web/src/components/admin-activity.tsx: React: actividad reciente con fechas sin segundos.
- apps/web/src/components/admin-courses.tsx: React: composición de la página Cursos.
- apps/web/src/components/admin-course-list.tsx: React: lista de cursos filtrable por periodo.
- apps/web/src/components/course-create-form.tsx: React: nuevo curso con asignatura y periodo.
- apps/web/src/components/course-detail.tsx: React: cabecera PageHeading en la vista de administración.
- apps/web/src/components/course-picker.tsx: React: búsqueda y selección de curso.
- apps/web/src/components/course-bulk-enrollment.tsx: React: matrícula masiva con vista previa.
- apps/web/src/components/course-enrollments.tsx: React: acceso a «Matricular varios» y mensajes junto a la acción.
- apps/web/src/components/course-teaching-access.tsx: React: lista con plantilla y estado pendiente.
- apps/web/src/components/course-teaching-access-dialog.tsx: React: diálogo con plantillas y avanzado.
- apps/web/src/components/use-course-teaching-access.ts: React: estado del diálogo como lista de capacidades.
- apps/web/src/components/teaching-template-picker.tsx: React: plantillas Titular/Auxiliar/Solo lectura y casillas avanzadas.
- apps/web/src/components/teaching-account-picker.tsx: React: admite cuentas pendientes y docentes sin área.
- apps/web/src/components/teacher-directory.tsx: React: página Docentes (invitar, importar, equipo).
- apps/web/src/components/teacher-invite-form.tsx: React: invitación directa con enlace y asignación.
- apps/web/src/components/teacher-account-row.tsx: React: estado, reemisión, desactivación y asignación por docente.
- apps/web/src/components/teacher-course-assign.tsx: React: asignar curso con plantilla.
- apps/web/src/components/teacher-account-access.tsx: React: enlace de activación con botón Copiar.
- apps/web/src/components/invitation-link.tsx: React: enlace de invitación con copiar y vencimiento.
- apps/web/src/components/roster-import.tsx: React: importación CSV con vista previa y confirmación.
- apps/web/src/components/roster-results.tsx: React: resultados por fila y copia de todos los enlaces.
- apps/web/src/components/student-admin.tsx: React: composición de Estudiantes.
- apps/web/src/components/student-directory.tsx: React: enlace con Copiar y sin recarga manual.
- apps/web/src/components/student-multi-picker.tsx: React: selección múltiple de estudiantes.
- apps/web/src/components/student-account-picker.tsx: React: paginación genérica.
- apps/web/src/components/subject-admin.tsx: React: composición de Asignaturas.
- apps/web/src/components/subject-catalog.tsx: React: reintento solo tras error y paginación genérica.
- apps/web/src/components/plan-import.tsx: React: importación de plan de estudios.
- apps/web/src/components/academic-organization.tsx: React: reintento solo tras error.
- apps/web/src/components/academic-planner.tsx: React: reintento solo tras error y paginación genérica.
- apps/web/src/components/academic-reference-picker.tsx: React: paginación genérica.
- apps/web/src/components/area-responsibilities.tsx: React: reintento solo tras error y paginación genérica.
- apps/web/src/components/area-teachers.tsx: React: reintento solo tras error y paginación genérica.
- apps/web/src/components/group-members.tsx: React: reintento solo tras error y paginación genérica.
- apps/web/src/components/personal-home.tsx: React: sin avatar de iniciales.
- apps/web/src/i18n/features/admin.es.ts: TypeScript/i18n: textos nuevos en español.
- apps/web/src/i18n/features/admin.en.ts: TypeScript/i18n: textos nuevos en inglés.
- apps/web/src/lib/admin-summary-client.ts: TypeScript: cliente validado del resumen.
- apps/web/src/lib/course-client.ts: TypeScript: permisos de cuestionarios, vínculos y filtro por periodo.
- apps/web/src/lib/csv-roster.ts: TypeScript: lectura de CSV y listas de correos.
- apps/web/src/lib/student-client.ts: TypeScript: lotes de estudiantes y matrícula masiva.
- apps/web/src/lib/study-plan.ts: TypeScript: lectura del plan de estudios JSON.
- apps/web/src/lib/subjects-client.ts: TypeScript: importación de asignaturas.
- apps/web/src/lib/teaching-client.ts: TypeScript: invitación directa, lotes y capacidades como lista.
- apps/web/src/lib/teaching-templates.ts: TypeScript: plantillas y dependencias de permisos.
- apps/web/test/admin-roster.test.mjs: node:test: CSV, plantillas y plan de estudios (incluido el JSON real).
- docs/decisions/0040-administration-at-scale.md: Markdown: decisiones del bloque.
- docs/deliveries/43-administracion.md: Markdown: esta entrega.
- docs/development-journal.md: Markdown: registro de la ronda.

## Actualización posterior

El fallo al calificar ensayos descrito en «Pruebas de integración» se corrigió con
permiso del orquestador: `test:integration` pasa 11/11.
