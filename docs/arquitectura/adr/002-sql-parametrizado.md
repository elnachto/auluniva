# ADR 002 — SQL parametrizado con pg y node-pg-migrate en lugar de un ORM

Estado: decisión implementada, documentada para la entrega académica.

## Contexto

El dominio exige transacciones con eventos atómicos, bloqueo asesor por institución, controles de versión y claves foráneas compuestas que impidan relaciones entre instituciones. La instalación sigue teniendo una sola institución activa: las claves compuestas preparan una evolución, no acreditan multitenancy completo.

## Decisión

Usar `pg` con valores parametrizados (`$1`, `$2`, etc.) y `node-pg-migrate` para versionar el esquema. DatabaseService comparte una conexión en BEGIN/COMMIT/ROLLBACK y los servicios expresan el SQL de sus recorridos. Las migraciones pueden definir restricciones, privilegios y triggers explícitos. El propietario de migración y el rol de ejecución de API están separados.

## Alternativas y compensaciones

Un ORM simplificaría mapeos y operaciones repetitivas, pero aquí se eligió mantener control visible de transacciones, consultas y bloqueos. El SQL explícito facilita revisar filtros e índices; no garantiza ser más rápido que un ORM. Se debe medir la latencia mediante RNF-07 y [rendimiento.md](../../entrega/rendimiento.md).

Separar el texto SQL de los valores evita interpretar esos valores como sintaxis SQL. Esto no permite concatenar identificadores arbitrarios ni demuestra ausencia global de inyección: filtros dinámicos y nombres de columnas requieren una lista permitida. El costo es mantener SQL, proyecciones y migraciones manualmente, con mayor dependencia de PostgreSQL.

Los bloqueos asesores son cooperativos y transaccionales. `withCourseAccess` revalida sesión y alcance después del bloqueo; las claves compuestas son defensa de integridad adicional, no sustituyen permisos por objeto.

## Evidencia

- `apps/api/src/infrastructure/database/database.service.ts`: Pool, query parametrizada y transacción.
- `apps/api/src/modules/courses/courses.service.ts`: authorized, withCourseAccess y bloqueo asesor.
- `apps/api/src/modules/assignments/submissions.service.ts`: operaciones de entregas y versiones.
- `apps/api/scripts/migrate.mjs`: runner node-pg-migrate y singleTransaction.
- `apps/api/migrations/1792473600000-written-submissions.js`: FKs compuestas y restricciones de entregas.
- `apps/api/migrations/1795132800000-submission-grades.js`: revisiones enlazadas y contexto de notas.

## Verificación

Revisar valores separados de la consulta y ejecutar las suites de integración contra una base temporal antes de afirmar comportamiento concurrente. Esta ronda solo documenta el diseño leído en el código.
