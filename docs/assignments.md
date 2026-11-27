# Tareas del curso

Incremento34: acceptingResponses controla recepción manual. Solo assignment:manage
del curso permite cerrar/reabrir al editar; cerrar conserva borradores/finales y no
despublica. Fechas siguen informativas. Crear omitido abre, editar omitido conserva;
booleano, versión y evento atómicos. Consulta propia devuelve policy open/closed.
Guía [respuestas](submissions.md) y entrega34. Revisión manual diferida por petición
del responsable, con comprobaciones automáticas ejecutadas.

Incremento33: Entregas recibidas admite una devolución escrita por respuesta final
con submission:feedback además de submission:review; assignment:manage no concede
ninguna por sí sola. Recibo e instrucciones originales se conservan. Sin notas,
edición de devolución o cambios de calendario. Guía [respuestas](submissions.md).

Estado32: la gestión/publicación de tareas se conserva. Una cuenta estudiantil
matriculada usa Tu respuesta para guardar/enviar texto; Entregas recibidas exige
submission:review, separado de assignment:manage. Fechas informativas, sin cierre
automático por hora. Contrato, pruebas y límites en [respuestas](submissions.md).
Las referencias a etapas anteriores documentan la evolución del módulo.

Incremento17. En Cursos → abrir curso → Tareas → Nueva tarea, escribe título e
instrucciones de texto simple. Fecha límite opcional, sin hora. Borrador por
defecto; Guardar y publicar permite lectura. Editar admite Archivada o volver a
Borrador/Publicada. Archivar conserva UUID, instrucciones y fecha, no borra.

## Permisos y visibilidad

Administración tiene assignment:manage explícita; una cuenta docente la necesita
concedida expresamente en Acceso docente al curso → Qué puede hacer. Consultar es
obligatorio, presentación y anuncios son independientes. Migración15 no amplía
concesiones previas. Solo gestores ven borradores/archivadas; lectura y preview
solo publicadas y, si tienen unidad, con unidad publicada. Preview usa la cuenta actual y no crea estudiante/matrícula.
Curso compartido implica tareas comunes; sus gestores pueden editar tareas de
otros gestores. Áreas/cargos/CSS no conceden esa autoridad.

## Fecha y alcance de esta etapa

dueDate es un día de calendario YYYY-MM-DD o null, validado como fecha real; es/en
localizan sin desplazarlo por la zona del navegador. No es una hora de entrega ni
un cierre automático. Desde incremento32 hay respuestas escritas con borrador
privado y envío definitivo, con política open explícita. No hay adjuntos, rúbricas,
calificaciones, correo, programación, autosave o consola de auditoría. No datos personales en
instrucciones de prueba. No se promete una evaluación segura sin esos módulos.

Antes de imponer cierres o puntualidad, definir zona institucional y dueAt/cutoff con hora,
comportamiento de retrasos, cambios de fecha/publicación y separación por grupo.
Conservar UUID y calendario actual con migración explícita; no inventar una hora
para registros previos. Versionar instrucciones relevantes para entregas y
determinar qué edición/republicación conserva autoridad estudiantil. Calendario
actual no puede decidir puntualidad. Notas necesitarán permiso propio y auditoría.

## Contrato y conservación

GET /courses/:courseId/assignments, página20/after UUID, orden creado/id descendente;
publishedOnly=true restringe también a gestores. POST con title2–160,
instructions1–8000, dueDate nullable y state draft/published. PATCH /:id requiere
version y admite archived. Campos extra/contexto/grades rechazados. Texto Unicode
literal, nunca HTML/Markdown ejecutable. 409 exige reconsulta antes de editar;
error de guardado no confirmado también bloquea reenvío hasta consultar.
Eventos atómicos con actor, versión, estado, fecha y nombres de campos cambiados;
con IDs de unidad desde incremento20, sin copiar instrucciones, sin recuperación de versiones o retención automática.
Runtime no borra/mueve contexto ni lee/edita historial. FK institucionales y
autorización viva por curso dentro de la transacción. Una institución por instalación.

## Cómo probarlo

1. Entrar como administrador, abrir un curso y Nueva tarea. Guardar un borrador.
2. Recargar: debe conservar título, instrucciones y fecha. Ver como estudiante:
   el borrador no aparece. Editar → Publicada → Guardar y publicar; debe aparecer.
3. Editar → Archivada: desaparece en lectura y se conserva en gestión. Restaurar
   a Publicada conserva la misma tarea, sin duplicación.
4. Con cuenta docente activada, conceder solo Consultar: ve publicadas sin editar.
   Elegir gestión de tareas en ese curso permite gestionarlas. Tener solo anuncios
   o presentación no lo permite. Revisar respuestas exige su permiso propio; no
   esperar asignaciones docentes privadas por grupo.
5. Probar Español/English, móvil y Escape. Dos pestañas editando una versión:
   primera guarda; segunda debe exigir reconsulta. Una fecha inválida se rechaza.

Automatización: pnpm.cmd test:assignments, pnpm.cmd test:assignment-dates.
Pruebas usan bases temporales; revisar resultados de [entrega17](deliveries/17-course-assignments.md).

Incremento18: el estudiante matriculado lee solo tareas publicadas en su aula.
assignment:manage sigue siendo independiente y no se concede por matrícula.
No roster docente. Desde32, consultar entregas exige submission:review por curso. Guía students.md.

Incremento19: Tareas se monta al abrir su sección del aula, con nombre/orden
configurables. No cambia assignment:manage ni estado/visibilidad. Desde incremento20 las unidades
referencian tareas con publicación combinada. Guía assignment-units.md.

Incremento20: tarea añade unit null o {id,title,state}; POST/PATCH admite unitId
UUID/null. Creación omitida sin unidad; edición omitida conserva el vínculo.
GET filtra por unitId UUID/none; cursor y página usan el mismo conjunto visible.
assignment:manage permite trasladar y elegir con títulos/estados de unidades
privadas, sin contenido o edición. No basta course:structure. La política se
aplica también en lista general y preview. Pruebas: 25 casos en test:assignments,
incluidos14 de vínculos. No implica entregas, notas o ámbitos privados por grupo.

## Incremento35 · Horario opcional

schedule null o {timeZone,dueAt,cutoffAt}; UTC ISO canónico con segundos y zona
nombrada. No se deducen horas de dueDate: antiguos horarios quedan nulos. Crear
omitido no configura; PATCH omitido conserva, null explícito retira. dueDate debe
coincidir con el día del instante límite en esa zona. assignment:manage conserva
alcance por curso y edición versionada con evento; no permisos nuevos.

Recepción derivada open/late/closed_time/closed_manual y serverNow acompañan la
tarea. Desde cutoff no hay nuevos guardados/envíos; consulta propia y revisión
siguen disponibles con su autorización vigente. Cierre manual prevalece. Hora
repetida exige elegir ocurrencia; inexistente se rechaza. La agenda enseña el
próximo límite/cierre, conservando calendario para tareas sin horario. Guía35,
ADR0038 y submissions.md; sin extensiones por estudiante o grupo todavía.
