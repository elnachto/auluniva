# Permisos configurables por ámbito

Incremento34: cerrar/reabrir recepción forma parte de assignment:manage en el curso.
Solo consultar, revisar entregas o publicar devoluciones no permite cambiarla. No
se agregan capacidades/concesiones. Cerrar no concede ni retira matrícula o lectura
publicada; bloquea guardar/enviar borradores propios. El contenido y los permisos
siguen verificándose por objeto y dentro de transacción. ADR0037.

Incremento33: submission:feedback permite publicar una devolución escrita por
entrega final del curso, con dependencia submission:review en la misma concesión.
Consultar entregas no concede publicación; gestionar tareas tampoco. Administración
incluye la nueva capacidad explícitamente. Cuenta estudiante recibe la devolución
propia mediante su ruta existente; no obtiene nuevos permisos. Autor/fecha son del
servidor y la respuesta original no se modifica. Migración conserva grants previos.
Cambio de contexto, rol, matrícula o CSS no puede ampliar autoridad. ADR0036.

Incremento32: submission:write autoriza la ruta propia, resuelta desde sesión,
cuenta activa/activada, matrícula activa y tarea/unidad publicadas. No se otorga a
administración ni permite elegir estudiante. submission:review es independiente
por curso; solo devuelve respuestas finales, nombre e instrucciones conservadas,
sin correos o borradores. Consultar curso o gestionar tareas no la implica. La
administración puede concederla expresamente; la migración no amplía grants previos.
Retirar cuenta/grant/matrícula se revalida antes de operar, también durante espera.
Vista previa y Studio no suplantan cuentas ni alteran estos límites. ADR0035.

Estado: incremento33, una institución por instalación. No hay editor de roles
completo ni multitenancy. Esta base combina capacidades registradas y relaciones
con objetos; cargo, categoría, nombre de rol y apariencia no acreditan autoridad.

## Modelo actual

| Contexto                     | Quién configura     | Acciones                                                                                                                                                       | Ámbito                                      |
| ---------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Administración institucional | Instalación inicial | Lista explícita de capacidades del servidor                                                                                                                    | Institución activa                          |
| Responsabilidad              | Administración      | Consultar/editar/crear organización; consultar/gestionar directorio docente                                                                                    | Área y descendientes incluidos expresamente |
| Acceso docente               | Administración      | Cuenta vinculada por invitación a un registro docente                                                                                                          | Adscripción de ese registro                 |
| Matrícula estudiantil        | Administración      | Leer contenido publicado y guardar/enviar respuestas propias                                                                                                   | Curso concreto y autor real                 |
| Cuenta estudiantil           | Administración      | Invitar, suspender y restaurar                                                                                                                                 | Institución activa                          |
| Asignación docente           | Administración      | Consultar curso/vista previa; opcional editar presentación, gestionar anuncios, tareas o estructura; consultar entregas y publicar devoluciones explícitamente | Curso concreto                              |

staff es una pertenencia institucional, no un permiso global. Una persona puede
reunir responsabilidades y varias adscripciones docentes; cada capacidad requiere
además comprobar el objeto. El agregado de permissions en la sesión sirve para
entrada/navegación y nunca autoriza todos los objetos de ese dominio. El servidor
filtra antes de paginar y vuelve a comprobar sesión y concesiones después del
bloqueo común. Denegación por defecto; no se aceptan permisos arbitrarios.

Docente con course:update solo puede editar nombre y descripción de cursos
concedidos. No puede modificar código oficial, asignatura, periodos, identidad,
permisos ajenos o apariencia. Consultar incluye la vista previa del mismo contenido;
no es acceso de un estudiante matriculado. Compartir curso hace su contenido común
para sus docentes autorizados; la revisión de respuestas requiere submission:review.
No hay notas ni listado estudiantil general para docentes.

## Cómo evolucionar a roles y delegación

1. Mantener un registro central de capacidades con tipo de ámbito, dependencias,
   políticas de validación y operaciones auditadas. Nueva capacidad debe incorporar
   autorización por objeto y pruebas negativas antes de aparecer como opción.
2. Roles institucionales serán plantillas versionadas de esas capacidades, con
   nombre libre. Aplicar plantilla creará una concesión con ámbito explícito;
   elegir un cargo o cambiar su texto no otorgará acceso. Cambiar una plantilla
   deberá mostrar impacto y requerir publicación explícita, sin ampliar en silencio.
3. Concesiones por institución, área, curso o grupo tendrán relaciones tipadas,
   vigencia y estado. No almacenar una pareja de texto tipo/id sin FK autorizada
   ni aceptar un ámbito enviado como autoridad. Resolver contexto institucional
   desde pertenencias autorizadas, incluso al añadir multitenancy.
4. Delegar necesita una capacidad propia y límites de capacidades/ámbitos que se
   pueden conceder. Nunca permitir conceder más de lo delegable, salir del alcance
   o delegar delegación implícitamente. El responsable teacher:manage actual puede
   editar el directorio de su área, pero no invitar cuentas o asignar cursos.
5. Definir composición de concesiones, dependencias y revocación antes de añadir
   reglas de denegación explícita. Hoy se unen solo concesiones activas; revocar una
   conserva las restantes. Restaurar un registro puede reactivar concesiones
   conservadas, pero nunca revive sesiones eliminadas. Revisar asignaciones antes.
6. Tareas, anuncios, archivos, notas y matrículas tendrán capacidades separadas y
   política por curso/grupo/estudiante. No concederlas por course:update. Determinar
   visibilidad de cursos compartidos antes de introducir datos estudiantiles.

No convertir Studio/CSS o menús ocultos en un límite de seguridad. Un tema puede
cambiar presentación, nunca ampliar las políticas de la API. Pruebas de concesión,
revocación concurrente, acceso ajeno, versiones y servicio directo acompañan cada
nuevo permiso. No hay garantía de ausencia absoluta de vulnerabilidades.

Referencias revisadas: [OWASP autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
y [OWASP IDOR](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html).

Incremento16: announcement:manage permite publicar, editar y archivar anuncios
del curso concedido; no se hereda de course:update y no se añadió a concesiones
anteriores. course:read permite leer solo publicados; gestores pueden consultar
archivados en gestión. No equivale a notas, tareas o correo. Consultar
[anuncios](announcements.md). Plantillas/delegación siguen pendientes.

Incremento17: assignment:manage permite crear, editar, publicar y archivar tareas
del curso concedido. No se hereda de course:update ni announcement:manage y la
migración15 conserva las concesiones existentes. course:read solo ve publicadas;
gestores ven además borradores/archivadas, salvo preview publicado. No concede
acceso a entregas o notas. Cargo/área/CSS no sustituyen autorización por objeto.
Consultar [tareas](assignments.md). Roles completos y delegación siguen pendientes.

Incremento18: student:read/manage solo administración. Pertenencia student acredita
sesión y course:read, pero cada curso requiere matrícula viva; sin preview, edición,
directorio de pares, roster docente o administración. Cuenta sin matrícula puede
entrar y consultar lista vacía. Revocar matrícula no revoca las demás ni la sesión;
suspender cuenta elimina sesiones. Restaurar conserva matrículas existentes.
No transformar student en staff por nombre/categoría/CSS. No identidad mixta aún;
una vinculación futura exige aceptación y políticas explícitas, nunca por correo.
Contenido publicado del curso común; grupos/entregas/notas requieren nuevos ámbitos.
Guía [estudiantes](students.md). Permisos docentes previos conservados.

Incremento19: course:structure permite organizar secciones y crear/editar/publicar/
archivar/ordenar unidades del curso concedido. No se hereda de course:update,
anuncios o tareas; migración17 conserva grants previos. Docentes no reciben personas,
matrícula, notas, asistencia, apariencia institucional o delegación. Estudiantes
con matrícula consultan configuración y unidades publicadas, sin gestión. Campos
configurables/roles/Studio deberán conservar políticas por dominio. Ocultar sección
o cambiar nombre no es ACL. Guía [aula modular](course-structure.md).

Incremento20: assignment:manage permite vincular/mover/desvincular tareas y leer
ID/título/estado de unidades privadas del mismo curso para elegir ubicación. No
permite consultar su contenido privado o editar unidades. course:structure solo
no da gestión de tareas ni su selector. Lectura/matrícula/preview exige ambas
publicadas, o tarea publicada sin unidad; filtro/cursor también. Migración18
no cambia capacidades. Ocultar pestaña sigue siendo presentación. ADR0023.

## Incremento35 · Plazos no conceden autoridad

assignment:manage permite horario/atrasos/cierre de las tareas de ese curso.
No nuevos grants; course:structure o apariencia no autorizan estos cambios.
submission:review/feedback siguen separados. Matrícula activa, publicación de
unidad y tarea y curso autorizado siguen obligatorios para guardar/enviar y
consultar lo propio. El reloj del cliente y los estilos nunca deciden admisión.
