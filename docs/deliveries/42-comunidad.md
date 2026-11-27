# Entrega 42 · Comunidad, notificaciones y adjuntos de entrega (Ronda 2)

Rama: `ronda2/comunidad`

## Qué se implementó

### 1. Corrección de seguridad en `downloadFile` y adjuntos en entregas
- **Regla de descarga (`apps/api/src/modules/files/files.service.ts`)**: los archivos con `purpose = 'submission'` solo pueden descargarse por su dueño (`owner_user_id === user`) o por un revisor con `submission:review` **únicamente si** el archivo está vinculado en `auluniva.submission_attachments` a una entrega en estado `submitted`. Borradores y archivos sin vincular devuelven `403`.
- **Migración `1796130000000-submission-attachments.js`**: tabla `auluniva.submission_attachments` con tope de 5 adjuntos por entrega (`position BETWEEN 1 AND 5`) y permisos para `auluniva_app`.
- **Endpoints**: `GET/PUT /api/v1/courses/:courseId/assignments/:assignmentId/submissions/:submissionId/attachments` (congelados con `409 SUBMISSION_FROZEN` una vez enviada la entrega).
- **UI**: `FileUploadDropzone` montado en `submission-draft-editor.tsx` respetando autoguardado y confirmación; lista de adjuntos descargables en `submission-receipt.tsx` y `submission-correction-panel.tsx`.
- **Pruebas**: `pnpm test:files` (8/8) cubriendo descargas denegadas para borradores/no vinculados, descarga permitida para entregas enviadas, dueño vs. otro estudiante y congelamiento al enviar.

### 2. Foros por curso
- **Migración `1796140000000-forums.js`**: tablas `auluniva.course_forums` (`discussion` | `announcements`), `auluniva.forum_topics` (`pinned`, `locked`, `hidden`) y `auluniva.forum_posts` (`parent_post_id` para respuestas anidadas, `hidden`).
- **Módulo `apps/api/src/modules/forums/`**: listado/creación de foros, temas y respuestas en hilo (texto plano), foro de anuncios de solo lectura para estudiantes y moderación docente (`fijar`, `cerrar`, `ocultar` temas y respuestas).
- **UI**: `CourseForums` montado en la pestaña **Foros** del estudiante (`student-course-journey.tsx`) y en la vista docente `/administracion/cursos/[id]/foros`. Textos en `foros.{es,en}.ts`.
- **Pruebas**: `pnpm test:forums` (4/4) verificando permisos de estudiantes, foro de anuncios solo lectura, temas cerrados y moderación docente.

### 3. Notificaciones en la app
- **Migración `1796150000000-notifications.js`**: tabla `auluniva.notifications` con eventos `assignment_new`, `grade_published`, `feedback_received`, `forum_reply` y `deadline_24h`, deduplicación por `dedupe_key` e índice por usuario/no leídas.
- **Módulo `apps/api/src/modules/notifications/`**: `GET /api/v1/notifications` (sincroniza alertas `deadline_24h` para tareas y cuestionarios publicados por vencer en 24 h), `POST /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`, e integración con `ForumsService` al responder un tema.
- **UI**: `NotificationsBell` en el encabezado de `InstitutionalShell` con insignia de no leídas, popover elevado, marcado individual y "Marcar todo como leído".
- **Pruebas**: `pnpm test:notifications` (3/3) verificando aislamiento por usuario, `404` cruzado y deduplicación.

### 4. Seed demo y verificación en navegador
- `apps/api/scripts/seed-demo.mjs` actualizado de forma idempotente con 2 foros por curso (anuncios + consultas con respuestas anidadas), un adjunto congelado en la primera entrega enviada de Ana Quispe y notificaciones de muestra.
- Verificado en navegador real (`http://127.0.0.1:3200`) a **1280 px** y **375 px** con cuentas demo estudiante y docente: sin desbordamiento horizontal, sin fechas ISO/GMT-4 crudas y con D1/D2 respetados en todas las pantallas propias y del estudiante.
