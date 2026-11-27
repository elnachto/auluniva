# Incremento33 · Devolución escrita sobre una entrega

21 de octubre de2026. Apertura viva2.47. Implementado para revisión del responsable.

## Resultado y alcance

El personal autorizado publica una devolución escrita sobre una respuesta final.
El estudiante la consulta junto a su propio recibo, con autor y fecha. Respuesta,
instrucciones y hora de entrega originales no cambian. Publicar requiere un permiso
adicional por curso y no se concede por gestionar tareas o consultar entregas.

Una sola devolución publicada por entrega en esta etapa: sin edición, segunda
publicación, retiro, notas, adjuntos o correo. No borrador guardado de devolución,
ni autoguardado. Fechas de tareas siguen orientativas, sin cambiar política open.
No se modifica Studio, el contrato de tema o la jerarquía académica. Sin nuevas
bibliotecas. Contexto institucional conservado, sin multitenancy completo.

## Cómo probar

La instalación habitual está en http://127.0.0.1:3000/acceso; entra con tu cuenta
habitual. API3001 y PostgreSQL5433 activos, migración ya aplicada. Si se cerraron,
inicia Docker Desktop y ejecuta pnpm.cmd dev desde C:\Users\Pc-s\Desktop\Auluniva.
En otra copia: detener API, pnpm.cmd db:migrate y reiniciar antes de usar este flujo.

1. Usa un curso y una entrega escrita ya enviada por un estudiante de prueba que
   controles. Si aún no la tienes, activa/matricula la cuenta, publica tarea y
   unidad si corresponde, entra como estudiante y guarda/envía una respuesta.
   No se puede publicar devolución sobre un borrador estudiantil.
2. Como administrador, abre curso → Tareas → Entregas recibidas → Escribir
   devolución. Escribe el comentario y pulsa Publicar devolución solo si deseas
   conservarlo: es definitivo en esta etapa. No se puede editar o borrar todavía.
3. Si revisará una cuenta docente, el administrador debe elegir conscientemente
   Consultar entregas recibidas del curso y Publicar devoluciones escritas del
   curso en Acceso docente → Qué puede hacer. Consultar curso es obligatorio.
   Publicación se deshabilita sin revisión y se desmarca si retiras revisión.
   El permiso cubre todo el curso, incluidos grupos que lo compartan.
4. Con estudiante en otro navegador/sesión, abre curso → Tareas → Tu respuesta.
   Debe ver el mismo recibo y una devolución con autor y fecha. Recarga: se conserva.
   Ver como estudiante de administración es preview y no suplanta a esa cuenta.
5. Prueba escribir otra devolución sin publicar y cerrar/Escape: permite seguir
   escribiendo o cerrar sin conservarla. Cancelar devolución descarta el texto
   pendiente. Recargar/cambiar de página no conserva este texto: no hay autosave.
6. Prueba English y móvil. Se traducen los controles y las fechas con zona, pero
   respuesta y comentario mantienen su idioma original. Preferencias sigue
   permitiendo desactivar el movimiento.

Dos publicaciones simultáneas distintas no se sobrescriben. Si hay conflicto o
resultado incierto, consulta lo publicado antes de continuar. Esa consulta sustituye
el texto local por lo confirmado; copia aparte lo pendiente que quieras conservar.
La migración no agrega permisos a docentes existentes ni crea datos de prueba en tu
institución. Las capturas siguientes proceden solo de una base aislada ficticia.

## Verificación ejecutada

90 pruebas distintas aprobadas en esta entrega:

- API75: respuestas/devoluciones17, acceso docente15, cursos16, identidad14 y
  estudiantes13, con PostgreSQL temporal y rol runtime real.
- Web12: i18n4, navegación de sesión5 y fechas3.
- Disponibilidad3 con PostgreSQL available en la instalación habitual.
- Tipos globales, compilación API y build web final correctos. Una migración
  aplicada conservando tablas/datos anteriores y concesiones docentes.

Los seis casos nuevos y la persistencia ampliada verifican: dependencia de permiso,
CSRF, campos de autoridad y texto inválidos, rechazo de borradores/contexto ajeno,
trigger/FK, rollback ante evento fallido, dos publicaciones concurrentes, fecha DB,
autor real, reintento idéntico sin evento extra, rechazo de sustitución/otro autor,
privilegios SQL sin UPDATE/DELETE, consulta propia sin comentarios ajenos, recepción
paginada sin correos, tarea archivada, revocación mientras espera y servicio directo.
La respuesta final conserva body/version/submittedAt/snapshot. API de lectura carga
comentarios de la página en una consulta conjunta acotada, no una consulta por fila.

Navegador aislado: estudiante envía, ve ausencia inicial de comentario; docente abre
campo con foco, escribe, Escape/seguir conserva texto, cerrar sin guardar lo descarta.
Publica, foco pasa a la devolución, recarga conserva autor/texto/fecha sin editor.
Estudiante vuelve a entrar y ve esa devolución con la misma referencia de entrega.
Inglés localiza interfaz/fecha y conserva comentario literal. Movimiento off produce
animationName none. Se inspeccionó la casilla de publicación desde administración
sin cambiar permisos por UI. Preview sin controles de respuestas o devoluciones.

Editor y recibo sin overflow horizontal a320/390; editor móvil390 inspeccionado y
escritorio por defecto1280. No teléfono físico, lector exhaustivo, zoom200%, todos
los temas, colores forzados o nueva emulación reduced-motion. Inglés comprobado en
lectura, no todos los estados del editor. Revocación/paginación/error incierto se
cubren en API y lógica; no todos esos estados se reprodujeron en navegador. Sin
errores de consola observados; aviso previo LCP/loading del logo continúa. Pruebas
no equivalen a auditoría de seguridad integral ni garantía de cero vulnerabilidades.

Se corrigieron durante implementación la ubicación de mensajes ingleses, el tipo
del ref de foco y una recodificación de textos existentes a UTF-8. Comprobación de
tipos falló antes de esas correcciones; el resultado final pasa. Primer intento de
suite cancelado por PostgreSQL detenido, no contabilizado como prueba aprobada.

## Entorno y conservación

Docker cerrado al comenzar pruebas. El inicio falló por el socket temporal
userAnalyticsOtlpHttp.sock. Se detuvieron solo procesos oficiales Docker Desktop/
backend, verificaron rutas y movió run al respaldo
C:/Users/Pc-s/AppData/Local/Docker/run-backup-feedback-0acf8fbfaef64784bf3ebec5fd175d9f.
Reinicio oficial, PostgreSQL healthy; no borrado de volúmenes o cambio global.

Fixture terminada por stdin y su base eliminada; consulta posterior0 bases de
prueba. Next21999 detenido tras verificar proceso/padre; viewport restaurado y
pestaña de revisión cerrada. Servicios habituales3000/3001 restaurados con pnpm dev.
Sin cambios .env, credenciales o grants/datos de la institución habitual.

Una pestaña residual antigua estaba en un error interno del navegador y no pudo
inspeccionarse por su política de URL. No se accedió a esa página: se abrió una
pestaña nueva del acceso HTTP habitual para revisar la instalación normal.

Retirar acceso no borra evidencia o datos previamente recibidos por un navegador.
Operador SQL y backups continúan en frontera de confianza. Sin retención, exportación
o eliminación personal automáticas. Una corrección futura requerirá revisión/retiro
auditados, sin sobrescribir comentario/autor/hora originales. Notas tendrán capacidad,
escala y entidad propias; este permiso no permite cambiarlas. Contrato y decisión en
[respuestas](../submissions.md) y ADR0036. Privacidad/Términos describen este alcance;
su marco público sigue en español y requiere operador/revisión antes de publicación.

## Archivos creados o modificados

- `apps/api/migrations/1792560000000-submission-feedback.js` — JavaScript/PostgreSQL: crea devoluciones, refuerza su vínculo a finales y registra la nueva capacidad sin concederla.
- `apps/api/src/modules/identity/access.policy.ts` — TypeScript/NestJS: registra publicación de devoluciones como capacidad administrativa explícita.
- `apps/api/src/modules/teaching/teaching.input.ts` — TypeScript/NestJS: valida publicación y su dependencia de consultar entregas en cada concesión.
- `apps/api/src/modules/courses/courses.service.ts` — TypeScript/PostgreSQL: comprueba y proyecta publicación autorizada por curso.
- `apps/api/src/modules/assignments/submission.input.ts` — TypeScript/NestJS: acepta solo texto acotado para publicar una devolución.
- `apps/api/src/modules/assignments/submissions.controller.ts` — TypeScript/NestJS: expone la ruta de publicación con política explícita y parámetros estrictos.
- `apps/api/src/modules/assignments/submissions.service.ts` — TypeScript/PostgreSQL: publica con autoría real, evento atómico y reintento idempotente; proyecta devoluciones autorizadas.
- `apps/api/test/submissions.test.mjs` — JavaScript/node:test/PostgreSQL: agrega seis casos de devolución y comprueba persistencia del comentario al reiniciar.
- `apps/api/test/identity-preview.mjs` — JavaScript/NestJS: prepara opcionalmente un docente autorizado solo en la fixture aislada.
- `apps/web/src/lib/course-client.ts` — TypeScript: reconoce la capacidad nueva en el contrato de cursos.
- `apps/web/src/lib/teaching-client.ts` — TypeScript/Fetch: conserva y envía la elección explícita de publicar devoluciones.
- `apps/web/src/components/course-teaching-access.tsx` — React/TypeScript: añade la casilla de publicación dependiente de consulta, sin activaciones ocultas.
- `apps/web/src/components/course-content.tsx` — React/TypeScript: transmite el permiso efectivo por curso y lo desactiva en preview.
- `apps/web/src/components/course-units.tsx` — React/TypeScript: conserva las mismas acciones de devolución en tareas de unidades.
- `apps/web/src/components/course-assignments.tsx` — React/TypeScript: conecta el permiso de publicación con cada tarea.
- `apps/web/src/lib/submission-client.ts` — TypeScript/Fetch: valida la devolución en recibos y publica texto con errores y resultado incierto controlados.
- `apps/web/src/components/assignment-responses.tsx` — React/TypeScript: añade escritura/publicación, protección de texto pendiente, foco y lectura de devoluciones.
- `apps/web/src/components/submission-feedback.tsx` — React/TypeScript/Intl: presenta comentario, autor y fecha localizada sin ejecutar HTML.
- `apps/web/src/styles/submissions.css` — CSS: integra la devolución y su campo en el diálogo con tokens institucionales.
- `apps/web/src/i18n/es.ts` — TypeScript: registra permisos, acciones, ayudas, errores y nombres accesibles en español.
- `apps/web/src/i18n/en.ts` — TypeScript: mantiene el mismo contrato de mensajes y fechas en inglés.
- `apps/web/src/app/privacidad/page.tsx` — Next.js/React: describe datos, autoría, consulta y conservación real de devoluciones.
- `apps/web/src/app/terminos/page.tsx` — Next.js/React: actualiza el alcance funcional sin inventar condiciones de un servicio público.
- `README.md` — Markdown: presenta el estado33 y enlaza la guía de revisión.
- `docs/architecture.md` — Markdown: documenta tabla separada, permisos, transacción y carga acotada por página.
- `docs/submissions.md` — Markdown: amplía contrato, publicación, reintentos, conservación y evolución de devoluciones.
- `docs/permissions.md` — Markdown: diferencia publicar, consultar y gestionar tareas por ámbito.
- `docs/teaching-access.md` — Markdown: explica cómo conceder y usar la publicación independiente.
- `docs/students.md` — Markdown: explica la consulta propia de la devolución sin nuevos permisos estudiantiles.
- `docs/assignments.md` — Markdown: conecta las tareas con la revisión escrita y mantiene sus límites.
- `docs/security.md` — Markdown: registra controles, evidencia y frontera de confianza técnica.
- `docs/roadmap.md` — Markdown: sitúa revisión33 antes de continuar hacia nuevas funciones.
- `STYLE_NAME.md` — Markdown: documenta Apertura viva2.47, comentario firmado y foco sin nuevos adornos.
- `docs/decisions/0036-written-feedback-on-receipts.md` — Markdown: justifica permiso propio y devolución separada del recibo.
- `docs/development-journal.md` — Markdown: registra ejecución, incidencias corregidas, evidencias y limpieza.
- `docs/deliveries/33-written-feedback.md` — Markdown: reúne esta guía, resultados y una línea de función/tecnología por archivo.
- `C:/Users/Pc-s/.codex/outputs/auluniva/feedback-published-33.jpg` — JPEG: evidencia visual inspeccionada de publicación docente con confirmación, con datos ficticios.
- `C:/Users/Pc-s/.codex/outputs/auluniva/feedback-student-33.jpg` — JPEG: evidencia visual inspeccionada de recibo y comentario vistos por el estudiante, con datos ficticios.

Revisar este incremento con el responsable antes de pasar a otra etapa.
