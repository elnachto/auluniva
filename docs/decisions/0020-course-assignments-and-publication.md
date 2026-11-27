# ADR0020: tareas, publicación y gestión por curso

2026-10-11. Implementado para revisión del incremento17.

Primera actividad real que evoluciona al LMS definitivo: UUID estable, contenido
institucional y persistencia, sin alumnado/entregas/notas todavía. Estados explícitos
draft/published/archived; nueva tarea empieza draft para evitar publicar por error.
Archivo reversible, no eliminación. Texto simple evita editor ejecutable y mantiene
accesibilidad/independencia del tema. Lectura filtrada publicada antes de paginar.

assignment:manage registrada por curso y separada de course:update/anuncios;
migración15 amplía capacidades admitidas sin modificar concesiones existentes.
Reutilizar withCourseAccess y no duplicar autenticación. Ámbito institucional,
relaciones/SQL limitados, versión y evento atómicos, revalidación tras bloqueo.
Gestores colaboran en el contenido común; no introducir autorización por autor.
La vista estudiante no equivale a cuenta matriculada.

Fecha opcional DATE representa calendario sin hora/cierre. No imponer zona horaria
por ubicación del proyecto. Antes de entregas definir zona institucional/cutoff,
atrasos, separación por grupo y versiones de instrucciones; migrar sin atribuir
una hora inventada a fechas previas. Interfaz lo explica y no calcula retrasos.

Patrones de anuncios centralizados como course-message, formularios/tokens/movimiento
compartidos y catálogos es/en. Sin dependencias nuevas o multitenancy completo.
Once pruebas de tareas y tres de calendario acompañan controles; resultados y
límites en entrega17. Roles por plantilla, delegación, alumnado y Studio pendientes.
