# ADR0031: integrantes por grupo separados de la matrícula

2026-10-17. Implementado para revisión del incremento29.

El grupo organiza estudiantes de una asignatura y puede compartir curso con otros
grupos o no tenerlo todavía. Necesita una lista propia sin reinterpretar matrículas
existentes. Agregar no crea cuentas ni matrículas; retirar no revoca acceso al curso.

TeachingGroupMembers pertenece a AcademicsModule. Relaciona institución, grupo y
cuenta estudiantil mediante FKs compuestas; la combinación es única. Estado y versión
permiten retirar/restaurar sin borrar historia. Para incorporar/restaurar, grupo y
cuenta deben estar activos; una cuenta pendiente de activación sí puede organizarse.

Capacidades explícitas group:members:read/manage solo administrativas en esta etapa.
Ni un cargo libre ni permisos docentes conceden la lista. Guard y servicio verifican
sesión, con bloqueo institucional compartido/exclusivo y revalidación posterior.
Consultas parametrizadas scoped; objeto ajeno y ausente responden igual. PATCH no
puede mover institución, cuenta o grupo. Versiones evitan sobrescrituras; evento y
cambio son atómicos. SQL limitado sin DELETE ni edición del contexto o historial.
Eventos conservan identificadores y estados, sin duplicar nombres o correos.

Páginas de20 por UUID dentro del grupo. La proyección de acceso es independiente de
la pertenencia: sin curso, cuenta suspendida, activación pendiente, sin matrícula,
matrícula suspendida o disponible. Describe la matrícula actual; no concede acceso
ni reemplaza CoursesService. Vincular curso después no matricula automáticamente.

La vista Integrantes vive dentro de Grupos. Contexto breve, modales nativos, retorno
del foco, selector estudiantil compartido, tokens, movimiento y catálogos es/en.
Es una lista administrativa; no es todavía un directorio para docentes/estudiantes,
ni separa anuncios, tareas, entregas o notas dentro de cursos compartidos.

Futuro: matriculación masiva explícita con revisión de curso y efecto; nunca revocar
matrículas directas o de otros grupos de forma implícita. Antes de notas/entregas,
definir visibilidad y autoridad por grupo. Delegación necesita alcance autorizado y
pruebas propias. institution_id prepara relaciones sin habilitar multitenancy.
Resultados concretos y limitaciones en entrega29 y development-journal.
