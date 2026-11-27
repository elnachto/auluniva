# Entrega 41b · Pulido estudiantil, archivos/materiales y libro de calificaciones

## Qué hace

- **Pulido de Ronda 1 (puntos 1–6)**:
  - **Inicio explícito del cuestionario**: abrir `/aula/cursos/[id]/cuestionarios/[quizId]` solo consulta `GET` y muestra instrucciones, intentos usados/disponibles, tiempo límite, cierre y política de resultados; el intento se crea únicamente al pulsar «Empezar cuestionario» (`POST`).
  - **Rendición responsiva**: dos columnas solo desde `1100px`; por debajo, el mapa de preguntas se ubica arriba en una franja compacta, con enunciado reducido y opciones a ancho completo.
  - **Formateador único (`apps/web/src/lib/format-date.ts`)**: `formatDate`, `formatDateTime` y `formatRelativeDays` sin segundos, sin `GMT-4` y sin ISO crudo, aplicado en inicio, curso, cuestionario, calendario y calificaciones.
  - **Cabecera del curso y filas**: segunda línea corta («Tu recorrido.»), código en mayúsculas como metadato, título en columna ancha con tipo/acción angostos, y «Lo que viene» limitado a 4 tarjetas + enlace «Ver calendario».
- **Bloque A · Archivos y materiales (`apps/api/src/modules/files/` + `components/files/`)**:
  - Migración `1796110000000-files-and-materials.js`, interfaz `FileStorageDriver` lista para S3 con `LocalDiskStorageDriver` (`FILE_STORAGE_DIR`), límite estricto de 25 MB, validación por magic bytes (PDF, PNG, JPEG, GIF, WebP, ZIP/Office, texto UTF-8; rechaza ejecutables y extensiones falsificadas) y descarga autenticada por API verificando permisos en cada petición.
  - Materiales por unidad (archivo o enlace externo, visibilidad combinada con la unidad) visibles en el recorrido del estudiante y gestionables en `/administracion/cursos/[id]/materiales`.
  - Componente reutilizable `FileUploadDropzone` (arrastrar y soltar, progreso real, hasta 5 adjuntos y modo congelado) exportado en `apps/web/src/components/files/` para que ChatGPT lo monte en entregas.
- **Bloque B · Libro de calificaciones (`apps/api/src/modules/gradebook/` + `gradebook-table.tsx` + `student-grades-view.tsx`)**:
  - Migración `1796120000000-gradebook.js`, agregación de `GradeSource` (tareas y cuestionarios), categorías con ponderación, nota final ponderada y exportación CSV para Excel en español (UTF-8 BOM, `;`, coma decimal y protección contra inyección de fórmulas) en `/administracion/cursos/[id]/calificaciones`.
  - Pestaña «Mis notas» en el recorrido del estudiante con su promedio real en un `ProgressRing`.
- **Seed demo actualizado**: `pnpm db:seed:demo` siembra también un PDF real en disco, un enlace de referencia por curso y categorías ponderadas (`Tareas 60%`, `Cuestionarios 40%`).

## Cómo probarlo

1. `pnpm db:migrate && pnpm db:seed:demo`
2. `pnpm typecheck && pnpm test:i18n && pnpm --filter @auluniva/web test:format-date && pnpm test:files && pnpm test:gradebook && pnpm test:quizzes`
3. Revisar en `http://127.0.0.1:3200`:
   - Estudiante (`ana.quispe@demo.auluniva.test`): `/aula`, `/aula/cursos/<id>` (materiales descargables y pestaña «Mis notas»), `/aula/cursos/<id>/cuestionarios/<quizId>` (pantalla de inicio y rendición a 1280/900/375 px).
   - Docente (`docente@demo.auluniva.test`): `/administracion/cursos/<id>/materiales` y `/administracion/cursos/<id>/calificaciones` (tabla, ponderaciones y descarga CSV).

## Archivos tocados

- `apps/web/src/lib/format-date.ts` y `apps/web/test/format-date.test.mjs`: formateador único de fechas y pruebas.
- `apps/api/src/modules/quizzes/quizzes.service.ts` y `apps/web/src/components/quiz-runner.tsx`: pantalla de inicio de cuestionario sin auto-crear intentos y diseño a 1100 px.
- `apps/web/src/components/student-home.tsx`, `student-course-journey.tsx`, `calendar-view.tsx`: fechas limpias, 4 tarjetas + «Ver calendario», cabecera corta, materiales y pestaña «Mis notas».
- `apps/api/migrations/1796110000000-files-and-materials.js` y `apps/api/src/modules/files/*`: almacenamiento en disco, magic bytes, descarga con permisos y materiales.
- `apps/api/test/files.test.mjs`: pruebas de magic bytes, URLs y permisos.
- `apps/web/src/lib/files-client.ts`, `components/files/file-upload-dropzone.tsx`, `course-materials-manager.tsx`, `app/administracion/cursos/[id]/materiales/page.tsx`: subida con progreso real y gestión de materiales.
- `apps/api/migrations/1796120000000-gradebook.js` y `apps/api/src/modules/gradebook/*`: libro de calificaciones, ponderaciones y CSV Excel.
- `apps/api/test/gradebook.test.mjs`: pruebas de cálculo ponderado, CSV y permisos.
- `apps/web/src/lib/gradebook-client.ts`, `components/gradebook-table.tsx`, `components/student-grades-view.tsx`, `app/administracion/cursos/[id]/calificaciones/page.tsx`: interfaz docente y «Mis notas».
- `apps/api/scripts/seed-demo.mjs`: añade materiales (PDF + enlace) y categorías ponderadas al seed idempotente.
- `apps/web/src/i18n/features/{archivos,calificaciones,cuestionarios,estudiante}.{es,en}.ts`: textos en español e inglés.
- `apps/web/src/styles/apertura-3.css`, `apps/api/src/app.module.ts`, `apps/api/package.json`, `apps/web/package.json`, `package.json`: estilos, registros y scripts.
- `docs/deliveries/41b-materiales-calificaciones.md`: documentación de esta entrega.
