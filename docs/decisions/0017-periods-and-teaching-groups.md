# ADR 0017: periodos y grupos sin jerarquía obligatoria

Fecha: 2026-10-11. Estado: implementado; pendiente revisión del responsable.

## Contexto

El catálogo define asignaturas y los cursos existentes conservan contenido.
Necesitamos representar la impartición real sin exigir pensum o estructura de
universidad a escuelas, academias o formación continua.

## Decisión

AcademicPeriods y TeachingGroups viven en AcademicsModule. Cada grupo requiere
una asignatura; periodo y curso son opcionales. Compartir curso entre grupos es
válido. No crear cursos, usuarios, horarios ni matrículas implícitamente. Mantener
IDs de cursos y funcionamiento existente. No asociar grupos a una unidad rígida.

Fechas DATE, ambas opcionales conjuntamente, rango válido; renderizar calendario
con locale y UTC. Código institucional único por tipo, UUID estable, estado y
versión. Inactividad conserva historia y no modifica acceso al curso.
Asignatura/periodo inmutables en esta etapa; curso solo puede vincularse una vez.
Corregir vínculos en el futuro requerirá un flujo explícito, auditado y compatible
con matrículas/historial; no reinterpretar silenciosamente registros anteriores.

Capacidades period:read/manage y offering:read/manage solo para administrador.
Delegar después requiere relación con alcance autorizado y pruebas específicas,
no basta un cargo libre ni un permiso de directorio docente. Sesión revalidada
tras bloqueo institucional común, referencias scoped, FKs compuestas y evento
atómico. Roles SQL limitados sin DELETE ni UPDATE del contexto de grupo.
Selectors consultan páginas acotadas y búsqueda literal parametrizada.

## Consecuencias y evolución

La interfaz separa grupos y periodos con controles/tokens compartidos, es/en y
modales accesibles. No introduce presets visuales o nuevas dependencias.
Planes versionados, créditos, horarios y asignaciones docentes son módulos
posteriores. Una asignación deberá usar identidad verificada y adscripción, no
inferir identidad desde el correo de contacto. Antes de cuentas/matrículas se
definirá si contenido de un curso compartido es visible para todos sus grupos y
qué información permanece separada (notas, entregas, listas, comunicaciones).
No conceder acceso a un curso por existir un grupo o por marcarlo activo.

Una institución por instalación sigue vigente. institution_id y FKs facilitan
migración futura, pero multitenancy exige resolver contexto autorizado y auditar
cada consulta, índice, caché y política; este paso no lo habilita.

Pruebas: nueve de academics, 59 de regresión, catálogos, navegación, tipos y build.
Resultados visuales/locales exactos se registran en journal y entrega 14.
