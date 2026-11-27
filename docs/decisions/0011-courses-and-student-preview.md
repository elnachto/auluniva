# ADR 0011: primeros cursos y vista previa del estudiante

Fecha: 2026-10-10. Estado: implementado para revisión del responsable.

## Decisión

El responsable confirma que la apariencia se conserva y autoriza el curso real,
su vista estudiante y mejorar Inicio. Ante la consulta de cuentas/matrículas,
responde «de momento no si no es necesario». Implementar una vista previa con
la sesión administradora, identificada como tal, y aplazar cuentas nuevas.

Curso es un espacio de enseñanza independiente de la unidad organizativa o de
una asignatura/oferta curricular. Persistir institución, nombre, código único,
descripción literal y fecha; sin relaciones obligatorias, docentes inventados,
publicación ficticia o actividades vacías en la base. No imponer jerarquía global.

Tres permisos explícitos de administrador, API denegada por defecto, consultas
por institución e ID. Crear revalida sesión y confirma curso/evento juntos. Rol SQL
solo SELECT/INSERT de curso e INSERT de evento, con referencias institucionales.
Una vista previa no cambia rol ni concede permisos. Compartir CourseContent
de lectura prepara la futura interfaz estudiantil sin anticipar su autorización.

## Consecuencias

Crear/listar/abrir hoy; edición/borrado, actividades, matrículas y roles restantes
pendientes. La futura vinculación con asignaturas, ofertas, campus, períodos y
grupos se añadirá por relaciones explícitas y opcionales; no cambiar identidad
del curso por su lugar en un organigrama. Cada nueva operación requiere política.

Para varias instituciones, sustituir resolución singleton por contexto autorizado
y probar aislamiento/caché; institution_id y claves compuestas preparan evolución,
sin implementarla hoy. Personalización consume tokens y no decide permisos. El
futuro Studio podrá sustituir composición con bloques versionados y CSS propio
controlado: docs/appearance.md registra intención sin habilitarla todavía.

## Verificación

Quince pruebas HTTP/PostgreSQL aisladas, regresiones, tipos y compilación. Revisión
de creación/lista/detalle/preview y es/en en navegador. Resultados, límites y
revisión humana pendiente en docs/development-journal.md. No se avanza a matrículas
o actividades sin revisión del responsable.
