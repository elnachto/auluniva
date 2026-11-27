# Incremento34 · Cierre y reapertura manual de respuestas

21 de octubre de2026. Apertura viva2.48. Revisión manual con el responsable diferida
por petición expresa de continuar; comprobaciones automáticas e internas ejecutadas.

## Qué incorpora

Quien gestiona una tarea puede cerrar o reabrir su recepción. Cerrar impide guardar
borradores o enviar nuevas respuestas; conserva lo guardado, recibos y devoluciones.
El estudiante puede consultar su propio borrador como texto o su recibo, con las
mismas condiciones de publicación/matrícula. Docentes autorizados siguen revisando
finales y publicando devoluciones. Cerrar no despublica la tarea ni expone borradores.

Una institución por instalación, decisión por tarea y curso completo. Sin nuevos
permisos o concesiones, dependencias, estilos libres, notas o reenvíos. La fecha
sigue orientativa; no hay cierre automático con hora/zona o excepciones personales.

## Cómo probar cuando hagamos la revisión

Instalación habitual http://127.0.0.1:3000/acceso, API3001 y PostgreSQL5433. Migración
ya aplicada, datos anteriores conservados y recepción abierta inicialmente. Si los
servicios se cierran, inicia Docker Desktop y pnpm.cmd dev desde
C:\Users\Pc-s\Desktop\Auluniva. En otra copia: detener API, db:migrate y reiniciar.

1. Como administrador o docente con gestión de tareas del curso, abre Cursos →
   curso → Tareas → Editar tarea. Desmarca Permitir guardar y enviar respuestas y
   guarda. No cambies Publicada si quieres conservar lectura estudiantil.
2. Con estudiante activado y matriculado en otra sesión, abre Tu respuesta. Verás
   el aviso de cierre y el borrador guardado como texto, o el recibo/devolución
   existentes. Sin borrador se indicará; uno vacío se distingue de ausencia.
3. En una página que estaba abierta antes del cierre, intentar guardar/enviar
   recibe rechazo. Copia lo pendiente que quieras conservar y consulta lo guardado:
   la consulta sustituye texto local. No hay autoguardado de lo no confirmado.
4. Marca de nuevo el control y guarda para reabrir. El estudiante consulta otra vez,
   revisa las condiciones y guarda el borrador con la versión actual antes de enviar.
   Reabrir no permite editar o reenviar una respuesta ya final.
5. Con un estudiante que ya envió, el cierre debe conservar referencia, texto,
   fecha e instrucciones. El personal con sus permisos puede seguir leyendo la
   entrega y publicando la devolución disponible. No obtiene borradores ajenos.
6. Prueba English y móvil. Solo consultar/revisar/devolver no permite cerrar tareas;
   editar requiere assignment:manage en ese curso. Todos los grupos que comparten
   curso reciben el mismo estado. No hay excepción individual en esta etapa.

Cerrar/reabrir guarda versión y evento; dos editores no se sobrescriben. Clientes
anteriores que omiten acceptingResponses conservan el cierre al editar; refrescar
la web tras desplegar para interpretar los estados nuevos de interfaz/policy.
La migración no cierra tareas existentes o crea cuentas/respuestas de ejemplo.

## Verificación ejecutada

70 pruebas distintas aprobadas:

- API60: respuestas/devoluciones/recepción22, tareas y unidades25, estudiantes13.
- Web7: i18n4 y fechas de tareas3.
- Disponibilidad3 con PostgreSQL available en instalación habitual.
- Tipos globales, API build y build web final correctos; una migración aplicada.

Cinco casos nuevos: permiso y booleano estricto; cierre conserva borrador/recibo/
comentario y admite reintento compatible sin eventos extra; tarea creada cerrada
no crea filas y reapertura exige versión/guardado actuales; cierre confirmado
mientras un guardado espera lo impide; fallo de historial revierte cierre/versión.
Se comprobó también publicar devolución con recepción cerrada y consulta propia.
Regresiones conservan aislamiento, sesión, publicación combinada, cursor, rollback
y evidencia de los módulos anteriores. No se ejecutó toda la batería histórica.

Una regresión inicial falló porque su contrato mínimo esperaba la lista anterior
de campos. Se añadió acceptingResponses a la lista estricta esperada, sin quitar
comprobaciones de datos privados; después pasó la suite25 completa. Se corrigió
también una cadena de error española mal codificada que ya estaba en el servicio.

Navegador con base aislada: borrador preparado, tarea publicada con recepción cerrada,
Tu respuesta muestra aviso/texto y no controles de guardado/envío. Inglés conserva
el borrador original y traduce interfaz. Sin overflow horizontal a320, inspección
visual móvil y escritorio1280. Formulario de administración muestra casilla sin
marcar y tarea aún publicada; marcar y guardar reabre realmente. Estudiante vuelve
a entrar, conserva texto, ve aviso de condiciones cambiadas, editor con foco y envío
deshabilitado hasta guardar la versión actual. Sin errores de consola observados.
No auditoría exhaustiva, teléfono físico, lector, zoom200%, forced-colors, todos los
temas o nueva emulación reduced-motion. No animación nueva: controles compartidos.
La revisión humana del responsable sigue pendiente, no se declara aprobada.

## Limpieza y límites

Fixture terminada mediante su proceso y base eliminada; consulta posterior0 bases
auluniva*test*\*. Next21999 detenido tras verificar comando/padre; viewport restaurado
y pestaña aislada cerrada. API habitual se conservó; web3000 restaurada y readiness3
correctas. Sin cambios .env, configuración Docker/global, credenciales, volúmenes o
datos de prueba en institución habitual. Una pestaña anterior quedó en error interno
del navegador y no permitió recargarse por su política; se abrió acceso HTTP habitual
en una pestaña nueva, sin inspeccionar la página interna bloqueada.

Cierre no borra evidencia o datos ya recibidos en un navegador. Consultar sigue
requiriendo cuenta/matrícula/publicación vigentes; despublicar conserva la política
previa de no disponibilidad. policy open de filas guardadas no se reescribe al cerrar;
GET propio devuelve policy actual open/closed. El estado se comprueba en servicios,
con servidor/rol SQL/operador técnico como frontera de confianza. No nuevo aislamiento
SQL por fila, retención/exportación o garantías de cero vulnerabilidades.

Agenda conserva las fechas orientativas, incluso de tareas cerradas; no equivale a
lista de pendientes o puntualidad. Cutoff con hora, zona, atrasos y excepciones
necesita otra decisión/migración. Este incremento no añade notas, archivos o intentos.
Guía de dominio en [respuestas](../submissions.md); decisión ADR0037. Se mantiene
pendiente la revisión manual para cuando el responsable la solicite.

## Archivos creados o modificados

- `apps/api/migrations/1792646400000-assignment-response-reception.js` — JavaScript/PostgreSQL: añade recepción abierta por defecto y permiso SQL acotado para actualizar su estado.
- `apps/api/src/modules/assignments/assignment.input.ts` — TypeScript/NestJS: valida acceptingResponses como booleano opcional en creación y edición.
- `apps/api/src/modules/assignments/assignments.service.ts` — TypeScript/PostgreSQL: proyecta, conserva y versiona recepción junto al evento atómico de tarea.
- `apps/api/src/modules/assignments/submissions.service.ts` — TypeScript/PostgreSQL: bloquea escrituras con recepción cerrada sin ocultar evidencia o romper reintentos confirmados.
- `apps/api/test/assignments.test.mjs` — JavaScript/node:test: actualiza la lista estricta del contrato de tarea con su nuevo campo declarado.
- `apps/api/test/submissions.test.mjs` — JavaScript/node:test/PostgreSQL: agrega cinco casos de cierre, reapertura, concurrencia, evidencia y rollback.
- `apps/api/test/identity-preview.mjs` — JavaScript/NestJS: prepara opcionalmente un borrador conservado en una tarea cerrada de la base aislada.
- `apps/web/src/lib/assignment-client.ts` — TypeScript/Fetch: valida y envía el estado de recepción de la tarea.
- `apps/web/src/lib/submission-client.ts` — TypeScript/Fetch: reconoce policy open/closed y el rechazo de escritura por cierre.
- `apps/web/src/components/course-assignments.tsx` — React/TypeScript: ofrece el checkbox compartido de recepción y muestra el estado cerrado en tareas.
- `apps/web/src/components/assignment-responses.tsx` — React/TypeScript: conserva consulta de borrador/recibo cerrado y evita controles de escritura sin recepción.
- `apps/web/src/i18n/es.ts` — TypeScript: incorpora estados, control, avisos y nombres accesibles en español.
- `apps/web/src/i18n/en.ts` — TypeScript: mantiene el contrato equivalente en inglés y contenido institucional literal.
- `apps/web/src/app/privacidad/page.tsx` — Next.js/React: explica cierre manual y conservación real de respuestas.
- `apps/web/src/app/terminos/page.tsx` — Next.js/React: actualiza alcance de recepción sin inventar servicios o compromisos legales.
- `README.md` — Markdown: presenta el incremento34 y la revisión manual diferida por el responsable.
- `docs/architecture.md` — Markdown: describe estado por tarea, contratos, bloqueo y conservación de evidencia.
- `docs/submissions.md` — Markdown: documenta cierre, reapertura, reintentos, versiones y límites de fechas.
- `docs/assignments.md` — Markdown: conecta el campo opcional de recepción con gestión y publicación existentes.
- `docs/permissions.md` — Markdown: sitúa el cierre en assignment:manage por curso sin ampliar permisos de revisión.
- `docs/students.md` — Markdown: explica consulta del borrador cerrado y continuidad al reabrir.
- `docs/teaching-access.md` — Markdown: distingue gestionar recepción de revisar y publicar devoluciones.
- `docs/security.md` — Markdown: registra comprobación del cierre en servidor, concurrencia y frontera de confianza.
- `docs/roadmap.md` — Markdown: registra cierre manual y deja pendientes hora/zona, intentos y evaluación.
- `STYLE_NAME.md` — Markdown: fija Apertura viva2.48 y reutilización de controles/estados sin adornos nuevos.
- `docs/decisions/0037-manual-assignment-reception.md` — Markdown: justifica separar recepción de publicación y fecha.
- `docs/development-journal.md` — Markdown: registra autorización, pruebas ejecutadas, evidencia y limpieza.
- `docs/deliveries/34-manual-response-reception.md` — Markdown: reúne instrucciones para después, resultados e inventario por archivo.
- `C:/Users/Pc-s/.codex/outputs/auluniva/response-closed-34.jpg` — JPEG: captura inspeccionada de borrador conservado y recepción cerrada con datos ficticios.
