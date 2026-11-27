# ADR 0015: registro docente y gestión por sector

Fecha: 2026-10-11. Estado: implementado para revisión del incremento 12.

Continuar organización antes de Studio con un paso pequeño y persistente. Un
registro docente describe la presencia en un área, no una identidad de acceso:
nombre, contacto opcional, categoría libre, estado y versión. No crear usuarios,
credenciales o pertenencias al registrar docentes. No reutilizar una categoría
laboral como rol de seguridad ni tratar un correo escrito por otra persona como
identidad verificada.

teacher:read y teacher:manage son concesiones explícitas en responsabilidades.
Gestionar exige consultar; ambos se aplican al área asignada y a descendientes
solo si se incluyeron. No alterar capacidades existentes al migrar. Administración
recibe estos dos permisos expresamente. Un responsable no puede concedérselos,
invitar cuentas, mover docentes, gestionar responsables ni acceder a notas.

TeachersModule comprueba sesión después del bloqueo institucional común y exige
alcance por objeto. Lecturas usan bloqueo compartido y escrituras exclusivo; la
misma disciplina de revocación y movimiento de ADR 0014 permanece vigente. Listado
por área exacta, cursor de 20 registros, sin sumar descendientes automáticamente.
IDs docentes ajenos e inexistentes producen el mismo 404. La institución y actor
proceden de sesión. Edición no admite unitId, institución, rol o permisos.

La migración 10 crea teachers/teacher_events con FK compuestas, versiones y
privilegios SQL limitados. API no borra registros ni cambia ubicación/institución;
solo inserta historial. Registro y evento son atómicos. Historial de edición guarda
campos modificados, estado y versión anterior/nueva, no copias de nombre/correo.
No permite reconstruir los valores personales anteriores. El propietario SQL y
backend siguen siendo confiables; no se implementa RLS ni auditoría independiente.

Inactivar conserva datos, no elimina ni revoca una cuenta: este registro carece
de acceso propio. Nombre/contacto pueden repetirse, incluso entre áreas; no existe
un identificador de persona global obtenido del correo. Al añadir acceso docente,
vincular una identidad verificada mediante relación explícita y con FK institucional
compuesta, mantener UUID del registro y permitir varias adscripciones. No cambiar
contraseñas globales para aceptar una adscripción (ADR 0014). Antes de habilitarlo:
definir permisos de enseñanza, asignación a curso, revocación y matriz negativa.

Categoría es texto opcional de la institución, sin catálogo nacional o jerarquía
fija. Plantillas/catálogos administrables, múltiples adscripciones en una misma
vista, deduplicación, búsqueda, traslado, eliminación/retención, cuenta docente y
delegación quedan pendientes. Una institución por instalación; preparar relaciones
no equivale a implementar multitenancy.

La UI reutiliza paneles, controles, tokens y movimiento de Apertura viva. Catálogos
es/en, modal nativo, Escape, foco y fechas localizadas. Texto institucional escrito
no se traduce. Studio/CSS siguen en la hoja de ruta; este incremento no los amplía.
