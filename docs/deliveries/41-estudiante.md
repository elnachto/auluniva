# Entrega 41 · Experiencia del estudiante, cuestionarios y calendario (Ronda 1)

## Qué hace

- **Marco institucional (`institutional-shell.tsx`)**: migra su sesión a `useSession` de `SessionProvider` con estado `checking` derivado únicamente de la carga inicial (sin desmontar contenido ni volver a «Consultando el acceso…» en revalidaciones), conserva redirecciones por rol y `sessionExpiredEvent`, muestra cuenta y «Cerrar sesión» siempre visibles en el encabezado (`C5`), añade menú compacto `<details>` en móvil (`C14`) y suma el enlace a Calendario.
- **Inicio del estudiante (`student-home.tsx`, `B3`, `C5`, `D7`)**: presenta saludo con acento cursivo, titular dos tonos, mazo inclinado `StackDeck` («Lo que viene») alimentado por `AgendaSource` (tareas y cuestionarios), tarjetas de curso con portadas `VolumeObject` por curso y anillos `ProgressRing`, eliminando «Un paso a la vez» y la opacidad inicial de `personal-arrive`.
- **Curso del estudiante (`student-course-journey.tsx`, `D3`)**: recorrido ordenado con cabecera asimétrica (`PageHeading` + `VolumeObject` + `ProgressRing`), `Tabs` accesibles sin scroll horizontal y actividades marcadas por `ActivityMark`, sin paneles rojos ni negros arbitrarios.
- **Módulo de cuestionarios (`apps/api/src/modules/quizzes/` + `quiz-runner.tsx` + `quiz-manager.tsx`)**:
  - Migración `1796100000000-quizzes.js` con banco de preguntas (opción única, múltiple con puntaje parcial, V/F, respuesta corta normalizada, numérica con tolerancia y ensayo), cuestionarios con apertura/cierre vía `@auluniva/scheduling`, tiempo límite, intentos, política de nota (`best`/`latest`/`average`), mezcla y política de resultados (`immediate`/`after_close`/`score_only`/`never`).
  - Intentos con guardado automático, reanudación, validación estricta de tiempo límite en servidor y protección contra fuga de claves de respuesta antes de lo permitido.
  - Permisos explícitos por curso (`quiz:manage` y `quiz:grade`), e implementaciones `QuizGradesSource` (`GradeSource`) y `QuizAgendaSource` (`AgendaSource`).
  - Pantalla de rendición (una pregunta por vista, mapa, temporizador sereno con avisos de texto a 5 y 1 min, atajos `1–9` y `←`/`→`, resumen previo y resultado con conteo animado respetando movimiento reducido) y gestor docente (banco, editor con reordenar, vista previa, estadísticas con histograma y cola de ensayos).
- **Calendario (`calendar` API + `calendar-view.tsx`)**: vista de Mes y de Agenda con todas las fechas de `AgendaSource`, filtrable por curso, en `/aula/calendario` y `/administracion/calendario`.
- **Acceso y activación (`D6`)**: lienzo blanco Apertura 3.0, objeto volumétrico en activación y separación clara con `PillButton` para «Entrar».

## Cómo probarlo

1. Aplicar migraciones: `pnpm db:migrate`
2. Ejecutar comprobaciones:
   - `pnpm typecheck`
   - `pnpm test:i18n`
   - `pnpm test:apertura`
   - `pnpm --filter @auluniva/web test:shell-session`
   - `pnpm --filter @auluniva/web test:calendar`
   - `pnpm test:quizzes`
3. Levantar API (3201) y web (3200), abrir `/acceso`, `/activar-estudiante`, `/aula`, `/aula/calendario`, `/aula/cursos/<id>`, `/aula/cursos/<id>/cuestionarios/<quizId>` y `/administracion/cursos/<id>/cuestionarios`.

## Archivos tocados

- `apps/api/migrations/1796100000000-quizzes.js`: esquema de banco, cuestionarios, ítems, intentos, respuestas y permisos `quiz:manage`/`quiz:grade`.
- `apps/api/src/contracts/agenda-source.ts`: amplía `source` a `'assignment' | 'quiz'`.
- `apps/api/src/contracts/grade-source.ts`: amplía `source` a `'assignment' | 'quiz'`.
- `apps/api/src/modules/identity/access.policy.ts`: añade permisos explícitos `quiz:manage` y `quiz:grade`.
- `apps/api/src/modules/courses/courses.service.ts`: proyecta y autoriza `quiz:manage` y `quiz:grade` por curso.
- `apps/api/src/modules/quizzes/quiz-scoring.ts`: motor puro de calificación de los 6 tipos, agregación, plazos, histograma y políticas de resultados.
- `apps/api/src/modules/quizzes/quiz.input.ts`: validación de entradas y zona horaria con `@auluniva/scheduling`.
- `apps/api/src/modules/quizzes/quizzes.service.ts`: lógica completa de banco, cuestionarios, intentos, estadísticas y cola de ensayos.
- `apps/api/src/modules/quizzes/quiz-grades.source.ts`: implementación de `GradeSource` para cuestionarios.
- `apps/api/src/modules/quizzes/quiz-agenda.source.ts`: implementación de `AgendaSource` para cuestionarios.
- `apps/api/src/modules/quizzes/quizzes.controller.ts`: endpoints REST bajo `/api/v1/courses/:courseId/quizzes` y `quiz-bank`.
- `apps/api/src/modules/quizzes/quizzes.module.ts`: módulo NestJS de cuestionarios.
- `apps/api/src/modules/calendar/calendar.service.ts`: servicio unificado de agenda/calendario agregando `AgendaSource`.
- `apps/api/src/modules/calendar/calendar.controller.ts`: endpoint `GET /api/v1/calendar/events`.
- `apps/api/src/modules/calendar/calendar.module.ts`: módulo NestJS de calendario.
- `apps/api/src/app.module.ts`: registra `QuizzesModule` y `CalendarModule`.
- `apps/api/test/quizzes.test.mjs`: pruebas `node --test` de los 6 tipos, políticas, plazos, no-fuga de respuestas y permisos.
- `apps/api/package.json` y `package.json`: añaden script `test:quizzes`.
- `apps/web/src/lib/shell-session.ts`: lógica pura de `checking` inicial y redirecciones por rol.
- `apps/web/test/shell-session.test.mjs`: pruebas `node --test` de `shellSessionState`.
- `apps/web/src/components/institutional-shell.tsx`: migrado a `useSession`, encabezado con cuenta/cerrar sesión (`C5`), menú compacto móvil (`C14`) y Calendario.
- `apps/web/src/lib/calendar-client.ts`: cliente y utilidades de calendario (`buildMonthDays`, `groupEventsByDate`, `daysUntilDate`).
- `apps/web/test/calendar.test.mjs`: pruebas `node --test` de utilidades de calendario.
- `apps/web/src/components/calendar-view.tsx`: vistas de Mes y Agenda filtrables por curso.
- `apps/web/src/app/aula/calendario/page.tsx` y `apps/web/src/app/administracion/calendario/page.tsx`: rutas de calendario.
- `apps/web/src/lib/quiz-client.ts`: cliente tipado del módulo de cuestionarios.
- `apps/web/src/components/student-home.tsx`: inicio del estudiante Apertura 3.0 con `StackDeck`, portadas y progreso real.
- `apps/web/src/components/personal-home.tsx`: delega el rol `student` a `StudentHome`.
- `apps/web/src/components/student-course-journey.tsx`: recorrido del curso del estudiante con `Tabs`, `ActivityMark` y `ProgressRing`.
- `apps/web/src/app/aula/cursos/[id]/page.tsx`: renderiza `StudentCourseJourney`.
- `apps/web/src/components/quiz-runner.tsx` y `apps/web/src/app/aula/cursos/[id]/cuestionarios/[quizId]/page.tsx`: pantalla de rendición y resultado de cuestionarios.
- `apps/web/src/components/quiz-manager.tsx` y `apps/web/src/app/administracion/cursos/[id]/cuestionarios/page.tsx`: editor docente, banco, vista previa, estadísticas y cola de ensayos.
- `apps/web/src/components/activate-account.tsx`: activación Apertura 3.0 con separación clara en «Entrar» (`D6`).
- `apps/web/src/styles/apertura-3.css` y `apps/web/src/styles/workspace-motion.css`: estilos del marco móvil, estudiante, calendario, cuestionarios, acceso y corrección `B3`.
- `apps/web/src/i18n/features/{estudiante,calendario,cuestionarios}.{es,en}.ts`: traducciones completas en español e inglés.
- `apps/web/test/apertura-components.test.mjs` y `apps/web/package.json`: pruebas de componentes, sesión y calendario.
- `docs/deliveries/41-estudiante.md`: documentación de esta entrega.
