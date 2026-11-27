# Incremento32 · Respuestas escritas reales

21 de octubre de2026. Apertura viva2.46. Para revisión del responsable.

## Qué funciona

El estudiante matriculado guarda un borrador privado y lo envía definitivamente a
una tarea publicada. El recibo conserva respuesta, referencia, instrucciones y hora
de PostgreSQL; no se sustituye al editar después la tarea. La administración y
los docentes con Consultar entregas recibidas del curso ven solo respuestas finales.
Gestionar tareas no concede ese acceso. No se amplían concesiones existentes.

Todo continúa dentro de la instalación de cada institución. Sin nuevas dependencias,
archivos, calificaciones, reenvíos, autoguardado o motor de horarios. Las fechas de
tareas siguen siendo orientativas: política open explícita, sin cierre por hora o
etiqueta de retraso. Studio, temas y lectura del aula se conservan.

## Cómo probar

Servicios habituales en http://127.0.0.1:3000 y API3001; PostgreSQL5433. La migración
ya está aplicada. Si cerraste servicios, abre Docker Desktop, entra en la carpeta
C:\Users\Pc-s\Desktop\Auluniva y ejecuta pnpm.cmd dev. En otra copia, detener
API, ejecutar pnpm.cmd db:migrate y reiniciar antes de usar las rutas nuevas.

1. Con tu cuenta administradora, abre Cursos y un curso. Crea o elige una tarea
   publicada; si está dentro de una unidad, publica también la unidad. Conservar
   datos de prueba que quieras guardar: esta entrega no añade borrado.
2. Usa una cuenta estudiante de prueba que controles, activada y matriculada en ese
   curso. Puedes prepararla en Estudiantes e invitarla; la persona establece su
   propia contraseña mediante el enlace privado. En otro navegador/sesión entra
   como estudiante y abre el curso → Tareas → Tu respuesta. Ver como estudiante
   del administrador es solo preview y nunca permite enviar por otra persona.
3. Escribe y pulsa Guardar borrador. Cierra, recarga y vuelve a abrir: debe conservar
   el texto. Cambiarlo sin guardar y pulsar Escape permite Seguir escribiendo o
   Cerrar sin guardar. La administración no debe ver ese borrador en recepción.
4. Guarda la versión final y pulsa Enviar respuesta solo cuando quieras conservar
   esa entrega: no se puede editar o reenviar todavía. Debe aparecer fecha con zona,
   referencia e instrucciones al enviar. Recargar conserva el mismo recibo.
5. Con administración abre Tareas → Entregas recibidas. Para revisar con una cuenta
   docente real, el administrador debe elegir conscientemente el nuevo permiso en
   Acceso docente al curso → Qué puede hacer. El permiso cubre el curso completo,
   incluidos grupos que lo compartan. Solo Consultar o Gestionar tareas no basta.
6. Prueba English y móvil: controles y fechas se traducen; tu respuesta y las
   instrucciones conservan su idioma original. Preferencias permite detener movimiento.

Un conflicto o resultado incierto bloquea escrituras hasta Consultar respuesta
guardada. Esa consulta recupera lo confirmado por servidor y sustituye el texto
local; conserva aparte cualquier cambio local que quieras recuperar. Guarda antes
de cambiar de página o recargar: no hay autoguardado ni protección de navegación.

## Verificación ejecutada

119 pruebas distintas aprobadas en esta sesión:

- API104: respuestas11, docentes15, cursos16, estudiantes13, tareas/unidades25,
  identidad14 y estructura10. Bases PostgreSQL temporales y rol runtime real.
- Web12: i18n4, navegación de sesión5 y fechas de tareas3.
- Disponibilidad3, en instalación habitual con PostgreSQL available.
- Tipos globales, compilación API y build web final correctos. Una migración aplicada
  a la instalación habitual, sin borrar ni reemplazar sus datos o volúmenes.

La suite nueva verifica CSRF, campos extra, rol, tarea/unidad privada, cambio de
curso/institución, borradores ajenos, independencia de revisión, concurrencia,
instrucciones nuevas, envío idempotente, reloj PostgreSQL, snapshot, trigger final,
rollback por evento fallido, revocación mientras espera, curso filtrado antes de
cursor, paginación20+3, FK, reinicio y logout. La comparación temporal se corrigió
para usar antes/después del mismo reloj PostgreSQL, no el reloj diferente del host.
La prueba de permisos estudiantiles se actualizó por la capacidad propia nueva;
el resto de sus denegaciones se conserva.

Navegador con base aislada: estudiante real de fixture guarda, cierra/reabre y
recarga borrador; Escape/seguir/descartar conservan lo esperado. Enviar entrega foco
al recibo; recarga conserva UUID, texto y fecha. Revisor con solo consulta+revisión
lee la entrega e instrucciones, sin edición ni acción propia. Administración ve
la casilla independiente seleccionada sin modificar permisos por UI. Preview no
ofrece acciones propias o de revisión. Catálogos es/en con texto literal y fecha
localizada con zona. Movimiento off deja animationName none.

Formulario sin desbordamiento horizontal a320/390/768/1024; escritorio por defecto
1280 inspeccionado. Recibo a320 y recepción docente a390 sin desbordamiento. Diálogo
móvil390 inspeccionado visualmente. Se corrigió foco tras guardar y bloqueo de
scroll de fondo mientras este diálogo está abierto. Sin errores de consola
observados; continúa aviso previo de LCP/loading del SVG de marca.

No se comprobaron teléfono físico, lector exhaustivo, zoom200%, colores forzados,
todos los temas institucionales ni una nueva emulación de reduced-motion. La
paginación extensa/revocación/errores de red se verifican en API; no se simularon
todos esos estados en navegador. Las pruebas no constituyen auditoría global ni
garantizan ausencia absoluta de vulnerabilidades. Nuevas respuestas no se guardaron
en la institución habitual: las capturas usan exclusivamente datos ficticios.

## Entorno y límites

Docker estaba cerrado y falló al iniciar por un socket temporal de run. Se cerraron
solo Docker Desktop/backend, se verificaron rutas y movió su directorio temporal a
C:/Users/Pc-s/AppData/Local/Docker/run-backup-8a856dae4e404c668af594042f401752,
sin borrar volúmenes o cambiar configuración global. PostgreSQL quedó healthy.

Fixture cerrada mediante su proceso y base eliminada; consulta posterior:0 bases
auluniva*test*\*. Web21999 detenida tras verificar comando y padre. Pestaña temporal
cerrada y viewport restaurado. Servicios habituales3000/3001 restaurados mediante
pnpm dev. Sin cambios .env, credenciales o grants de la institución habitual.

Retirar matrícula o despublicar tarea/unidad retira consulta propia, preservando
la evidencia. Revisor autorizado puede consultar por tarea archivada vía API; no
hay todavía archivo histórico completo en UI para docentes sin gestión. Sin
retención, eliminación o exportación personal automática. Operador técnico SQL y
backups siguen dentro de la frontera de confianza. Nuevas notas, intentos y archivos
necesitan políticas y permisos específicos. Ver docs/submissions.md y ADR0035.

Privacidad y Términos describen funciones actuales con edición21oct; el operador y
revisión antes de apertura pública siguen pendientes. Páginas informativas públicas
conservan por ahora su marco español; toda la interfaz institucional nueva usa es/en.
No se inventan aceptación contractual, responsable legal o certificaciones.

## Archivos creados o modificados

- `apps/api/migrations/1792473600000-written-submissions.js` — JavaScript/PostgreSQL: crea respuestas, snapshots, eventos, relaciones y protección de finales; admite el permiso nuevo sin concederlo.
- `apps/api/src/modules/assignments/submission.input.ts` — TypeScript/NestJS: valida campos, texto y versiones de borrador y envío.
- `apps/api/src/modules/assignments/submissions.controller.ts` — TypeScript/NestJS: expone lectura propia, guardado, envío y recepción con políticas explícitas.
- `apps/api/src/modules/assignments/submissions.service.ts` — TypeScript/PostgreSQL: resuelve autoría, acceso vivo, concurrencia, recibo inmutable y recepción paginada.
- `apps/api/src/modules/assignments/assignments.module.ts` — TypeScript/NestJS: registra el controlador y servicio de respuestas en el módulo de tareas.
- `apps/api/src/modules/courses/courses.service.ts` — TypeScript/PostgreSQL: comprueba y proyecta revisión de respuestas por curso.
- `apps/api/src/modules/identity/access.policy.ts` — TypeScript/NestJS: registra escritura propia y revisión explícita, sin escritura estudiantil para administradores.
- `apps/api/src/modules/identity/identity.service.ts` — TypeScript/PostgreSQL: añade capacidad de respuesta propia a cuentas estudiantiles activas.
- `apps/api/src/modules/teaching/teaching.input.ts` — TypeScript/NestJS: admite submission:review en la lista estricta de concesiones docentes.
- `apps/api/test/submissions.test.mjs` — JavaScript/node:test/PostgreSQL: verifica privacidad, permisos, versiones, evidencia, revocación, rollback y reinicio.
- `apps/api/test/students.test.mjs` — JavaScript/node:test: actualiza el contrato esperado de permisos estudiantiles conservando las comprobaciones negativas.
- `apps/api/test/identity-preview.mjs` — JavaScript/NestJS/PostgreSQL: prepara opcionalmente un revisor ficticio en la base aislada de revisión.
- `apps/api/package.json` — JSON/pnpm: registra la suite test:submissions del backend.
- `package.json` — JSON/pnpm: añade el acceso raíz a la nueva suite con compilación previa de API.
- `apps/web/src/lib/submission-client.ts` — TypeScript/Fetch: valida respuestas HTTP, controla sesión, errores y escrituras no confirmadas.
- `apps/web/src/components/assignment-responses.tsx` — React/TypeScript: ofrece borrador privado, envío, recibo, recepción y cierre accesible con cambios pendientes.
- `apps/web/src/styles/submissions.css` — CSS: adapta el diálogo y texto de respuestas a los tokens y tamaños institucionales.
- `apps/web/src/app/globals.css` — CSS: incorpora la hoja compartida de respuestas.
- `apps/web/src/components/course-detail.tsx` — React/TypeScript: habilita respuesta propia solo para una cuenta estudiante real.
- `apps/web/src/components/course-workspace.tsx` — React/TypeScript: transmite capacidades sin habilitarlas en el borrador de composición.
- `apps/web/src/components/course-content.tsx` — React/TypeScript: conecta permisos con tareas y unidades, excluyendo revisión en preview.
- `apps/web/src/components/course-units.tsx` — React/TypeScript: conserva las mismas acciones de respuesta dentro de tareas vinculadas a unidades.
- `apps/web/src/components/course-assignments.tsx` — React/TypeScript: muestra acciones autorizadas por tarea sin cambiar su edición/publicación.
- `apps/web/src/lib/course-client.ts` — TypeScript: reconoce submission:review en el contrato de cursos.
- `apps/web/src/lib/teaching-client.ts` — TypeScript/Fetch: valida, conserva y envía el permiso de revisión independiente.
- `apps/web/src/components/course-teaching-access.tsx` — React/TypeScript: añade la casilla explícita de revisión y su descripción en las concesiones.
- `apps/web/src/i18n/es.ts` — TypeScript: incorpora mensajes, estados, errores y nombres accesibles en español; actualiza alcance de matrícula.
- `apps/web/src/i18n/en.ts` — TypeScript: mantiene los mismos contratos de mensajes en inglés sin traducir contenidos institucionales.
- `apps/web/src/app/privacidad/page.tsx` — Next.js/React: describe respuestas, snapshots, acceso, conservación y límites reales de esta versión.
- `apps/web/src/app/terminos/page.tsx` — Next.js/React: actualiza el alcance de respuestas y lo que sigue pendiente.
- `apps/web/src/components/legal-document.tsx` — React/TypeScript: permite indicar la edición de cada documento sin cambiar la de los demás.
- `STYLE_NAME.md` — Markdown: documenta Apertura viva2.46, foco, recibos y composición del diálogo.
- `README.md` — Markdown: presenta el estado32 y enlaza la guía vigente.
- `docs/architecture.md` — Markdown: registra módulo, persistencia, transacciones y ámbito institucional de respuestas.
- `docs/assignments.md` — Markdown: conecta gestión de tareas con respuestas y fechas orientativas.
- `docs/submissions.md` — Markdown: explica flujo, API, política temporal, conservación y evolución de intentos/evaluación.
- `docs/permissions.md` — Markdown: distingue autoría propia, revisión por curso y gestión de tareas.
- `docs/teaching-access.md` — Markdown: explica la concesión explícita de revisión sin ampliar accesos existentes.
- `docs/students.md` — Markdown: actualiza permisos y alcance de la matrícula para responder tareas.
- `docs/security.md` — Markdown: registra controles, amenazas cubiertas y límites de privacidad/operación.
- `docs/roadmap.md` — Markdown: sitúa la revisión32 antes de nuevos módulos y conserva la validación UCB futura.
- `docs/decisions/0035-written-responses-and-receipts.md` — Markdown: justifica política open, snapshots, permisos independientes y finales inmutables.
- `docs/development-journal.md` — Markdown: registra pruebas ejecutadas, ajustes, recuperación local y limpieza.
- `docs/deliveries/32-written-responses.md` — Markdown: reúne pasos de prueba, evidencias, límites e inventario de esta entrega.
- `C:/Users/Pc-s/.codex/outputs/auluniva/response-draft-32.jpg` — JPEG: evidencia visual inspeccionada de borrador guardado del estudiante ficticio.
- `C:/Users/Pc-s/.codex/outputs/auluniva/response-receipt-32.jpg` — JPEG: evidencia visual inspeccionada de recibo definitivo de la misma respuesta.
- `C:/Users/Pc-s/.codex/outputs/auluniva/responses-review-32.jpg` — JPEG: evidencia visual inspeccionada de consulta docente con las instrucciones conservadas.

Esperar revisión y pruebas del responsable antes de comenzar el siguiente incremento.
