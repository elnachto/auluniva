# Incremento36 · Calificación por entrega

20 de noviembre de 2026. Apertura viva2.50. La escala inicial es de 0 a 100, con hasta
dos decimales. Una corrección añade una versión con fecha, cuenta autora y motivo.
El estudiante consulta la nota vigente de su entrega en el recibo. El historial está
registrado en PostgreSQL. La interfaz de historial y el libro de notas son etapas futuras.

## Cómo probarlo

La migración ya está aplicada en la instalación habitual. Abrir
<http://127.0.0.1:3000/acceso>. Si los servicios se detienen, iniciar Docker Desktop
y ejecutar `docker compose up -d postgres` y `pnpm.cmd dev` desde la raíz del proyecto.
En otra instalación ejecutar `pnpm.cmd db:migrate` antes de arrancar la API actualizada.

1. En un curso de prueba, entrar como estudiante matriculado y enviar una respuesta final.
2. Como administrador, o docente con **Consultar entregas** y **Publicar y corregir
   calificaciones de entregas** en ese curso, abrir **Tareas → Entregas recibidas →
   Publicar nota**. Guardar `87,50`. También se acepta `87.50`.
3. En el aula estudiantil, abrir la misma tarea → **Tu respuesta**. El recibo debe
   mostrar **87,5 de 100** en español. Una cuenta de otro estudiante solo ve su entrega.
4. Como docente habilitado, usar **Corregir nota** y escribir un motivo. Volver a abrir
   el recibo del estudiante para ver la nota vigente. El motivo se conserva internamente.
5. Con dos sesiones docentes, abrir la misma nota, corregir en una y enviar una corrección
   desde la otra con la versión anterior. Debe solicitar reconsulta.

## Verificación

95 pruebas correctas: respuestas32, acceso docente15, cursos16, tareas/unidades25,
i18n4 y disponibilidad3. Compilación y tipos correctos. Se aplicó una migración y se
comprobó la entrada normal por HTTP. La prueba de navegador del formulario no se ejecutó:
el control se detuvo al no poder verificar la URL de Chrome. La base de prueba se cerró.
Se actualizó Next.js a16.4.6 tras siete avisos moderados de auditoría; la auditoría de
producción posterior no reportó avisos conocidos el día de la entrega.

## Archivos de la entrega

- `apps/api/migrations/1795132800000-submission-grades.js` — Capacidad de calificar y revisiones con integridad relacional. JavaScript / PostgreSQL.
- `apps/api/src/modules/assignments/submission.input.ts` — Contrato de puntaje, versión y motivo. TypeScript / NestJS.
- `apps/api/src/modules/assignments/submissions.controller.ts` — Ruta protegida para publicar revisiones de notas. TypeScript / NestJS.
- `apps/api/src/modules/assignments/submissions.service.ts` — Autoriza, registra y consulta calificaciones. TypeScript / SQL.
- `apps/api/src/modules/courses/courses.service.ts` — Comprueba y proyecta el permiso de calificar por curso. TypeScript / SQL.
- `apps/api/src/modules/identity/access.policy.ts` — Registra la capacidad administrativa explícita. TypeScript / NestJS.
- `apps/api/src/modules/teaching/teaching.input.ts` — Valida concesiones docentes de revisión y calificación. TypeScript / NestJS.
- `apps/api/test/submissions.test.mjs` — Pruebas de calificación, privacidad, concurrencia e historial. Node.js / PostgreSQL.
- `apps/api/test/identity-preview.mjs` — Prepara entrega y cuenta revisora ficticias mediante `--grades`. JavaScript / NestJS.
- `apps/web/src/lib/submission-client.ts` — Contrato y cliente HTTP de notas por entrega. TypeScript / Fetch.
- `apps/web/src/lib/course-client.ts` — Acepta la capacidad de calificar en la respuesta del curso. TypeScript.
- `apps/web/src/lib/teaching-client.ts` — Envía y valida la capacidad de calificación docente. TypeScript / Fetch.
- `apps/web/src/components/submission-grade.tsx` — Editor y lectura del puntaje con formatos locales. React / TypeScript / Intl.
- `apps/web/src/components/assignment-responses.tsx` — Integra calificación, corrección y recibo. React / TypeScript.
- `apps/web/src/components/course-teaching-access.tsx` — Controla qué docente puede publicar notas. React / TypeScript.
- `apps/web/src/components/course-content.tsx` — Pasa el permiso a tareas y unidades del curso. React / TypeScript.
- `apps/web/src/components/course-units.tsx` — Aplica el permiso en tareas vinculadas a una unidad. React / TypeScript.
- `apps/web/src/components/course-assignments.tsx` — Habilita editor según permiso y contexto. React / TypeScript.
- `apps/web/src/i18n/es.ts` — Textos de permisos, puntajes y errores en español. TypeScript.
- `apps/web/src/i18n/en.ts` — Textos equivalentes en inglés. TypeScript.
- `apps/web/src/app/privacidad/page.tsx` — Describe qué notas, revisiones y datos de autoría se guardan. Next.js / TSX.
- `apps/web/src/app/terminos/page.tsx` — Describe el alcance de las notas por entrega. Next.js / TSX.
- `apps/web/package.json` — Fija Next.js 16.4.6. JSON / pnpm.
- `pnpm-lock.yaml` — Registra la resolución del parche de Next.js. YAML / pnpm.
- `README.md` — Presenta el estado actual y enlaza la entrega. Markdown.
- `STYLE_NAME.md` — Registra el tratamiento visual de la calificación. Markdown.
- `docs/architecture.md` — Resume permisos, persistencia y publicación de notas. Markdown.
- `docs/roadmap.md` — Actualiza la etapa y el trabajo pendiente. Markdown.
- `docs/submissions.md` — Documenta la calificación dentro de entregas. Markdown.
- `docs/development-journal.md` — Registra implementación, pruebas y límites reales. Markdown.
- `docs/decisions/0039-submission-grades.md` — Documenta escala, autorización y modelo de revisiones. Markdown.
- `docs/deliveries/36-submission-grades.md` — Guía de prueba e inventario. Markdown.
