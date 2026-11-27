# ADR0038 · Plazos explícitos y recibos temporales

27 de octubre de 2026. Incremento35. Revisión manual con el responsable diferida
por petición expresa; comprobaciones automáticas e inspección interna realizadas.

## Decisión y compatibilidad

La fecha de calendario existente no se convierte en medianoche ni recibe una zona
inventada. La migración añade columnas nulas: las tareas anteriores mantienen su
recepción manual. schedule opcional es null o un objeto exacto con timeZone, dueAt
y cutoffAt. Crear omitiéndolo no configura horario; editar omitiéndolo conserva el
existente. null explícito lo retira. Mantener acceptingResponses: false siempre
cierra, incluso con un plazo futuro; reabrir no ignora un cutoff ya vencido.

Instantes UTC canónicos con precisión de segundos, años0001–9999 y zona IANA
nombrada o UTC. No offsets numéricos. El día dueDate debe coincidir con dueAt en
esa zona. Validación de entrada y restricciones SQL de integridad; valores UTC
no dependen del idioma o del reloj del navegador. Sin ventana tardía, cutoff=due.
Con ella, la interfaz exige cutoff>due. En API se admite igualdad como sin margen.

Elegimos @js-temporal/polyfill0.5.1, con JSBI4.3.2, para convertir fecha local a
instante sin mantener un algoritmo casero de husos. Es una dependencia compartida
por web y API en @auluniva/scheduling, con tipos y pruebas. Horas inexistentes se
rechazan; si se repiten, se presentan ambas ocurrencias con su offset y se exige
una elección explícita. Ningún earlier/later implícito. Intl formatea en es/en con
la zona de la tarea; nombres y contenido institucional no se traducen. UTC es la
alternativa explícita. Catálogo y reglas de zona proceden de las versiones de
Intl/ICU del servidor/navegador y tzdata de PostgreSQL: mantenerlas actualizadas.

## Autoridad, límites y concurrencia

Abierta si ahora<due; con atraso si due<=ahora<cutoff; cerrada desde ahora>=cutoff.
Lecturas usan statement_timestamp(). Guardar/enviar adquieren el bloqueo de acceso
institucional compartido, comprueban curso, matrícula, publicación combinada de
unidad y tarea, versiones y recepción. La mutación usa un CTE MATERIALIZED con
clock_timestamp(): el mismo instante determina admisión, fecha y clasificación.
Se revalida cutoff en SQL después de esperas; no basta una consulta previa ni el
reloj del dispositivo. Sin fila afectada,409 SUBMISSION_DEADLINE_PASSED y sin evento.
No se amplían los tiempos máximos de consulta por introducir plazos.

Cada guardado conserva plazos y zona en el snapshot del borrador. El envío exige
versión actual y ese snapshot; conserva on_time/late junto con la evidencia final.
Legacy sin horario conserva timingStatus null. Editar plazos después no reclasifica
recibos ni cambia instrucciones aceptadas. El trigger existente impide editar
finales. Reintento compatible de envío ya confirmado sigue devolviendo el recibo
previo aun cerrado, sin nueva entrega o evento. El evento añade estado temporal,
no copia respuesta ni instrucciones. Cualquier fallo del evento revierte la fila.

## Experiencia, agenda y permisos

Mismos permisos: assignment:manage configura plazos del curso; submission:review
consulta finales; submission:feedback publica devolución. No concesiones nuevas.
Curso compartido implica política común para todos sus grupos. Studio podrá
presentar los bloques, pero nunca conceder autoridad sobre estas operaciones.

Editor progresivo con controles compartidos, zona buscable y resumen legible.
Lectura muestra plazos y estados. El estado visible avanza desde una muestra del
servidor con tiempo monotónico del navegador; se actualiza al recuperar foco.
Es una estimación de presentación: cada escritura vuelve a consultar PostgreSQL.
Cambios manuales realizados en otra sesión requieren reconsulta. Llegar al cierre
con texto pendiente no lo borra: queda de solo lectura para copiar; no se promete
autoguardado. Recibo distingue plazos actuales y los conservados al enviar.
Agenda selecciona el próximo instante (due o cutoff) y muestra zona; excluye tareas
con recepción cerrada. Legacy conserva su fecha de calendario. No es una lista de
pendientes personales y puede incluir tareas ya respondidas. Sigue filtrando
acceso/publicación antes del límite de cinco y sin depender del filtro de cursos.

Sin cron, excepciones individuales, zona institucional predeterminada persistida,
notas, archivos, nuevos intentos, importación de Moodle o multitenancy completo.
Mantener contexto institución/curso/tarea/cuenta al evolucionar el dominio.

## Referencias técnicas

- Temporal: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime#ambiguity_and_gaps_from_local_time_to_utc_time
- Intl: https://tc39.es/ecma402/#sec-intl.datetimeformat.prototype.formattoparts
- Código, pruebas, avisos y limitaciones: entrega35.
