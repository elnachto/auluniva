# Seguridad de Auluniva

## Recepción manual: incremento34

acceptingResponses es un booleano de tarea, editable solo con assignment:manage
por curso. Payload estricto; contexto y autor del servidor, versión y evento en la
misma transacción. Estado no procede de un checkbox como autoridad: guardar/enviar
consulta la tarea en servidor tras bloqueo y sesión/cuenta/matrícula/publicación
vigentes.409 SUBMISSIONS_CLOSED no se transforma en éxito o en pérdida de sesión.
Actualizaciones de cliente anterior que omiten el campo conservan cierre actual.

Cerrar no oculta evidencia ni despublica; consulta propia/recepción/devolución
mantienen las políticas anteriores. No permite leer borradores ajenos. Un reintento
compatible de respuesta final ya recibida devuelve su recibo, sin nueva escritura.
Reapertura exige versión actual y nuevo guardado del borrador, sin volver editable
una respuesta final. Tests cubren cierre confirmado mientras escritura espera,
rollback de historial, privilegio/validación y persistencia de evidencia.

No nuevo permiso, concesión, dato personal, biblioteca o código ejecutable. El rol
runtime/servidor y operador SQL siguen dentro de la frontera de confianza; el cierre
es una política aplicada por servicios, no aislamiento SQL por fila frente a servidor
comprometido. No garantías de cero vulnerabilidades. Texto pendiente local necesita
copia/consulta; no autosave. Horarios, excepciones y puntualidad quedan pendientes.

## Devoluciones: incremento33

Nueva capacidad submission:feedback dependiente de review en cada grant; validada
en API/SQL y revalidada por curso dentro de la transacción. Sin ampliación automática
a docentes existentes. POST acepta solo body, no actor, fecha, nota o estado.
Respuesta final del mismo contexto verificada antes de insertar; trigger y FK
compuestas refuerzan la relación. Texto literal acotado, Unicode de control
rechazado salvo saltos/tabulador. API no acepta autorías de navegador o estilos.

Runtime solo SELECT/INSERT sobre devoluciones, no UPDATE/DELETE. Publicación y evento
atómicos; final estudiantil no se toca. Unicidad y bloqueo común impiden sobrescribir
publicaciones concurrentes. Mismo autor/texto repetido retorna el mismo comentario
sin evento extra; otro contenido/autor recibe conflicto. Evento solo referencias y
versión de entrega, sin texto. No borrador docente en almacenamiento persistente
ni localStorage. No notas ni facultad de cambiar evaluaciones por este permiso.

Consulta propia proyecta solo comentario de su entrega autorizada; recepción carga
solo comentarios de las20 filas autorizadas. Autor con nombre actual, sin correo.
Revisar cubre el curso completo, sin segmentación privada por grupo. Datos visibles
ya recibidos no se retiran retroactivamente de un navegador por revocar permisos.
Operador técnico/propietario SQL y backups siguen confiables; no garantía de
inmutabilidad contra ellos, cifrado extremo a extremo o ausencia de vulnerabilidades.
Pruebas negativas, límites y limpieza en entrega33; futuro cambio de comentarios
necesita revisión/retiro auditados, nunca sobrescritura silenciosa.

## Respuestas escritas: incremento32

El cliente no envía actor, cuenta, estado, hora o nota. Allowlist estricta y límite
8.000 unidades UTF-16 en API/cliente; control Unicode no imprimible rechazado salvo
saltos/tabulador. Texto renderizado literal por React, consultas parametrizadas.
La escritura resuelve autor desde sesión, cuenta estudiante activa/activada,
matrícula y publicación combinada tarea/unidad. Preview no habilita esa ruta.
Lectura docente necesita submission:review del curso, independiente de gestión de
tareas; solo finales, nombre sin correo, cursor dentro del conjunto autorizado.
Sesión y concesiones se revalidan tras el bloqueo común, con pruebas de revocación
mientras se espera. Lecturas privadas conservan cabeceras no-store existentes.

Versión de respuesta y de tarea evita sobrescritura concurrente y envío sobre
instrucciones cambiadas. Recibo conserva snapshot y reloj de PostgreSQL; política
open explícita, sin evaluar puntualidad por una fecha sin hora. Final inmutable
por trigger UPDATE; runtime sin DELETE, sin cambio de contexto y solo INSERT sobre
eventos. Respuesta y evento confirman juntos. Reintento compatible devuelve mismo
recibo y no agrega evento. Ante respuesta HTTP incierta, la UI bloquea nuevas
escrituras hasta consultar lo guardado. No hay autoguardado/localStorage de texto.

No concede notas, acceso a borradores ajenos, administración o delegación. Concesión
de revisión cubre curso completo y todos sus grupos; no prometer privacidad por
grupo. Revocación no elimina datos ya recibidos por un navegador autorizado ni
borra evidencia en PostgreSQL. Operador de servidor/propietario SQL y backups
siguen en frontera de confianza: no cifrado de respuestas de extremo a extremo.
Sin retención/borrado/exportación automáticos o auditoría global de seguridad.
Las pruebas negativas realizadas se registran en entrega32, no garantizan cero
vulnerabilidades. Despliegue público y manejo de datos reales requieren revisar
operador, permisos técnicos, copias, privacidad y límites de infraestructura.

## Historial local de Studio: incremento27

Hasta50 estados de ajustes en memoria del editor. Sin cuentas, permisos ni versiones
de concurrencia; no localStorage, SQL, URL o exportación de la pila. El lienzo recibe
solo el presente válido. Las configuraciones inválidas recuperadas mantienen los
bloqueos de guardar/publicar. La API y la revalidación de sesión/alcance siguen
siendo autoridad. Conflictos o resultado incierto desactivan Deshacer/Rehacer hasta
consultar estado. Publicar/descartar/cargar reinician; guardar no borra los pasos.
El historial no constituye una copia de seguridad ni un mecanismo de revocación.

## Transferencia del diseño: incremento26

Un archivo elegido se lee localmente: tamaño<=131072 bytes antes de File.text y
verificación UTF-8 repetida en el parser compartido. Formato/version/sobre/claves
de settings exactos; validación de cada configuración antes de normalizar. El
selector no confía en extensión o MIME. No eval, HTML ejecutable, CSS, URLs o
fuentes libres. Texto HTML permanece literal, según el render existente.
Exportación proyectada sin IDs, versiones de persistencia, cuentas o sesiones;
los textos institucionales del diseño se incluyen en ambos idiomas.

Ninguna petición HTTP al elegir/probar el archivo. Guardar/Publicar mantienen
guardia, permisos, institución de sesión, versiones y validación del servidor.
Errores de archivo conservan editor y publicación; bloqueo del editor invalida
la selección pendiente. Un diseño transferido no transporta autoridad de otra
instalación. No auditoría exhaustiva de seguridad ni autenticidad criptográfica
del archivo: el receptor revisa el contenido en el lienzo antes de publicarlo.

Estado del 10 de octubre de 2026: base local en desarrollo. Controles comprobados
no equivalen a certificación ni a ausencia de vulnerabilidades. El relato sobre
otro LMS no permite identificar su causa y no se ha probado ni accedido a ese sitio.

## Qué protegemos

Credenciales, sesiones, datos de cuenta, organización y, cuando existan, matrículas,
entregas y notas. Nombre/código de la institución son públicos por diseño actual;
las unidades y personas son privadas. El navegador, sus campos, cabeceras de rol,
identificadores y temas no son autoridad. API y PostgreSQL aplican los controles.
El servidor, su propietario SQL y sus backups son parte de la frontera de confianza.

Amenazas: llamadas directas que omiten la interfaz; cambios de IDs; escalada de
rol; campos extra; sesiones robadas/caducadas; CSRF; inyección y texto ejecutable;
caché de datos personales; escrituras parciales y alteración de evidencia; abuso
de recursos y dependencias vulnerables. No se implementa un mecanismo sin un caso
de uso: cada avance debe abordar sus amenazas reales y registrar sus límites.

## Matriz actual

| Operación                               | Requisito                                                                     | Datos permitidos                                                                         |
| --------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Salud e identidad institucional         | Pública explícita                                                             | Estado técnico, nombre/código institucional                                              |
| Registrar institución                   | Clave del instalador, solo primera vez                                        | Nombre/código                                                                            |
| Crear primer administrador              | Clave, origen válido, límite de intentos, solo primera vez                    | Nombre, correo, contraseña                                                               |
| Entrar/salir                            | Origen y cabecera propios; credenciales al entrar                             | Confirmación, cookie de sesión                                                           |
| Leer sesión                             | session:read, pertenencia administrativa y vigencia                           | Cuenta propia e institución activa                                                       |
| Leer apariencia pública                 | Pública explícita, institución resuelta en servidor                           | Cinco campos visuales, esquema, versión y fecha                                          |
| Gestionar apariencia                    | appearance:read / appearance:update, sesión; origen y versión al guardar      | Color, fuente, formas, fondo y espaciado permitidos; sin CSS, URLs o contexto arbitrario |
| Listar/consultar unidades               | organization:read, sesión e institución activa                                | Máximo 20 por página, detalle de su institución                                          |
| Crear unidad                            | organization:create, origen válido, sesión revalidada                         | Nombre, código, tipo y ubicación de su institución                                       |
| Editar unidad                           | organization:update, origen, sesión/permiso revalidados y versión coincidente | Nombre, código y tipo; ID/institución/actor del servidor                                 |
| Mover unidad                            | Además organization:reparent, ubicación válida y ausencia de ciclos           | Cambio de padre auditado, conservando identidad y descendientes                          |
| Listar/consultar cursos                 | course:read, sesión e institución activa                                      | Hasta 20 por página; cinco campos del curso autorizado                                   |
| Crear curso                             | course:create, origen, cabecera, sesión revalidada                            | Nombre, código y descripción; actor/institución del servidor                             |
| Vista previa estudiante                 | course:preview, sesión e institución activa                                   | Mismo curso autorizado; no cambia rol ni concede otros permisos                          |
| Ruta sin política o permiso desconocido | Denegada por defecto                                                          | Ningún dato de dominio                                                                   |
| Borrar unidad o modificar notas         | Operaciones inexistentes                                                      | Ninguno                                                                                  |

No hay un permiso universal de administrador para operaciones futuras. Los roles
docente/estudiante no se han habilitado: su prueba negativa no simula un producto
completo de usuarios. Una etiqueta Campus/Facultad/Departamento no concede roles.

## Implementado y comprobado

- Sesiones opacas y aleatorias; hashes en PostgreSQL, caducidad y revocación.
- Contraseñas scrypt con sal; respuestas de acceso incorrecto genéricas y cuotas.
- Cookie HttpOnly/SameSite, Secure y \_\_Host en producción; sin tokens en storage/URL.
- Guardia global que exige política por método, pertenencia y permiso explícito.
- Filtros por institución e ID; objeto ajeno e inexistente responden igual.
- Validación de campos permitidos, UUID y longitud; SQL parametrizado; React sin
  dangerouslySetInnerHTML para nombres/tipos. Una cadena HTML se muestra literal.
- Mutaciones privadas comprueban Origin y cabecera; no se habilita CORS abierto.
- Respuestas API sin caché en rutas cubiertas por middleware, incluyendo rechazos
  de autorización. Errores de servicios ocultan SQL, credenciales y hashes.
- Unidades/eventos en transacción: fallar auditoría revierte creación y edición.
- Edición bloquea la fila de su institución, exige versión e incrementa una nueva;
  dos solicitudes con la misma versión no se sobrescriben. El conflicto no revela
  el contenido actual a un actor sin permiso.
- Rol SQL limitado y claves compuestas; API edita solo columnas autorizadas, no
  borra unidades ni altera, borra o consulta auditoría. El propietario SQL mantiene
  privilegios de gestión. Las credenciales de API siguen siendo parte de confianza:
  acceso SQL directo con ellas puede escribir campos sin pasar por el servicio.
- Cabeceras nosniff, DENY, no-referrer; web CSP parcial: frame-ancestors 'none',
  object-src 'none', base-uri 'self'. Esta CSP no bloquea todos los scripts inline.
- Pruebas de omisión de sesión, falsificación de rol, CSRF, IDs ajenos, sesión de
  otra institución, caducidad, revocación, campos extra, concurrencia y rollback.

La auditoría actual registra creación y edición de unidades. La edición conserva
nombre/código/tipo y versión anteriores/nuevos, actor, objeto, institución y fecha.
Estos textos son datos institucionales privados, sujetos a la retención del operador.
No hay aún consola
de auditoría, historial de notas, registro de cada rechazo, alertas ni exportación.
No guarda contraseñas/tokens/correos en el evento. Conservación y gestión autorizada
de esos eventos requieren una política del operador; no se borran automáticamente.

## Apariencia institucional

La apariencia usa el contrato compartido de packages/appearance y rechazo de colores
con contraste menor a 4,5:1 con blanco. La API aplica los mismos límites aunque
se omita el editor. No se proyectan propiedades arbitrarias a CSS. Tema por
institution_id con bloqueo y versión; guardado e historial before/after son
atómicos. Evento sin correo/token/contraseña; API sin lectura/UPDATE/DELETE de
eventos ni cambio de institución o schema_version. El dueño SQL mantiene control.
El tema público sirve acceso previo al login y no publica historial ni personas.
La quinta migración y quince pruebas nuevas registran estos límites. No habilita
permisos académicos ni ejecuta plugins personalizados. Ver docs/appearance.md.

## Cursos

La sexta migración añade cursos y eventos de creación atómicos. Texto literal
React, sin HTML ejecutable; validación de controles/bidi y Unicode conservando
caracteres de unión usados por otras escrituras. Respuesta limitada a ID, nombre,
código, descripción y fecha. IDs ajenos/inexistentes devuelven igual 404 también
en preview. La vista previa es una herramienta del administrador, no una cuenta
estudiante ni una frontera de permisos basada en ocultar botones.

API con SELECT/INSERT de cursos, INSERT de eventos y sin UPDATE/DELETE ni lectura
de eventos. Claves compuestas comprueban alcance institucional. El propietario y
las credenciales SQL siguen siendo una frontera de confianza; no se ha añadido RLS
ni multitenancy completo. Quince pruebas aisladas cubren accesos rechazados,
campos, CSRF, concurrencia, rollback, paginación y persistencia tras reiniciar API.
Antes de permitir estudiantes, validar matrícula y visibilidad; no reutilizar
course:read de administrador como permiso universal. Sin notas implementadas.

## Antes de implementar notas

1. Permisos distintos para consultar, proponer, corregir y publicar una nota.
   Validar en servidor institución, curso/oferta, matrícula, actividad, período
   abierto y vínculo autorizado del actor. Administrar el sitio no dará por sí
   solo permiso ordinario de calificar; cualquier excepción deberá ser explícita.
2. Estudiante: solo sus datos. Docente: solo asignaciones autorizadas. Probar
   cruce entre estudiantes, grupos, cursos e instituciones con sesiones reales.
3. Un identificador, rol o nota enviado por el cliente jamás define permiso.
   Revalidar relaciones y autorización durante la escritura sensible, con una
   estrategia deliberada ante revocación y operaciones simultáneas.
4. Historial con valor anterior/nuevo, motivo, actor, objeto, fecha y versión;
   confirmación atómica, control de cambios concurrentes y correcciones trazables.
5. Operaciones sensibles con autenticación reforzada, MFA y/o aprobación según
   riesgo. Implementarlas y probarlas antes de habilitarlas, no prometerlas hoy.
6. Ningún recorrido se acepta solo porque funciona con un administrador. Debe
   pasar su matriz de accesos permitidos y rechazados por HTTP directo.

## Antes de recibir datos académicos reales o publicar

La estructura del 09 no concede autoridad por descendencia. organization:reparent
es explícito; una ubicación no es un cargo. Cuentas docentes, perfiles y
asignaciones por sector aún no existen. Antes de habilitarlos, ampliar la guardia
y todos los listados/detalles al alcance autorizado, probar cuentas distintas y
definir revocación concurrente y efectos de mover ramas. Gestionar personas no
equivale a delegar autoridad. ADR 0012 y docs/organization.md registran la matriz
prevista y el límite de concesión; estos controles futuros no se afirman ejecutados.

El trigger conserva la estructura ante ciclos SQL; no verifica la sesión humana
ni genera un evento si un operador escribe SQL directamente. El propietario de
base y sus credenciales siguen siendo confiables y pueden alterar el esquema.
La atomicidad del historial humano corresponde a los servicios de la aplicación.

- HTTPS operativo, proxy confiable explícito y cuotas para clientes reales;
  cookies seguras no sustituyen cifrar transporte. Hoy se usa HTTP local.
- MFA de cuentas privilegiadas, recuperación/cambio seguros y revocación de
  sesiones tras cambios sensibles; nada de esto está implementado todavía.
- CSP completa compatible con Next, secretos gestionados y rotación, límites
  de solicitudes y operaciones, revisión de texto personalizado/archivos.
- Backup cifrado y restauración probada, actualizaciones y monitoreo/alertas.
- Revisión independiente, pruebas de seguridad y CI que ejecuten regresiones.
- Operador, retención y canal privado para reportes; no inventar un correo público.

No ampliar funcionalidades vulnerables para cumplir una fecha. Registrar las
limitaciones y tratar cualquier fallo confirmado antes de publicar el recorrido.

## Cómo revisar

Desde la raíz: pnpm.cmd test:organization, test:identity y test:institution.
Usan bases temporales, no la institución habitual. test:organization cubre veintinueve
casos (diecisiete de organización y doce de estructura). pnpm.cmd audit --prod consulta vulnerabilidades conocidas del lockfile;
un resultado limpio no detecta errores de lógica, fallos nuevos ni configuración.
Resultados exactos y revisión de navegador en docs/development-journal.md.

El idioma se negocia con una lista es/en. Su cookie de preferencia no contiene
credenciales ni determina permisos. Los errores visibles se eligen por claves
conocidas; no se imprime un error SQL o HTML recibido del servidor. Texto del
usuario se interpola como texto React, sin ejecutar HTML. Nuevos idiomas deben
conservar claves y parámetros; traducciones y temas no redefinen autorización.

Revisar solo instalaciones propias o con autorización expresa. Si alguien reporta
un fallo ajeno, mantener privados sus datos y seguir el canal del operador; no
reproducirlo contra la universidad desde este proyecto.

Referencias: [autorización OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html),
[autorización por objeto OWASP](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/).

## Alcance real de responsables (incremento 11)

La descripción previa de solo administrador queda ampliada por ADR 0014. Staff
requiere cuenta activada y asignaciones activas; cada petición reconstruye permisos.
Organización vuelve a comprobarlos tras el bloqueo compartido/exclusivo, filtra
antes de paginar y no revela padres fuera del alcance. Identificadores ajenos y
no disponibles responden igual. No hay permiso académico de calificaciones.

Invitaciones: 32 bytes aleatorios, hash único, 72 horas, un consumo, origen y
cabecera obligatorios, límites persistentes por dirección y token. No hay endpoint
que exponga identidad por token. Reemisión versionada rota el enlace. Una función
SQL con privilegios mínimos evita conceder UPDATE general de contraseñas/roles;
activa y audita atómicamente. No se guardan tokens/contraseñas en el historial.
La UI mantiene el enlace solo en memoria y lo retira de la URL al abrir activación.

Revocar comprueba accesos vivos y borra sesiones si no quedan asignaciones.
Restaurar no revive las sesiones borradas. Escrituras en curso se serializan con
revocación; una operación confirmada antes de revocar no se deshace. Mover se
bloquea si altera responsabilidades activas, incluso al incorporar una rama nueva.

El servidor/rol SQL y su operador siguen siendo confiables; no hay RLS frente a
una intrusión en la API o robo de sus credenciales. No hay MFA, recuperación o
cambio de contraseña de responsables, correo automático, auditoría consultable,
CI o revisión externa. Pruebas ejecutadas en entrega 11: no prometen cero filtraciones.
Revisar cuentas separadas y despliegue HTTPS antes de uso público.

## Gestión docente limitada (incremento 12)

teacher:read / teacher:manage son permisos explícitos por objeto. Consultar áreas
no habilita datos docentes; gestionar registros no habilita cuentas, delegación,
apariencia, cursos ni notas. Nombre de cargo/categoría y correo no autorizan.
La migración no agrega capacidades a asignaciones existentes. Gestionar requiere
consultar, también mediante restricción SQL.

El servicio revalida sesión y alcance tras esperar el mismo bloqueo institucional
que responsables/organización. Cambio concurrente de permisos impide guardar;
revocación y alcance reducido se aplican a lecturas y escrituras. Filtra antes de
paginar; UUID docente inaccesible/inexistente devuelve idéntico 404. No hay rutas
públicas de directorio. UI retira datos privados al perder acceso, caducar, cambiar
área o fallar lectura; cada petición continúa comprobándose en servidor.

Eventos y datos se confirman juntos; actualización requiere versión actual. Rol API
no modifica área/institución, no elimina docentes ni lee/edita/borra historial.
Historial solo guarda campos modificados y estado/versiones, no nombres o contacto.
No hay cuentas docentes aún: inactivar registro no representa una revocación de
credenciales. Retención/eliminación, identidad verificada, múltiples adscripciones,
auditoría consultable y revisión independiente siguen pendientes. ADR 0015.

## Catálogo institucional (incremento 13)

subject:read/create/update son capacidades explícitas del administrador. Ningún
cargo, categoría docente o grant de área las hereda. Servicio y guardia verifican
sesión; servicio la revalida después del bloqueo institucional común. Filtro de
institución anterior a paginación y respuestas idénticas para UUID ajeno/ausente.
Entradas y consultas estrictas, SQL parametrizado, CSRF en escrituras y mensajes
sin detalles SQL. Descripciones se muestran como texto, sin ejecutar HTML.

Cambios requieren versión actual; eventos académicos antes/después y filas se
confirman juntos. SQL de ejecución no elimina asignaturas, cambia institución/ID
ni lee, modifica o borra historial. La UI limpia catálogo/formulario al perder
acceso, caducar o fallar una lectura; no sustituye permisos del servidor.
Inactivar conserva datos y no revoca credenciales. Auditoría consultable,
retención/eliminación, permisos por asignatura, notas y revisión externa pendientes.
Pruebas de incremento 13 no garantizan ausencia absoluta de vulnerabilidades.

## Acceso caducado: corrección 13a

Respuesta 401 de operaciones privadas, sesión ausente y expiresAt vencido llevan
al login central. 403, timeout y 503 no representan caducidad. Peticiones abortadas
no notifican pérdida de sesión. El marco desmonta contenido privado al redirigir.
El parámetro returnTo acepta solo rutas conocidas del LMS; doble validación antes
de navegar impide destinos externos/esquemas ejecutables y bucles al propio login.
No se conservan campos, credenciales o tokens en la URL/storage. No cambia los
permisos, duración de sesión, cookies o autorización del servidor.
La redirección requiere JavaScript; APIs privadas siguen protegidas sin él.

## Periodos y grupos: incremento 14

Solo administración con period:read/manage y offering:read/manage; responsables
con permisos docentes reciben 403. Sesión viva comprobada de nuevo tras bloqueo
común, incluso revocada mientras espera. Todas las referencias pertenecen a la
institución, con error equivalente para UUID ajeno/ausente y FKs compuestas.
SQL parametrizado, consultas/cuerpos estrictos, CSRF, fechas reales, versiones y
rollback atómico de evento/registro. Runtime no puede mover contexto ni borrar.
Inactivar conserva datos y no concede/revoca acceso al curso. No inferir autoridad
desde códigos, estado, rol/cargo enviados o referencia de curso.

Nueve pruebas nuevas cubren referencias cruzadas, concurrencia y revocación.
No hay historial consultable, retención, asignación docente, notas ni matrículas.
Antes de cuentas de alumnado, cursos compartidos requieren política explícita de
separación/visibilidad. Estas pruebas no garantizan ausencia absoluta de fallos.

## Acceso docente: incremento15

Capacidades de sesión no son alcance global. CoursesService ahora requiere token
vivo y comprueba objeto/concesión después del lock común (lectura compartida,
escritura exclusiva). Filtro previo a cursor. Solo administrador invita/concede;
gestionar directorio no incluye cuentas. Datos de entrada no aceptan rol, actor,
institución, código ni relación modificable. Actualización versionada y evento.

Token privado72horas/consumo único/hash, reemisión solo pendiente; activación con
CSRF/límites y función estrecha sin UPDATE general de claves. Sin vinculación por
correo/contacto. Confirmar identidad fuera del sistema; no verificación de correo.
Estado de cuenta/perfil/grant revalidado; última autoridad retirada elimina sesiones.
Conservar otros alcances; restaurar concesiones no revive sesión eliminada.
Guía permissions.md/teaching-access.md y pruebas negativas reales test:teaching.
No hay notas, alumnado o rol-builder; estas pruebas no garantizan cero fallos.
Referencias consultadas: OWASP Authorization e IDOR, enlazadas en permissions.md.

## Anuncios: incremento16

Gestión por announcement:manage sobre curso concreto; lectura por course:read
con publicados solamente salvo gestión autorizada. No herencia de presentación,
cargo o sector. Guard y servicio revalidan; autorización por objeto después del
bloqueo común, que permite comprobar retirada mientras una escritura espera.
FK compuestas, UPDATE SQL limitado, evento atómico sin duplicar mensajes y sin
acceso de ejecución a historial. Sin contexto/actor/fecha enviado como autoridad.
Curso/cursor ajeno no revela contenido; filtrado antes de límite/paginación.
React muestra texto literal, no dangerouslySetInnerHTML ni editor ejecutable.
CSRF, Unicode/límites/versiones/cuerpos y queries estrictos, respuestas no-store.
Diez pruebas negativas/integración, no garantía de cero vulnerabilidades. Sin
alumnado, correo, archivos, borrado, auditoría consultable o revisión externa.

## Tareas: incremento17

assignment:manage independiente y explícita por curso; nunca inferida de edición
de presentación o anuncios. Guard y servicio verifican sesión/objeto y revalidan
tras bloqueo común. FK institucionales, UPDATE limitado, evento atómico sin copiar
instrucciones. Datos de entrada no aceptan contexto, actor, notas o fechas de evento.
Estados y calendario estrictos; texto literal Unicode, CSRF, versiones/no-store.
Lectura filtra draft/archived antes de paginar; cursor ajeno no revela contenido.
Once pruebas HTTP/PostgreSQL reales incluyen revocación durante espera de escritura,
servicio directo, concurrencia, rollback, privilegios SQL y persistencia.
Tres pruebas de fechas comprueban es/en y tres zonas del navegador. No constituyen
garantía de cero fallos ni revisión externa. No hay alumnado, entregas o notas aún.

## Estudiantes: incremento18

Nuevas cuentas por invitación, sin reutilizar correo existente ni cambiar su clave.
Función de activación estrecha/hash/72h/consumo único/origen/límite y search_path fijo.
Student:read/manage requieren administrador; estudiante solo session:read/course:read.
Objeto exige matrícula activa y cuenta vigente; no preview, gestión, directorio
ajeno, roster docente o autoridad por grupo. Revalidación después de bloqueo común.
Versión, FK institucionales, UPDATE limitado a estado/metadatos, evento atómico
sin secretos ni copia de correo/nombre. Runtime no mueve contexto, borra matrícula,
lee historia o actualiza claves. Suspender cuenta elimina sesiones; restaurar
conserva matrículas, sin revivir sesiones eliminadas. Login/navigation allowlist contempla /aula.
Doce pruebas nuevas reales, incluidos espera concurrente/rollback/privilegios.
No garantía de cero vulnerabilidades ni revisión externa. Sin MFA, verificación de
correo, recuperación, cuentas mixtas, retención, entregas o notas. Usar datos ficticios
hasta adaptar operación/privacidad y procedimientos antes de recibir personas reales.

## Estructura de aula: incremento19

course:structure explícito por curso, sin herencia de presentación/anuncios/tareas.
Registro de bloques/presentación estricto compartido; no CSS/scripts/permisos o
componentes arbitrarios. Guard y servicio revalidan objeto después del bloqueo.
Unidad filtra borrador/archivada antes de página20 y cursor de la misma visibilidad.
Texto/etiquetas literales React, nunca HTML ejecutable. Versiones, CSRF, queries/
cuerpos estrictos, no-store y FKs institucionales. Intercambio de vecinas/evento
atómicos con versión de ambas; rol SQL no mueve contexto ni borra/lee historia.
Ocultar sección es apariencia: configura navegación, no confidencialidad. Nombres
de secciones ocultas también llegan a lectores; no guardar datos privados ahí.
Diez pruebas reales nuevas, incluidas revocación durante espera, rollback/SQL y
persistencia, más contrato compartido. Sin garantías de cero vulnerabilidades.

## Vínculos unidad/tarea: incremento20

FK(institution_id,course_id,unit_id), UUID estable y versión al mover/desvincular.
Autorización assignment:manage por curso, independiente de estructura. Selector
solo gestores, devuelve ID/título/estado incluso unidades privadas, deliberadamente
para elegir ubicación; no contenido o personas. Lectores no reciben metadatos de
unidades privadas vía tareas. Toda lectura/preview/filtrado/cursor exige tarea
y unidad publicadas, o sin unidad. Filtro ajeno/privado devuelve vacío; cursor
debe estar en el conjunto elegible. Evento atómico con IDs, sin nombres/contenido.
Revalidación después de bloqueo institucional común; cambios concurrentes no
sobrescriben, revocación durante espera impide mover.14 pruebas nuevas aisladas
más regresiones. No grupos privados, entregas, evaluación o garantía cero fallos.

## Recuperación local del administrador · 2026-10-11

Restablecimiento puntual solicitado por el propietario de esta instalación.
Servidor detenido durante la operación para evitar un login anterior en curso.
Propietario SQL local verificó cuenta inicial activada y una única pertenencia;
transacción con bloqueo institucional, hash scrypt mediante el helper vigente,
revocación de sesiones del usuario y limpieza solo del contador de su cuenta.
Límites IP, datos académicos, roles y permisos conservados. Contraseña aleatoria
generada en memoria y comunicada solo al solicitante, sin guardarla en archivos.
Login/readSession/logout por IdentityService verificaron cuenta y autoridad; la
sesión de comprobación fue revocada. Desarrollo normal restaurado.

Es mantenimiento local con credenciales del propietario de PostgreSQL, no una
ruta pública, permiso nuevo o recuperación por correo. No hay caducidad especial,
cambio forzado o cambio de contraseña por usuario todavía. Un flujo web futuro
necesita tokens, vencimiento, consumo único, revocación y política de cambios.
Otras cuentas/instalaciones requieren autorización y comprobación específicas.

## Studio institucional: incremento21

Borrador e historial requieren appearance:read; guardar, descartar y publicar
requieren appearance:update, origen/cabecera y sesión revalidada tras bloqueo.
Contexto exclusivo del servidor. Documento acotado a cinco ajustes tipados;
no CSS/JS, URLs, HTML, actores o IDs institucionales. El tema público no expone
borradores, historial o personas. Publicación/revisión/auditoría/vaciado atómicos,
contadores independientes y conflicto explícito; respuesta de red incierta bloquea
reintento hasta consultar. Permisos de roles y datos académicos conservados.

Solo /vista-previa/apariencia admite SAMEORIGIN/frame-ancestors self. Es pública,
usa la misma presentación de acceso con campos sin name/readOnly e inert, y no
consulta identidad ni inicia sesiones. Otras rutas conservan DENY/none. Mensajes
verifican origen/ventana/familia/contrato. No se debe reutilizar esta confianza
para código institucional arbitrario: requiere otro diseño de aislamiento.

Pruebas cubren CSRF, campos indebidos, borrador privado, concurrencia, publicación
obsoleta/duplicada, rollback de auditoría/historial, SQL limitado y revocación
mientras se espera el bloqueo. No garantía absoluta ni revocación a mitad de una
operación ya revalidada; propietario/runtime SQL conservan frontera de confianza.
Detalles de límites y permisos en ADR0024 y entrega21.

## Textos del acceso en Studio: incremento22

Lo publicado en bienvenida/tarjeta es público antes de entrar; el editor lo señala.
Solo apariencia institucional autorizada permite guardar/publicar, con contexto,
versión, origen y auditoría anteriores. No permisos por título, cargo o texto escrito.
Borradores/historial siguen privados. accessPage solo admite dos elementos/idiomas
registrados, textos acotados y estilos validados; React muestra HTML como texto.
No editar campos/etiquetas de credenciales, botón Entrar, errores, marca o navegación.

Los colores se validan con el fondo real; un cambio de canvas incompatible se rechaza
sin alterar publicado. El lienzo sigue siendo código confiable del mismo origen,
no aislamiento de CSS/JS arbitrario. Migration20 solo concede UPDATE de access_page,
sin ampliar roles/permisos de autenticación/datos. Pruebas incluyen campos/styles
indebidos, reinicio, compatibilidad y restauración; no auditoría de seguridad total.

## Composición registrada del acceso — incremento24

La API exige formulario y títulos, claves exactas, orden sin duplicados y un máximo
de cuatro textos adicionales con UUIDv4, es/en y límites. No HTML/CSS/URL ni payload
ejecutable: React muestra texto literal. El arrastre usa solo la identidad que inició
esa lista, ignorando datos externos y listas ajenas. Publicar sigue requiriendo
appearance:update institucional, sesión, origen y versiones; no se amplían grants.
La composición pública no oculta datos privados ni sustituye políticas de acceso.
Formulario nunca es eliminable; etiquetas, credenciales y errores no son bloques.
Pruebas de validez/atomicidad, persistencia, historial y login real con composición
publicada; no garantía absoluta ni auditoría completa. ADR0026 y entrega24.

## Materiales del acceso — incremento25

surface admite solo material/shape/padding/gap enumerados. No opacidad institucional,
CSS, URL o valores libres; API rechaza el documento completo antes de escribir.
La base blanca de cristal0.94 y su fondo conservador #efefef se definen juntos en el
contrato y se proyectan como token confiable. Incluso sobre negro se conserva ese
mínimo; títulos personalizados deben alcanzar4.5:1 contra ese fondo. Cristal no
modifica credenciales, sesiones, roles, formulario o políticas de encuadre.
Registro de auditoría, versión y publicación permanecen. Pruebas de rechazo/persistencia/
recuperación y login real/móvil realizadas; no auditoría total de accesibilidad o
seguridad. Preferencias de transparencia y colores forzados tienen reglas implementadas
pero no se simularon en todos los sistemas o navegadores. ADR0027/entrega25.

## Incremento35 · Autoridad temporal y parches comprobados

Admisión de borradores/envíos y clasificación usan un mismo instante PostgreSQL
en la mutación, con verificación posterior a esperas. Restricciones de horario,
validación estricta, versiones, bloqueo de autorización, CSRF, aislamiento por
curso/institución, snapshot e inmutabilidad siguen activos. El navegador estima
estado visual desde serverNow; no autoriza con Date.now. Se mantiene statement_timeout
1.500ms y query_timeout2.000ms; la prueba de cruce de plazo se ajustó a esos límites,
no se debilitaron. Ninguna garantía de ausencia absoluta de fugas o ataques.

pnpm audit --prod detectó cinco avisos (dos críticos y tres altos) en Next16.4.0,
body-parser2.3.0 y multer2.4.0. Se actualizó Next a16.4.1 y se fijaron overrides
acotados a los rangos vulnerables de body-parser2.4.0 y multer2.5.0. Sin nuevo
procesamiento de archivos o acciones de servidor. Instalación desde npm con
--ignore-scripts; pnpm10.34.6 conservado. Auditoría final del27/10/2026: cero avisos
conocidos en dependencias de producción según el registro consultado, sin silencios
configurados. No equivale a una auditoría completa o protección futura. Build,
identidad, estudiantes, cursos, docentes y tareas/respuestas comprobados después.

### Cierre de revisión · 30 de octubre de2026

La auditoría repetida detectó un aviso moderado en qs6.16.0, dependencia de Express:
GHSA-6pq8-jhm2-2vcw. Se verificó la fuente primaria y fijó qs6.16.1 con override
limitado al rango afectado. No se silenció el aviso ni se actualizó pnpm. Auditoría
posterior de producción: cero avisos conocidos según el registro consultado hoy.
Fuente: https://github.com/ljharb/qs/security/advisories/GHSA-6pq8-jhm2-2vcw.
Identidad14 y respuestas30 aprobadas tras actualizar; build API/web correcto.
No se afirma que Auluniva usara la combinación vulnerable de stringify con comma.

En el diálogo estudiantil, schedule null de una consulta reciente es autoritativo:
retirar un horario desde otra sesión no debe recuperar el horario obsoleto de la
lista. Verificado en navegador guardando un borrador tras retirar un cutoff cerrado.
No cambia autoridad SQL, concesiones o evidencia final. Ver entrega35.

## Contraseñas y recuperación de acceso: entrega 46

Cambio propio con contraseña actual y revocación de las demás sesiones. La
administración emite para estudiantes y docentes enlaces de un solo uso con 72 horas
de validez; se guarda su hash, quién lo generó y cuándo. Ambos consumos limitan
intentos. El rol de la aplicación no actualiza contraseñas directamente. Sustituye
lo indicado antes sobre la falta de cambio de contraseña. Sigue sin haber correo,
MFA. La administración se recupera por consola con `pnpm admin:reset-password`.
Detrás de un único proxy propio puede activarse `TRUST_PROXY` para limitar por la
dirección real; apagado, `X-Forwarded-For` se ignora. Detalle en la entrega 46.
