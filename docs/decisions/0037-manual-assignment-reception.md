# ADR0037 · Recepción manual independiente de publicación y fecha

21 de octubre de2026. Incremento34. El responsable autoriza continuar y difiere su
revisión manual; se conservan comprobaciones automáticas e inspección interna.

## Decisión

Añadir cierre/reapertura manual como paso acotado previo a un cutoff con hora/zona.
Una tarea conserva publicación, contenido, borradores y recibos al cerrar recepción.
acceptingResponses booleano no nulo por tarea. Registros anteriores permanecen
abiertos; creación omitida abre, edición omitida conserva. Evitar que clientes
anteriores reabran por defecto. assignment:manage por curso autoriza el cambio;
no capacidades nuevas o expansión silenciosa de grants. Todos los grupos que
comparten curso reciben esta misma condición, sin excepciones inventadas.

## Escritura, concurrencia y evidencia

Actualizar tarea requiere versión y evento atómico. Cambiar recepción incrementa
versión; al reabrir, estudiante debe consultar/revisar/guardar la versión actual
antes de enviar. Guardar/enviar consulta recepción tras bloqueo institucional y
validación de acceso vivo. Un cierre confirmado impide la escritura posterior; una
escritura confirmada previamente permanece.409 SUBMISSIONS_CLOSED para borradores,
sin mutación/evento. No se aceptan campos de autoridad del cliente.

Un reintento compatible de respuesta final recibida conserva idempotencia incluso
cerrada: devuelve recibo previo, no crea entrega o evento. No cambiar respuesta,
fecha, versiones, instrucciones o devolución al cerrar. GET propio muestra policy
open/closed actual; policy open de evidencia anterior no se reescribe. Consulta de
finales y devolución siguen requiriendo sus capacidades, sin impedirlas por el cierre.
Estudiante consulta solo lo suyo y con publicación/matrícula vigentes.

## Experiencia y límites

Checkbox institucional compartido en edición y estado de texto en la lista.
Diálogo cerrado presenta aviso y borrador guardado de solo lectura, o recibo/firma
existentes. Página antigua recibe error y conserva texto local para copiar antes
de consultar. No autoguardado, pérdida silenciosa o nuevo selector de estilos.
Reapertura conserva borrador y explica nueva revisión/guardado. es/en y tokens,
movimiento y marca existentes. Sin datos de ejemplo en instalación habitual.

No horario automático, zona institucional, deducción de puntualidad, excepción por
persona/grupo, nuevo intento, notas o adjuntos. Fechas actuales informativas.
Futuro cutoff necesita contrato de hora/zona/política explícito, sin inventar una
hora para fechas antiguas. Futuras preferencias de recepción pueden definir valores
iniciales institucionales sin sustituir la decisión versionada de cada tarea.
Mantener institución/curso/objeto al evolucionar a múltiples instituciones; no
implementar multitenancy completo. Datos/limitaciones/pruebas en entrega34.
