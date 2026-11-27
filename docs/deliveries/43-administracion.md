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

1. **Menú «Docentes»** (`institutional-shell.tsx`, zona de Gemini): añadir tras
   «Estudiantes» un enlace a `/administracion/docentes` visible con
   `can(session, 'teaching:manage')`, `aria-current` cuando
   `pathname === '/administracion/docentes'` y texto `t('admin.teachers.metaTitle')`.
   Mientras tanto se llega desde los accesos del Inicio.
2. **Orden de migraciones**: `1796000100000-rich-course-content` (de ChatGPT, ya en
   main) es anterior a `1796100000000-quizzes`. Con `checkOrder: true`, `pnpm db:migrate`
   falla en cualquier base que ya tenga quizzes aplicada, también la de 3000/3001.
   En `auluniva_claude` se aplicaron una vez con `checkOrder: false` para no bloquear.
   Hace falta decidir: renombrar esa migración con un timestamp posterior antes de
   que llegue a instalaciones, o documentar el paso.
3. **Paginación**: `course-announcements`, `course-assignments`, `course-units`,
   `assignment-unit-picker` y `teacher-assignment-review` usan `organization.nextPage`
   («Siguientes sedes y áreas»). Pueden cambiar a `admin.pages.next`/`admin.pages.first`.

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
