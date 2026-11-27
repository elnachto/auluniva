# ADR0035 · Respuestas propias y recibos de entrega

21 de octubre de2026. Incremento32, implementado para revisión del responsable.

## Decisión

El responsable autoriza continuar tras integrar la lectura del curso. Añadir el
primer flujo real de respuesta escrita, sin incorporar calificaciones o archivos.
Una respuesta por institución/curso/tarea/cuenta: borrador privado mutable y envío
final inmutable. Identidad del autor resuelta desde sesión y matrícula, nunca un
ID de estudiante aceptado en el payload. Conservar institución y FK compuestas,
sin implementar multitenancy ni jerarquía académica fija.

## Fechas, versiones y evidencia

Las fechas previas son días, sin hora o zona institucional. Mantenerlas orientativas
con política open guardada explícitamente; permitir enviar después del calendario
mientras tarea/unidad sigan publicadas y acceso activo. No deducir puntualidad ni
migrar a medianoche artificial. Un cierre real requerirá dueAt/cutoffAt con zona,
reglas de retraso, reapertura y cambios de publicación, migración revisada y UI.

Guardar exige versión de respuesta (0 sin fila) y de tarea. Captura título,
instrucciones y fecha de calendario de esa versión. Enviar requiere borrador no
vacío guardado con instrucciones actuales; una edición concurrente exige consultar
y guardar de nuevo. Reloj de PostgreSQL para recibo UTC, presentación con locale y
zona del navegador. El trigger impide cualquier UPDATE tras el envío. Evento y
respuesta atómicos; evento no duplica texto. Reintentar envío compatible devuelve
la misma fila/fecha sin evento adicional. No sobrescribir evidencia al editar tarea.

## Autorización y experiencia

submission:write solo para cuentas estudiantiles, con matrícula activa y publicación
combinada. Administración/preview no envía en nombre de nadie. submission:review
explícita por curso para docentes y explícita en administración; gestionar tareas
no la concede. Migración amplía allowlist sin añadir grants a docentes existentes.
Solo respuestas finales paginadas de20, nombre sin correo e instrucciones aceptadas.
Asignación de revisión cubre curso completo; no segmentación por grupo todavía.

Diálogo nativo, foco restaurado, borrador sin autosave, aviso al cerrar con cambios,
consulta tras conflicto o resultado incierto y recibo sin controles de edición.
Catálogos es/en, contenido institucional literal, tokens y movimiento compartido.
No nuevas dependencias o componente de permisos basado en CSS/Studio.

## Consecuencias y evolución

Retirar matrícula/publicación retira consulta propia pero conserva evidencia;
revisor autorizado puede consultar por tarea, incluso archivada. No hay listado
histórico completo para docentes que solo ven tareas publicadas en su interfaz.
No eliminación ni retención automática. Un intento futuro necesita nueva fila y
número de intento, retirando la unicidad actual con migración, sin sustituir UUID
de recibos previos. Notas/evaluaciones serán entidades y capacidades independientes,
con autor, revisión y auditoría; no columnas de autoridad aceptadas en esta API.
Adjuntos necesitarán almacenamiento privado, límites y autorización específicos.
Registros con contexto institucional preparan selección autorizada futura de
institución; no basta aceptar institutionId de cliente para habilitar multitenancy.
Pruebas, instrucciones e inventario se entregan en32. No iniciar el siguiente
incremento hasta revisar este con el responsable.
