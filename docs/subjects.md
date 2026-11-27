# Catálogo de asignaturas

Una asignatura define qué se enseña. Un plan organiza asignaturas y un curso es
el espacio donde se enseña una oferta concreta. En el incremento 13 solo existe
el catálogo y los cursos anteriores, todavía independientes; no planes u horarios.

La administración entra en /administracion/asignaturas. Puede crear, consultar,
editar e inactivar con nombre de 2–160 caracteres, código de 2–40 letras ASCII,
números, guiones o guiones bajos y descripción opcional de hasta 4000 caracteres.
Código guardado en minúsculas, único incluso entre inactivas. Cambiar código
conserva ID; no identifica una cuenta ni concede acceso. Contenidos Unicode y
marcado se muestran como texto. Evita datos personales en descripciones.

Listado de 20 por página ordenado por UUID (no por nombre o fecha); no búsqueda
ni filtros de estado todavía. Todos los registros activos/inactivos se conservan.
Formulario modal, Escape, foco inicial/retorno, es/en, fechas locales y movimiento
compartido. Un conflicto de versión requiere cerrar y reconsultar; sin confirmación
de guardado, consultar antes de repetir. No elimina ni abre cursos automáticamente.

subject:read/create/update corresponden solo al administrador actual. Responsable
con teacher:manage no recibe estos permisos. Peticiones /api/v1/subjects por proxy
Next hacia Nest; institución/actor obtenidos de sesión viva, no de campos enviados.
Creación/edición versionada y evento académico antes/después son atómicos.

Migración 11 conserva los dominios anteriores. Sin dependencias nuevas. En otra
copia: desarrollo detenido → pnpm.cmd db:migrate → pnpm.cmd dev. Pruebas aisladas:
pnpm.cmd test:subjects. No ejecutar datos ficticios sobre una instalación pública.

Evolución y límites en ADR 0016, docs/security.md y docs/testing.md. Los grupos del incremento 14 pueden referenciar asignaturas activas.
Asignaciones docentes siguen pendientes. Studio mantiene
su plan de personalización amplia, pendiente de implementación separada.
