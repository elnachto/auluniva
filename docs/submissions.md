# Respuestas escritas y recibos

Incrementos32–34, 21 de octubre de2026. Revisión manual diferida por petición del responsable.

## Recorrido

Estudiante activo/activado y matriculado: curso → Tareas (o tarea de unidad) →
Tu respuesta. Escribe hasta8.000 unidades de longitud JavaScript, guarda borrador,
cierra/recarga y vuelve a abrir para comprobar persistencia. No autoguardado.
Enviar respuesta solo se habilita con texto no vacío guardado y sin cambios locales.
Antes de enviar se indica que es definitivo. Tras enviarlo aparece recibo, fecha
con zona, referencia, texto e instrucciones del envío. No hay edición o reenvío.
Escape/cerrar con cambios permite seguir o descartar solo lo no guardado.

Administración: abre Tareas → Entregas recibidas. Para un docente, configura en
Acceso docente al curso → Qué puede hacer → Consultar entregas recibidas del curso.
Consultar curso es obligatorio; gestionar tareas y revisar respuestas son opciones
independientes. Elegir solo lectura no concede revisión. Concesiones ya existentes
no se amplían al migrar. El docente no obtiene directorio o correos estudiantiles.
Ver como estudiante es lectura previa, sin suplantación ni envíos de prueba.

## Política temporal explícita

Las fechas actuales son días orientativos, no horas de cierre. Política open en
cada respuesta como evidencia de recepción abierta sin cierre horario. Desde34
se permite guardar/enviar incluso después de ese día mientras la recepción manual
esté abierta, tarea y unidad publicadas y acceso activo. No etiquetas de
retraso o puntualidad. Recibo usa clock_timestamp de PostgreSQL, serializa UTC y
localiza con el idioma y zona del navegador. Reloj del servidor debe mantenerse
correcto operativamente; no se usa fecha enviada por cliente o Date.now del navegador.

Un cierre real será otro incremento con zona institucional, dueAt/cutoffAt, reglas
al modificar fechas/publicación y política para registros previos. No convertir
automáticamente los días existentes en medianoche de una zona inventada.

## API (prefijo /api/v1)

Base /courses/:courseId/assignments/:id:

| Método/ruta                                     | Contrato                                                                            | Autoridad                                         |
| ----------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------- |
| GET /my-response                                | Sin query; policy actual open/closed, instrucciones y borrador/recibo propio o null | submission:write + cuenta/matrícula + publicación |
| POST /my-response/draft                         | version, assignmentVersion, body literal                                            | Mismo autor real; devuelve fila guardada          |
| POST /my-response/send                          | version, assignmentVersion; sin body/actor/fecha                                    | Envía borrador guardado; devuelve recibo          |
| GET /received-responses                         | after UUID opcional, página20, devolución por entrega o null                        | submission:review específico del curso            |
| POST /received-responses/:submissionId/feedback | body literal no vacío, hasta4.000 unidades UTF-16                                   | submission:feedback y submission:review del curso |

Campos desconocidos y UUID/query inválidos se rechazan. Version0 solo representa
respuesta aún no creada; assignmentVersion>=1. Respuestas401/403 no conceden datos;
404 para recurso no disponible en el contexto. 409 exige consulta tras conflicto,
final ya bloqueado o texto vacío, con códigos específicos. POST conserva el201 de
Nest, incluso reintento idempotente; no implica una segunda fila. Cabeceras CSRF y
sesión actuales, respuestas privadas no-store. Contrato de recepción sin email.

Todas las operaciones reutilizan transacción/bloqueo de CoursesService, vuelven a
comprobar sesión y acceso, luego autor o permiso por objeto. Cambiar IDs no elige
cuenta o institución. Filtros de institución/curso/tarea/estado se aplican antes de
resolver el cursor. Solo el propietario ve su borrador en API; gestores de tareas
no lo reciben. El personal revisor ve finales con nombre actual de la cuenta,
texto y snapshot de tarea, sin correo. El nombre no se conserva como snapshot.

## Persistencia, concurrencia y conservación

assignment_submissions usa UUID estable, referencias institucionales compuestas a
tarea, cuenta/usuario y matrícula; unicidad por cuenta/tarea en curso. Dos borradores
con versión idéntica no se sobrescriben: uno confirma y otro recibe409. Si cambió
la tarea, consultar instrucciones y guardar otra vez antes de enviar. Cada guardado
renueva snapshot; no hay recuperación de versiones anteriores de borrador.

Final guarda texto, versión/título/instrucciones/fecha de tarea y hora de recepción.
Cualquier UPDATE posterior falla en PostgreSQL. Runtime no borra ni mueve contexto.
submission_events se inserta en la misma transacción, con actor/IDs/acción/versiones
/política, sin duplicar texto. Si falla evento, revierte toda la operación. Repetir
un envío con versión final o inmediatamente anterior y la misma versión de tarea
del recibo devuelve el recibo original sin más eventos, incluso tras editar la tarea,
siempre que la publicación y acceso sigan autorizando la ruta propia.

Ante una respuesta de escritura incierta, la UI bloquea escrituras hasta Consultar
respuesta guardada: no reenvía automáticamente y puede recuperar un envío confirmado
por servidor aunque la respuesta HTTP se haya perdido. La consulta sustituye el
texto local por el guardado; conservar aparte cualquier cambio local que se quiera
recuperar. El cierre avisa de cambios; cambiar página o recargar no tiene autosave.

Retirar matrícula/cuenta o despublicar tarea/unidad retira acceso propio sin borrar
la evidencia. Revisión por tarea permite finales de tarea archivada si se conoce
su UUID; el docente sin gestión de tareas no tiene aún un archivo histórico en UI.
No retención automática, exportación/eliminación personal, descargas de respuestas,
notas, rúbricas, intentos adicionales, notificaciones o archivos. El rol técnico de
base y sus copias siguen en frontera de confianza, sin promesa de cifrado extremo
a extremo. Configurar permisos y conservación antes de apertura real.

## Evolución

Intentos/reapertura: filas nuevas con número de intento y migración de unicidad,
conservando recibos y snapshots previos. Evaluaciones: entidad independiente,
capacidad específica y auditoría, sin reutilizar submission:review como poder de
cambiar notas. Segmentación por grupo: relaciones y permisos propios, nunca un
filtro visual sobre un curso compartido. Studio podrá componer bloques sobre esta
API, sin alterar autoría, publicación o capacidades. ADR0035 y entrega32 registran
pruebas y límites; no implican que esos siguientes módulos estén implementados.

## Devolución escrita · incremento33

En Entregas recibidas, Escribir devolución abre el campo para quien tenga
submission:feedback además de submission:review en ese curso. No se hereda de
Consultar, gestionar tareas, categoría o pertenencia de área. API y CHECK de grants
rechazan publicación sin revisión. Administración tiene ambas capacidades
explícitas; una matrícula o preview no permite publicar. Migración no cambia
concesiones existentes. Si el administrador retira revisión en el formulario,
se desmarca publicación también; nunca se concede revisión de forma oculta.

Publicar devolución envía solo body. Texto literal de1–4.000 unidades UTF-16, no
vacío ni controles no imprimibles (salvo salto/tabulador); campos autor/hora/nota/
estado/query no se aceptan. Autor e institución salen de la sesión revalidada y
el objeto debe ser una respuesta final del mismo curso/tarea. Puede revisarse una
entrega histórica de tarea archivada, sin cambiar publicación o respuesta. El
trigger de inserción impide enlazar borradores/contexto distinto y la FK compuesta
mantiene pertenencia. Runtime carece de UPDATE/DELETE en submission_feedback.

Una devolución final por entrega en esta etapa. Se publica inmediatamente, sin
borrador persistente, edición, retirada, nota o correo. El texto pendiente solo
vive en memoria del diálogo; cancelar lo descarta. Cerrar/Escape con texto permite
seguir o cerrar sin conservarlo. Guardar antes de navegar no aplica: esta versión
solo publica; no hay autosave o protección de recarga/navegación externa.

POST devuelve {feedback:{id,body,authorName,createdAt}}, igual que la propiedad
feedback incluida en las proyecciones propias y de recepción (null sin devolución).
Nombre actual del autor, sin correo o ID de su cuenta; actor estable en SQL/evento.
Hora DB en UTC localizada con idioma y zona del navegador. Reintentar con idéntico
autor y texto retorna misma fila/fecha sin evento adicional; otro contenido/autor
recibe409 FEEDBACK_EXISTS. Esto protege también dos editores que publican a la vez.
Error incierto bloquea nuevos envíos hasta consultar lo publicado. Esa consulta
recarga el estado y descarta texto local: copiar aparte lo que se quiera conservar.

Evento feedback.published inserta contexto/actor/feedbackId/submissionVersion, sin
copiar texto. Respuesta final no cambia body/version/submittedAt/snapshot. Si falla
el evento, rollback de la devolución. El estudiante ve solo feedback de su recibo,
con acceso vigente y publicación combinada de tarea/unidad; personal con review
lee las del curso concedido. Revocación se revalida tras bloqueo y no borra evidencia.
Sin retención o borrado automático. Administradores técnicos y backups permanecen
en frontera de confianza; no prometer inmutabilidad frente al propietario SQL.

Futuras correcciones deben agregar revisiones publicadas identificadas o una
retirada auditada, sin editar silenciosamente comentario/autor/hora originales.
Calificaciones tendrán entidad, permisos, escala y auditoría independientes: esta
capacidad no concede poder para cambiarlas. Mantener institución, curso y objeto
explícitos al ampliar roles, grupos o multitenancy. Ver ADR0036 y entrega33.

## Cerrar y reabrir recepción · incremento34

Gestión de tarea → Editar tarea → Recepción de respuestas → Permitir guardar y
enviar respuestas. Desmarcar y guardar cierra; marcar y guardar reabre. Es gestión
de la tarea, con assignment:manage por curso, no una capacidad obtenida por matrícula,
consulta, review, feedback, cargo o apariencia. Curso compartido implica cierre de
esa tarea para todos sus grupos, no una excepción por persona/grupo.

Campo acceptingResponses booleano opcional en POST/PATCH de tarea. Crear omitido usa
true; editar omitido conserva estado actual, incluso cerrado, para no reabrir desde
un cliente anterior. null/texto/número se rechazan. La proyección pública autorizada
de la tarea lo incluye siempre. Mantener version de tarea y guardar evento antes/
después en la misma transacción; el evento incluye campo cambiado y versiones.
Si falla historial, ni cierre ni versión confirman. No nueva ruta o permiso.

GET propio usa policy open/closed vigente, sin permitir elegir estudiante. Cerrar
no despublica tarea/unidad ni concede lectura: mantiene verificaciones de sesión,
cuenta, matrícula y publicación anteriores. El estudiante consulta su borrador como
texto o su recibo/devolución; el docente revisor no recibe borradores ajenos. Sin
borrador, la vista lo explica. Texto local no guardado antes del cierre no aparece
en servidor y no se promete recuperarlo.

Guardar/enviar un borrador cerrado devuelve409 SUBMISSIONS_CLOSED antes de aceptar
una escritura. La API vuelve a comprobar cierre tras adquirir bloqueo común;
una página vieja no puede continuar guardando. Si la escritura confirmó antes que
el cierre, queda conservada. El cierre ya confirmado impide la posterior. Un envío
recibido antes puede reintentarse de forma compatible y devolver su recibo original,
sin nueva escritura/evento: cerrar no vuelve incierta una recepción ya confirmada.

El texto pendiente en una página vieja no se borra al recibir el409. Se bloquea
escritura y se indica copiar lo pendiente y consultar lo guardado. Esa consulta
sustituye estado local. Reabrir permite editar de nuevo, pero cambió version de
tarea: revisar y guardar borrador con la versión actual antes de enviar. No es otro
intento para respuestas ya finales; esas siguen sin edición/reenvío. Recepción,
consulta de finales y permiso de publicar devolución son independientes.

policy open guardada en assignment_submissions sigue describiendo la ausencia de
cierre horario y recepción permitida al guardado/envío; no se modifica evidencia
histórica cuando cierra la tarea. No se añade fecha de cierre automática, cómputo de
retrasos, zona horaria institucional, excepción personal, borrador docente o nota.
Agenda inicial conserva fechas de calendario aunque una tarea esté cerrada: no es
un listado de pendientes o estado de entrega. Horarios/cutoff futuros necesitan
contrato explícito con zona/hora/políticas y migración de estos datos preservados.
Studio podrá presentar el control pero nunca conceder autoridad para cambiarlo.

## Incremento35 · Plazos y clasificación conservada

Este incremento sustituye las limitaciones horarias descritas en34. Sin schedule,
la fecha de calendario sigue orientativa. Con schedule, intervalos [inicio,due) en
plazo, [due,cutoff) con atraso, cierre desde cutoff. El cierre manual prevalece.
PostgreSQL fija la admisión y fecha con un mismo clock_timestamp() en la mutación,
incluso si el plazo venció durante una espera.409 SUBMISSION_DEADLINE_PASSED no
crea respuesta ni evento. Permisos, matrícula y publicación combinada se mantienen.

Snapshot añade timeZone/dueAt/cutoffAt. timingStatus es on_time/late para finales
con horario y null para borradores o evidencia sin horario. Cambiar un plazo no
reclasifica recibos anteriores. Reintento final compatible conserva idempotencia
tras cierre. policy open histórico describe la admisión, no una excepción a los
plazos actuales. No editar evidencia final, inventar puntualidad de legacy ni
crear segundos intentos. Registro de eventos no copia el cuerpo.

Interfaz estima cambios desde serverNow con tiempo monotónico y revalida en cada
escritura. Cerrar automáticamente preserva texto local pendiente para copiar y
bloquea guardar/enviar; no es autoguardado. Refrescar recepción puede sustituir
estado local y está bloqueado mientras hay cambios pendientes. Cambios de otra
sesión requieren reconsulta. Recibo diferencia plazos actuales de los guardados.
Agenda omite cierres pero sigue sin representar cumplimiento individual. Guía35.

## Incremento36 · Notas de entregas

Una entrega final puede recibir nota de 0 a 100, con hasta dos decimales. El estudiante
la ve en su recibo privado. El permiso `submission:grade` requiere revisión en ese mismo
curso. Corregir exige versión y motivo y anexa un registro con la fecha y el autor.
El recibo y su evidencia de envío conservan su versión original. Libro de notas e
interfaz de historial están pendientes. Ver ADR0039 y entrega36.
