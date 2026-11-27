# ADR0023: tareas dentro de unidades y publicación combinada

2026-10-11. Implementado para revisión en incremento20. Responsable aprueba
conectar tareas con unidades y contrastar el modelo con Moodle.

unit_id nullable en course_assignments, FK compuesta de institución/curso/unidad.
Sin copia ni cambio de UUID de tarea. Migración18 deja registros anteriores sin
unidad y conserva permisos. INSERT/UPDATE del vínculo limitado al mismo contexto.
PATCH sin unitId conserva relación, null la retira; POST omitido crea sin unidad.

assignment:manage permite elegir/cambiar ubicación, independiente de course:structure.
El selector requiere esa capacidad en el curso y solo devuelve ID/título/estado,
incluidos unidades privadas para quien organiza tareas. No devuelve contenido ni
concede edición de unidades. Ese acceso a metadatos es deliberado; se documenta
porque nombres/estados privados no son visibles para lectores ni estudiantes.

Lectura y preview: tarea published AND (sin unidad OR unidad published). Toda ruta
de tareas aplica esta regla antes de paginación y del cursor, también la lista
general. Gestor ve estados privados, salvo publishedOnly=true. unitId como filtro
admite UUID o none; extraño/invisible produce lista vacía sin datos del contenedor.
Cursor debe pertenecer al mismo conjunto elegible; no sirve para sondear privados.

Guardar vínculo y evento es atómico, versionado, con revalidación tras bloqueo
institucional común. Evento incluye IDs antes/después y campos, nunca nombres,
contenido o secretos. Cambiar estado de una unidad no edita sus tareas; estas
conservan estado y reaparecen al publicar ambas. Archivar no borra. No jerarquía
de unidades, orden manual de actividades o restricciones por progreso/grupo aún.

UI reutiliza CourseAssignments dentro de una unidad abierta y en Tareas; nuevas
tareas heredan la ubicación abierta. Selector paginado colapsable usa radios y
controles comunes. IDs locales evitan colisiones, jerarquía de títulos accesible,
es/en y tokens institucionales. Una unidad abierta por vez; no peticiones para
todas las actividades de cada tarjeta. Cambiar unidad no duplica la actividad.

Ocultar pestaña en composición no cambia esta política de publicación: no es ACL.
Curso compartido sigue teniendo contenido común; no entregas, notas, archivos,
roster o CSS. Mantener institución explícita sin multitenancy completo. API y web
se despliegan coordinadas; no nuevas dependencias. Referencias/prioridades en
moodle-reference.md, pruebas y limitaciones en entrega20.
