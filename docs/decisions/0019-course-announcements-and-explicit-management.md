# ADR0019: anuncios con gestión explícita por curso

Fecha2026-10-11. Estado: implementado para revisión del incremento16.

Continuar autorizado tras incremento15. Primera comunicación docente real:
texto simple publicable, editable y archivable. announcement:manage independiente
de course:update, registrado explícitamente para administrador y elegible en
concesiones docentes. Migración14 amplía el conjunto permitido sin modificar
concesiones previas. No ampliar responsabilidades de área ni inferir autoridad
de cargo/categoría. Una institución; contexto procede de sesión autorizada.

CoursesModule exporta CoursesService; withCourseAccess comparte bloqueo, relectura
de sesión y comprobación de relación al curso dentro de la operación de contenido.
AnnouncementsModule no duplica autenticación ni confía en permisos agregados
de navegación. Consultar curso incluye anuncios publicados; gestores ven archivados
solo en gestión. Vista estudiante solicita publishedOnly=true; no cambia autoridad
de la sesión ni equivale a matrícula real.

Publicar no genera borrador ni correo; active describe visibilidad publicado/archivado.
Curso compartido implica anuncios comunes. Todos sus gestores pueden editar
sus anuncios, sin restricciones por autor. Versión impide sobrescritura; fila
y evento atómicos, sin duplicar texto privado en historial. El rol SQL no borra,
mueve contexto ni lee/edita eventos; las FKs impiden historia cruzada.

Paginación20 por fecha de creación/id descendentes, filtro previo. Un cursor
fuera del curso/inexistente no revela datos. Texto Unicode literal representado
por React, nunca HTML/Markdown/URLs ejecutables. Sin dependencia de editor.
es/en, fechas Intl locales, controles/tokens/movimiento centralizados existentes.

Diez pruebas nuevas comprueban ámbito, capacidad independiente, validación,
archivado, paginación, SQL, transacciones, concurrencia, persistencia y revocación
durante espera real del bloqueo. Límites/resultados completos en diario/entrega16.
No editor de roles, tareas, notas, archivos, correo o cuentas de alumnado todavía.
