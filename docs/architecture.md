# Arquitectura de Auluniva

Estado: incrementos01–36 implementados por etapas; revisión manual diferida por el responsable.
El responsable confirma conservación de la apariencia institucional del 07.
Web, API, PostgreSQL, registro institucional y sesiones verificados con pruebas de integración.

## Aplicaciones

Incremento36: las calificaciones de entregas finales son revisiones de solo
anexado en PostgreSQL. Se identifican por institución, curso, tarea, entrega y
versión. La revisión vigente es la última de la cadena. La corrección conserva
puntaje anterior, autor, fecha y motivo. Los servicios validan sesión y
submission:grade + submission:review dentro del bloqueo de escritura del curso.
El recibo propio y la revisión muestran únicamente la nota vigente. ADR0039.

Incremento35: contrato schedule compartido por @auluniva/scheduling (JavaScript
ESM y declaraciones TypeScript). Temporal polyfill resuelve horas locales; Intl
formatea. API valida objeto exacto e integridad de calendario/zona/orden; PostgreSQL
conserva UTC y zona explícita. CTE con clock_timestamp admite guardado/envío y fija
el recibo con un solo instante. Snapshot conserva plazos y timingStatus sin
reclasificar finales; datos previos permanecen nulos. Estado actual es derivado,
sin trabajador programado. Agenda usa próximo due/cutoff. UI progresa visualmente
con tiempo monotónico desde serverNow, nunca autoriza por su cuenta. ADR0038.

Las secciones por incremento conservan el contexto histórico de cada entrega.

Incremento34: course_assignments.accepting_responses es booleano no nulo con
valor inicial true para registros anteriores y nuevos. AssignmentInput acepta
acceptingResponses opcional; crear omitido abre, actualizar omitido conserva lo
actual. assignment:manage por curso permite cambiarlo junto a la tarea, con versión
y evento atómicos. La API de tareas proyecta el booleano, sin nuevo permiso o ruta.
SubmissionsService obtiene estado de recepción dentro de la transacción/bloqueo
compartidos: cerrar rechaza guardar/enviar borradores, sin ocultar consulta propia
publicada o revisar finales. Reintento compatible de un envío ya recibido devuelve
el mismo recibo aun tras el cierre, sin nueva fila/evento. GET propio policy refleja
open/closed actual; policy de evidencia anterior se conserva. No cierre temporal
inferido de dueDate. UI reutiliza checkbox/diálogo/tokens; es/en y texto literal.
ADR0037 y entrega34 documentan carreras, persistencia, revisión y límites.

Incremento33: devolución publicada separada de la respuesta inmutable. Tabla
submission_feedback con contexto institucional/curso/tarea/entrega y cuenta autora,
unicidad por entrega, reloj PostgreSQL y evento atómico. Runtime solo SELECT/INSERT;
trigger rechaza borradores/contexto ajeno y FK exige autor de la institución.
No se actualiza assignment_submissions. POST idempotente para igual autor/texto;
una publicación diferente concurrente recibe409. Sin grants docentes automáticos.
submission:feedback exige además submission:review en la concesión y al operar.
El estudiante recibe solo su devolución mediante su consulta existente. Recepción
carga comentarios de su página en una consulta conjunta acotada, sin N+1 por fila.
UI y nombres es/en, misma capa nativa y tokens institucionales. No notas/adjuntos,
reenvío, nuevo Studio, biblioteca o servicio externo. ADR0036 y entrega33.

Incremento32: SubmissionsController/Service se incorporan al módulo Assignments.
Reutilizan CoursesService.withCourseAccess para sesión, instalación y permisos
vivos tras el bloqueo transaccional institucional. El autor se resuelve desde
la cuenta estudiantil activa/activada y su matrícula; no procede del payload.
submission:write es solo de estudiantes; submission:review requiere concesión
explícita por curso docente, o administración con capacidad explícita.
assignment:manage no implica revisar respuestas. No amplía concesiones previas.

PostgreSQL guarda borrador/final, versiones y snapshot de instrucciones dentro
del contexto institucional/curso/tarea/cuenta, con FK compuestas. Envío usa
clock_timestamp, evento atómico y trigger contra cambios de respuestas recibidas;
reintentos compatibles devuelven el mismo recibo. Política open explícita conserva
la fecha de calendario orientativa, sin inventar cierres/horas para tareas previas.
Consulta docente paginada de20 solo finales y sin correo; borradores solo propios.
UI React con diálogo nativo, guardado manual, es/en y CSS institucional compartido.
No adjuntos, calificaciones, nueva dependencia o ampliación de Studio. ADR0035,
docs/submissions.md y entrega32 explican evolución a intentos/cierres posteriores.
Una institución por instalación; institution_id prepara contexto futuro, no lo
convierte en multitenancy ni en autorización basada solo en un ID recibido.

Incremento31: CourseDetail/Workspace distinguen lectura real (cuenta estudiante o
preview administrativo) del borrador de composición. CourseContent conserva el
registro de secciones y filtros existentes, con navegación adaptable y un acceso
directo a una sección habilitada. WorkspaceTabs añade orientación vertical sin
cambiar el valor horizontal por defecto; flechas según orientación, Inicio/Fin y
relaciones tab/panel. classroom-reading.css consume tokens, acotado a la lectura.
Sin API, persistencia, dependencia, permiso, contrato de tema o migración nuevos.
Unidades siguen siendo texto literal; no se ejecuta HTML ni se importa contenido
de demostración. ADR0034 y entrega31 registran pruebas y límites.

Incremento28: PersonalHome compone inicio por permisos, cursos y panel personal.
GET /api/v1/courses/overview reutiliza autorización transaccional de CoursesService:
sesión viva, institución de instalación, grant/matrícula antes de contar/paginar.
Consulta q literal, sort name/code y favoritos UUID acotados; cursor por nombre o
código más UUID, resuelto solo en el conjunto elegible. Agenda independiente de
los filtros, hasta5 tareas publicadas con contenedor publicado y fecha desde hoy
UTC. No es un motor de calendario o estado de entrega. Sin cambios de esquema.
Preferencias de vista/favoritos en navegador, por institución/usuario, sin secretos
o nombres; nunca conceden acceso. ADR0030 y entrega28 documentan alcance y límites.

Incremento27: studio-edit-history.ts encapsula snapshots locales y transiciones
de Deshacer/Rehacer. AppearanceEditor usa la configuración presente del historial;
las revisiones de PostgreSQL y contadores de concurrencia siguen separados. Guardar
conserva pasos; publicar/descartar/cargar reinician. Sin otra API o persistencia.
ADR0029 y entrega27 distinguen pruebas lógicas de revisión visual pendiente.

Incremento26: packages/appearance/studio-transfer define un archivo JSON versionado
sin contexto institucional. El navegador valida/normaliza antes de aplicar al editor;
guardar/publicar siguen pasando por los contratos, permisos y versiones actuales.
Exportación por proyección de ajustes, sin cuentas/historial. ADR0028 y entrega26
detallan formato, límite128KiB y revisión local; no nuevas rutas o migraciones.

- apps/web: presentación Next.js, accesibilidad, estilos y cliente HTTP.
- apps/api: NestJS, configuración validada y reglas del backend.
- PostgreSQL: fuente principal de datos, consultada únicamente por la API.
- packages/appearance: contrato puro compartido de tema, contraste y proyección
  de tokens; JavaScript ESM con tipos, sin dependencias de UI o backend.

### Presentación pública y LMS institucional

Son dos experiencias dentro de apps/web por ahora. La portada, documentación,
descargas y avisos conservan SiteHeader/SiteFooter. /administracion utiliza un
layout anidado con InstitutionalShell: navegación Inicio/Cursos/Sedes y áreas/Apariencia y un pie
breve. /acceso reutiliza ese marco sin la navegación administrativa. No se cambian
URLs ni cookies de sesión. La envoltura contiene navegación y selector de idioma: datos personales
y registros siguen requiriendo sesión y permisos verificados por NestJS.

«Sedes y áreas» es el nombre de interfaz de organizational_units. Son partes
organizativas de la institución, no lecciones ni cursos. No se obliga a una
taxonomía o jerarquía. En evolución, la web pública podrá desplegarse aparte del
LMS; las rutas institucionales y el proxy /api/v1 deben quedar en el despliegue
de la institución. No hay dos artefactos ni perfiles de despliegue todavía.
ADR 0008 registra este límite; no se presenta la separación visual como una
frontera de seguridad o como distribución pública lista para descargar.

El movimiento institucional se limita al marco React y CSS: entrada de páginas,
paneles, filas y diálogos, respuestas al uso y un ciclo decorativo en Inicio.
useWorkspaceMotion lee una preferencia individual on/off de localStorage; no
es identidad ni autoridad, no se envía a la API ni se guarda en el tema compartido.
Render inicial estático, preferencia del sistema prioritaria y pausa al ocultar
la pestaña. El control y sus mensajes usan catálogos es/en. Sin motor de animación
ni listeners por fotograma; movimiento nunca retrasa retirada de datos privados.

El navegador usa /api/v1 bajo el origen web. Next.js encamina esas solicitudes
a la API; API_INTERNAL_URL es configuración del servidor.
Las operaciones privadas comprueban sesión, pertenencia y rol en la API.
Se exponen comprobaciones técnicas e identidad institucional pública. La creación
inicial de institución y administrador requiere una clave del instalador.
El acceso utiliza una cookie de sesión opaca, persistida en PostgreSQL.

## Liveness y readiness

GET /api/v1/health/live comprueba que el proceso API responde.
GET /api/v1/health/ready ejecuta SELECT 1 en PostgreSQL.
Devuelve 200 cuando responde la base de datos y 503 cuando no está disponible.
Las respuestas no se almacenan en caché.
Una respuesta fallida de la API no demuestra que PostgreSQL esté caído:
la interfaz muestra el estado de la base de datos como sin confirmar.

## Contexto institucional

Institution ya tiene UUID estable, nombre, código único y fecha en PostgreSQL.
installation_settings referencia la institución activa de esta instalación con
una clave foránea. La tabla institutions permite más de una fila; la asociación
de instalación es única. InstallationModule resuelve esa asociación en el servidor,
sin aceptar un identificador institucional arbitrario desde el navegador.
Un formulario web realiza el primer registro mediante un token del instalador.
La operación es atómica y se cierra tras configurar la institución; no hay edición
ni eliminación HTTP. GET devuelve identidad pública o institution: null si está vacía.
Un fallo de lectura devuelve 503, distinto de una institución sin configurar.
Los próximos datos institucionales y sus relaciones se acotarán a institution_id,
con restricciones referenciales. Para múltiples instituciones, evolucionar el
resolvedor con pertenencias autorizadas; ese aislamiento aún no está implementado.
Los usuarios y sus pertenencias institucionales ya son conceptos separados.
Los códigos académicos tendrán unicidad dentro de su institución cuando corresponda.

## Estructura académica

OrganizationModule crea, consulta y edita unidades (incluidos campus) con nombre, código
y tipo de texto libre. La ubicación opcional parent_id permite varias raíces y
niveles libres; no establece jerarquía obligatoria. Tipos administrables y archivo
se incorporarán mediante migraciones posteriores;
un tipo libre no concede permisos ni convierte una unidad en curso o programa.
organizational_units incluye institution_id y unicidad de código por institución.
Listado de 20 elementos con cursor UUID; cada detalle filtra institución e ID.
El filtro opcional parent=root|UUID devuelve solo hijos inmediatos. Sin filtro
conserva el listado plano anterior, utilizado por el selector paginado. Una FK
compuesta exige que padre e hijo pertenezcan a la misma institución. Trigger y
bloqueo asesor por institución impiden ciclos, incluidas escrituras SQL del rol
de ejecución; el servicio toma el bloqueo antes de bloquear filas. Cambios de
estructura serializados en esta primera implementación; revisar contención si
una instalación necesita muchas escrituras simultáneas. No hay límite de niveles
impuesto en el modelo, ni materialización de ancestros o cierre transitivo.
El contexto procede de la sesión autorizada, no de campos del navegador.
Crear revalida la sesión dentro de la transacción, usando su conexión, e inserta
un evento con actor, institución, unidad y fecha. Si falla el evento, se revierte
la unidad. La API tiene SELECT/INSERT de unidades, UPDATE limitado a las columnas
editables y metadatos de versión, e INSERT de eventos.
Los eventos tienen claves compuestas que rechazan relaciones entre instituciones.

Edición con PATCH /api/v1/organization/units/:id y permiso organization:update.
El cliente aporta nombre/código/tipo, ubicación opcional y la versión que abrió; no institución,
actor, fecha, ID nuevo o permisos. La transacción revalida sesión y permiso,
lee por institución e ID con FOR UPDATE y rechaza versiones obsoletas con 409.
Actualiza los campos, incrementa versión y registra before/after con actor del
servidor; si el evento falla, todo se revierte. IDs ajenos y desconocidos devuelven
el mismo 404. El propietario SQL conserva control; el historial no es inmutable
frente a él ni frente a acceso directo con las credenciales privilegiadas de API.
No se añaden permisos de notas por ser administrador. ADR 0009 registra alcance.

Como evolución prevista, incorporar tipos configurables, una jerarquía principal
validada y relaciones explícitas para afiliaciones adicionales.
Separar programa/carrera, asignatura del catálogo, oferta por período/paralelo,
grupos y espacio de enseñanza LMS. Evitar una jerarquía obligatoria para todos.
Permitir relaciones de asignaturas con programas y de programas con campus.

## Cursos y vista previa

CoursesModule crea, lista y consulta espacios de enseñanza independientes. Un
curso tiene UUID, institution_id, nombre, código único institucional, descripción
literal y fecha. No equivale a asignatura de catálogo, oferta académica, paralelo
o grupo. Esas relaciones serán explícitas y opcionales; no exigir un campus para
crear un espacio de enseñanza. ADR 0011 y docs/courses.md definen la evolución.

GET /api/v1/courses requiere course:read, devuelve hasta 20 y cursor UUID; GET
/:id filtra institución e ID. POST requiere course:create, origen y cabecera;
solo nombre/código/descripción. Revalida sesión dentro de la transacción y guarda
curso/evento con actor institucional del servidor; fallo de evento revierte curso.
La sexta migración concede SELECT/INSERT de cursos e INSERT de eventos; sin
UPDATE/DELETE ni lectura del historial por la API. Claves compuestas impiden
eventos que apunten al curso o actor de otra institución.

GET /:id/student-preview requiere course:preview y el mismo alcance de lectura.
Devuelve los datos del curso y view: student-preview; no cambia el rol de sesión.
La ruta /administracion/cursos/:id/vista-estudiante oculta controles de gestión
y avisa del uso de la cuenta administradora. CourseContent comparte lectura;
no concede acceso. Cuentas/matrículas reales exigirán su propia autorización.
Metadatos HTML genéricos y noindex, sin nombre privado de curso antes del acceso.
Datos solo tras lectura autorizada, sin caché; reconsulta al volver y limpia al
caducar. Textos es/en, contenido institucional literal, tokens del tema guardado.

## Idiomas del LMS

Acceso y administración tienen LocaleProvider inicializado desde cookie validada
o Accept-Language, con fallback español. Catálogos es/en con las mismas claves,
mensajes parametrizados y fechas Intl.DateTimeFormat. Preferencia de lectura
auluniva_language independiente de la cookie HttpOnly de autenticación; no es
autoridad para permisos. El cambio de idioma no remonta el formulario ni altera
contenido institucional. Componentes conservan errores como claves, no textos
traducidos a destiempo; códigos de API distinguen duplicado y versión obsoleta.

cookies()/headers() asíncronos hacen dinámicas /acceso y /administracion; las
rutas públicas siguen estáticas en español. Marco institucional lleva lang/dir
desde SSR; tras hidratar, ajusta atributos del documento, título y salto al
contenido, restaurando español al salir. Metadata institucional también se
localiza en servidor. No hay prefijos de URL, traducción de contenido del usuario
o textos legales multilingües todavía. docs/i18n.md detalla ampliación, plurales,
regiones, zonas horarias y RTL pendientes, sin prometer soporte ya verificado.

## Personalización

AppearanceModule guarda una configuración por institution_id y registra eventos
atómicos con actor. Esquema 1 y versión de edición separados; defaults sin fila
persistida tienen versión 0. GET público resuelve instalación y publica solo el
tema necesario para acceso; GET manage exige appearance:read y PATCH exige
appearance:update, sesión revalidada, origen y campos permitidos. El navegador
no elige institución. Bloqueo asesor por institución serializa incluso la primera
escritura; versión obsoleta devuelve 409. Auditoría fallida revierte todo.

AppearanceProvider recibe el tema desde API en SSR de acceso/administración y
proyecta tokens solo dentro del LMS. Una lectura fallida usa defaults con aviso,
sin fingir confirmación. La web pública permanece independiente de PostgreSQL.
Editor bilingüe previsualiza borrador local, cancela o guarda; salir descarta la
vista previa. Fontsource incluye ambas fuentes permitidas. No se admiten CSS,
HTML, URLs, fuentes externas, módulos o layouts arbitrarios. No hay Studio completo.
docs/appearance.md y ADR 0010 documentan ampliación, caché y varias instituciones.

Tokens de diseño en apps/web/src/styles/tokens.css.
Estilo «Apertura viva»: blanco dominante, grafito y cinabrio; volúmenes abiertos
superpuestos con profundidad SVG y perspectiva CSS.
Contrato visual completo en STYLE_NAME.md; marca aprobada en docs/brand.md.
BrandLink reutiliza auluniva.svg sin modificarlo en encabezado y pie; metadata
referencia simbolo.svg como icono de pestaña. Logo estático, no rasterizado.
Formas redondeadas y acogedoras, sin etiquetas pequeñas en mayúsculas encima
de títulos ni rayas decorativas en texto o tarjetas, por preferencia del responsable.
Bricolage Grotesque Variable para títulos y Hanken Grotesk Variable para lectura
y controles. Paquetes Fontsource Variable 5.3.0, sin fuentes serif permanentes.
Las fuentes se sirven desde la aplicación mediante paquetes Fontsource (OFL-1.1),
sin solicitudes del navegador a proveedores externos de tipografía.
CustomizationAccent comunica la personalización con una única frase decorativa.
Un ciclo CSS continuo de 36 segundos transforma geometría, colores y tipografías,
con etapas cuadrada, gooey, glass, papel, relieve suave y contraste expresivo.
Las tres variaciones añadidas usan textura de puntos, sombras suaves y color intenso;
no hay rayas decorativas. El efecto gooey usa un filtro
SVG local y glass usa backdrop-filter. No hay maqueta de aula ni selector de temas.
El acento no define presets institucionales, configuraciones persistidas ni contratos
del futuro Studio. Se retiraron el componente anterior y su catálogo de presets.
El control Pausar/Reanudar conserva el punto exacto del ciclo. La pestaña oculta
pausa las animaciones y movimiento reducido presenta una composición estática.
La frase accesible existe una sola vez; las capas decorativas se ocultan a lectores
de pantalla y no generan anuncios repetitivos.
Valores predeterminados del núcleo separados de futuras configuraciones institucionales.
Las configuraciones de Studio serán versionadas, validadas y basadas en
componentes registrados. Apariencia y autorización permanecerán separadas.

## Presentación y distribución

ADR 0004 separa la portada pública del registro institucional en /instalacion.
Por ahora comparten apps/web; no se introduce otro despliegue ni otra aplicación.
La portada, /documentacion y /descargar no consultan la API ni requieren PostgreSQL.
Sus páginas son Server Components, con una frontera cliente pequeña para controlar
movimiento. SiteHeader y SiteFooter comparten navegación real. La guía TXT es un
recurso estático público; no es una release del LMS. No hay repositorio público.
El material original adopta GPL-3.0-or-later, documentada en docs/licensing.md.
/terminos, /privacidad y /licencia son páginas estáticas sin consulta a la API.
LegalDocument comparte lectura e índices; SiteFooter permite llegar a cada texto.
La política informativa no registra consentimiento ni modifica autorización.
Términos y Privacidad llevan noindex hasta revisar el operador y su despliegue.

IdentitySculpture es un Server Component decorativo reutilizable, sin estado ni
biblioteca 3D. Sus trazados tienen identificadores distintos por variante para evitar
colisiones de gradientes. CSS con view timelines controla el despliegue de los
volúmenes, como mejora progresiva. En móvil los SVG conservan su proporción.
No hay captura del scroll ni listeners de scroll que actualicen React por fotograma.
MotionFrame controla movimiento global, preferencia reducida y visibilidad.
Los componentes de instalación y sus contratos API se conservan en la ruta nueva.
Una futura web pública separada puede reutilizar la presentación sin exponer
formularios de una instancia. Esta separación de rutas no constituye autenticación.

## Límites de módulos

InstallationModule implementa lectura y primer registro institucional.
IdentityModule implementa primera cuenta, inicio, lectura y cierre de sesión.
CoursesModule implementa cursos y su vista previa de lectura.
Enrollments, files, assignments, grades,
settings y audit se agregarán al implementar sus recorridos completos.
Cada módulo será responsable de sus consultas y operaciones públicas.
Se usarán transacciones en operaciones que requieran consistencia.
No se crean carpetas ni servicios vacíos para esos módulos en este incremento.

## Persistencia

Pool pg con tiempos máximos de conexión/consulta y cierre al detener la API.
Las aplicaciones Node.js se ejecutan en el host; PostgreSQL se ejecuta en Docker.
El volumen de PostgreSQL 18 se monta en /var/lib/postgresql.
El propietario de desarrollo y el rol de ejecución de la API son distintos.
El puerto de PostgreSQL en el host es configurable y usa 5433 por defecto;
5432 ya estaba ocupado por otro PostgreSQL en este equipo.
NestJS 12 se ejecuta con módulos ESM y TypeScript NodeNext.
pnpm selecciona Node.js 24.21.0 para el proyecto sin cambiar la instalación global.
node-pg-migrate 9.0.0 ejecuta migraciones versionadas en una transacción, con bloqueo
y registro en schema_migrations. El propietario usa .env.migration separado de la
API; esta conserva permisos limitados: SELECT/INSERT en institución, usuarios y
pertenencias; UPDATE únicamente de administrator_user_id en installation_settings;
SELECT/INSERT/DELETE en sesiones y operaciones de contadores de intentos.
No puede modificar institution_id, contraseñas, roles ni crear tablas.
En apariencia dispone de SELECT/INSERT del tema y UPDATE solo de sus opciones,
versión y fecha; INSERT de eventos sin SELECT/UPDATE/DELETE. El contrato compartido
impide proyectar CSS o fuentes arbitrarias desde la configuración.
Las migraciones no se ejecutan durante el arranque API ni dependen de un volumen vacío.

## Cuentas y sesiones

ADR 0005 documenta el recorrido y las decisiones. Users conserva identidad personal
y credenciales; institution_memberships relaciona usuario, institución y rol.
Installation_settings identifica al primer administrador con una clave foránea
compuesta que exige su pertenencia. Registro cerrado mediante transacción y el
mismo bloqueo asesor que el registro institucional; no hay registro público.

Sessions relaciona token_hash, institución, usuario y caducidad absoluta de ocho
horas. La consulta privada exige pertenencia, rol administrador e institución
activa; el navegador no elige institution_id. El token aleatorio solo viaja en
cookie HttpOnly, SameSite=Lax, Path=/; producción añade Secure y prefijo \_\_Host-.
No hay JWT, token en localStorage ni sesiones en memoria del proceso.

POST de identidad exige Origin igual a WEB_ORIGIN y cabecera de cliente propia;
no se habilita CORS. El primer administrador además exige SETUP_TOKEN.
Scrypt asíncrono con sal aleatoria y formato versionado guarda la contraseña.
PostgreSQL cuenta intentos por correo e IP; incluso cuentas inexistentes pasan
por una derivación equivalente. IP reenviada no se acepta como confiable.

Rutas web: /instalacion, /acceso y /administracion. AccountAccess gestiona consulta,
formularios, confirmación y mensajes; identity-client valida respuestas y tiempos.
La página HTML de administración es una envoltura pública sin datos personales:
GET identity/session entrega los datos solo tras autorización real en NestJS.
La interfaz relee al volver a la pestaña y retira los datos al caducar la sesión;
cada nueva operación académica deberá comprobar autorización también en la API.

Para varias instituciones, conservar usuario y pertenencias, sustituir la
asociación singleton por un resolvedor de contexto autorizado y comprobar ese
alcance en cada operación. Email es globalmente único hoy; revisar esta elección
si se incorporan directorios institucionales independientes. El modelo actual
prepara la evolución, pero no implementa selección de institución ni multitenancy.

## Evolución

### Base compartida de Apariencia (incremento 10)

El responsable prioriza ahora Apariencia. Contrato 2 en packages/appearance:
color, títulos, formas, canvas y spacing; validación y proyección de tokens iguales
en web/API. La octava migración conserva ajustes/revisión/fecha del contrato 1,
añade mist/comfortable y mantiene el historial sin reescribirlo. PATCH anterior
que omite los dos nuevos campos conserva los valores vigentes bajo el bloqueo.
Desplegar web/API juntas después de migrar; el cliente actual requiere esquema 2.

workspace-controls.css centraliza botones, campos, radios, diálogos, ruta y densidad;
workspace.css compone pantallas y workspace-motion.css contiene movimiento. Las
muestras usan la misma proyección. ChoiceField y LocationPath son componentes
React compartidos; los destinos paginados conservan select nativo y datos acotados.
Preferencias agrupa idioma y movimiento individuales en dialog modal: no amplía
permisos ni guarda configuración institucional. ADR 0013 define el alcance.
Editor de CSS, bloques, borradores persistentes/publicación y delegación siguen
pendientes; una institución por instalación permanece igual.

### Estructura y permisos

Mover añade organization:reparent a organization:update; solo el administrador
actual tiene ambos. Cambiar de padre conserva UUID, descendientes y referencias,
incrementa versión y audita parentId anterior/nuevo. Omitir parentId conserva la
ubicación para clientes anteriores. Crear sin ubicación añade una raíz. No hay
autorización heredada por pertenecer a una rama: cuentas y asignaciones delegadas
necesitan el siguiente incremento y su matriz negativa. ADR 0012 y la guía de
Organización definen cargo, categoría y alcance como conceptos distintos.

ADR 0007 y docs/security.md documentan una guardia global: una ruta sin política
explícita se rechaza. Las excepciones públicas se anotan por método; conservan sus
controles de clave/origen. session:read, organization:read, organization:create y organization:update
son permisos explícitos del administrador, junto a appearance:read y appearance:update;
course:read, course:create y course:preview se habilitan específicamente para este recorrido;
no hay un permiso comodín para futuras
notas. La API valida la sesión en cada operación y el alcance en cada consulta.
La web añade prohibición de iframes, objetos y cambio de base mediante CSP parcial;
no se presenta como protección completa de scripts ni sustituye autorización.

OpenAPI y cliente generado quedan para ampliar contratos académicos; estas
operaciones usan tipos y validación explícitos sin una dependencia adicional.
Trabajadores, almacenamiento de archivos y colas se incorporarán cuando exista
una operación real que los requiera.
CI y pruebas de navegador quedan pendientes para revisión posterior.

### Responsabilidades por área (incremento 11)

ADR 0014 sustituye el estado pendiente de cuentas por sector descrito arriba.
ResponsibilitiesModule gestiona invitaciones y asignaciones del administrador;
Identity devuelve rol, permisos y alcances vivos; Organization filtra objetos con
CTE recursiva y redacción del padre externo. Responsables solo consultan/editan/
crean áreas según asignación. La sesión, no el cliente, determina institución y
actor. Función SQL de activación, historial atómico y bloqueo institucional común.
La interfaz consume el contrato y limita navegación; no actúa como frontera de
seguridad. La novena migración mantiene el acceso del administrador existente.
Gestión de docentes, plantillas, delegación, cursos por área y notas siguen pendientes.

### Directorio docente por área (incremento 12)

ADR 0015 incorpora TeachersModule y registros persistentes independientes de users.
teacher:read/manage se conceden explícitamente en responsabilidades y usan la CTE
de alcance existente. Misma revalidación bajo bloqueo institucional, revocación y
protección de movimientos. Listado paginado por área exacta; edición versionada,
sin traslado. Teachers y eventos tienen FK institucionales compuestas y privilegios
limitados; historial atómico sin duplicar nombre/correo. Migración 10 conserva las
responsabilidades previas sin ampliar permisos.

La UI aparece al abrir un área autorizada y comparte tokens/controles/movimiento.
No hay sesión docente: futuro vínculo verificado identidad/adscripción conservará
el UUID del registro y admitirá múltiples áreas. No inferir identidad de contacto
ni privilegios de categoría. Acceso docente y cursos requieren política propia;
delegación y multitenancy siguen pendientes. Guía en docs/teachers.md.

### Catálogo de asignaturas (incremento 13)

SubjectsModule separa definición académica de courses y teachers. Migración 11:
subjects y subject_events, UUID estable, ámbito institucional, código único,
versión, estado y eventos atómicos. FK compuestas impiden historial cruzado.
Permisos subject:read/create/update solo para administrador, revalidados tras el
bloqueo institucional común. No se añaden capacidades a responsabilidades.
Validación de texto/código reutiliza funciones puras de courses, sin vínculo de
persistencia ni ciclo entre módulos. UI consume contrato por proxy Next y es/en.

ADR 0016 documenta planes opcionales y versionados, ofertas por periodo/grupo,
vínculos docentes verificados y horarios futuros. No imponer una cadena
campus/facultad/carrera. Cursos existentes mantienen ID y funcionamiento;
no se vinculan aún. Multitenancy requiere resolución autorizada de contexto y
pruebas de aislamiento; institution_id por sí solo no lo implementa.

### Redirección del acceso caducado (corrección 13a)

InstitutionalShell centraliza entrada privada, vencimiento y 401 confirmado.
Mientras consulta o redirige retira los hijos privados. Los clientes privados
notifican session-expired; login/instalación/páginas públicas no lo hacen.
Un 403 o fallo de red/servicio mantiene su tratamiento de error, sin expulsión.
Al volver a la pestaña se revalida; el temporizador usa expiresAt del servidor.

/acceso recibe returnTo, validado contra páginas privadas conocidas en servidor
y de nuevo antes de router.replace después de entrar. No acepta URLs externas,
queries, fragmentos, escapes o rutas desconocidas. Solo conserva pathname, nunca
credenciales o contenido del formulario. Reautenticar vuelve a la página, no
restaura borradores. Esto mejora navegación; Nest sigue autorizando cada operación.

### Periodos y grupos (incremento 14)

AcademicsModule separa academic_periods y teaching_groups del catálogo y courses.
Asignatura obligatoria, periodo/curso opcionales; varios grupos pueden compartir
curso sin duplicarlo. Fechas DATE localizadas sin desplazamiento de día. Contexto
de asignatura/periodo fijo y curso vinculado una sola vez. Versiones y eventos
atómicos; ámbito/FKs compuestas, permisos explícitos solo de administración,
relectura de sesión tras bloqueo común y privilegios SQL limitados. Búsqueda de
referencias parametrizada y paginada. UI por proxy, es/en, tokens compartidos y
retorno de login seguro. Guía docs/academics.md, decisión ADR 0017.

No autoasignación, matrícula o acceso docente/estudiantil. Compartir curso precisa
política de visibilidad antes de usuarios/matrículas reales. Cursos independientes
siguen operativos. Multitenancy y delegación de planificación pendientes.

### Identidades docentes y concesiones por curso (incremento15)

TeachingModule separa teaching_accounts, teaching_invitations, teaching_grants y
teaching_events del directorio. FK institucionales, activación estrecha, cuenta
nueva con pertenencia staff pendiente y vínculo explícito. Identidad une capacidades
para navegación; curso filtra objeto en servidor antes de paginar y revalida tras
bloqueo común, también en lectura. Estado del perfil/cuenta/concesión condiciona
permiso vivo. Revocación de último acceso retira sesión; conservar restantes.

Curso tiene version/updated_at y PATCH de nombre/descripcion, sin cambiar código.
Evento anterior/nuevo en transacción. Curso compartido se edita como contenido
común; no otorga permisos por existir un grupo. Grupos/docentes específicos futuros.
Guía teaching-access.md, permissions.md y ADR0018. Roles por plantilla/delegación
requieren capacidades registradas y límites verificables, aún pendientes.
Una institución; no multitenancy o concesiones basadas en apariencia.

### Anuncios (incremento16)

AnnouncementsModule importa CoursesModule y usa withCourseAccess para autorizar
curso/acción dentro de la misma transacción y bloqueo institucional. Capacidad
announcement:manage separada de presentación, explícita por concesión. Migración14:
course_announcements y announcement_events con relaciones institucionales, estado,
versión, texto y privilegios limitados. Concesiones previas sin ampliación.
Filtrado antes de paginar; lectores y preview solo publicados, gestores incluyen
archivados. Fecha/id ordenan creación descendente. Sin autor/correo en respuestas.
Evento conserva actor/campos cambiados/estado/versiones, sin repetir contenido.
CourseAnnouncements se reutiliza en CourseContent; controles y tema existentes,
es/en, React representa texto literal. API no ejecuta estilo ni decide acceso por
interfaz. Curso compartido conserva contenido común; grupos/alumnado requieren
política posterior. Guía announcements.md y ADR0019.

### Tareas (incremento17)

AssignmentsModule reutiliza withCourseAccess de CoursesModule. Capacidad
assignment:manage explícita por curso, independiente de presentación/anuncios.
Migración15 crea course_assignments y assignment_events con FKs institucionales,
versión, estado draft/published/archived y due_date DATE opcional; no toca permisos
previos. Lectura filtra publicados antes de paginar20 salvo gestión autorizada.
Eventos y escritura atómicos, sin duplicar instrucciones; SQL limitado y sesión
revalidada tras bloqueo. Curso compartido conserva tareas comunes.
CourseAssignments se reutiliza en CourseContent y emplea el mismo sistema visual
de anuncios. Fechas es/en mantienen el día en cualquier zona del navegador.
No fecha/hora de cierre, entregas, matrículas o calificaciones. Antes de añadirlas,
definir zona institucional, separación por grupo y políticas de cambios/publicación.
Guía assignments.md y ADR0020. Una institución; sin multitenancy completo.

### Estudiantes y matrículas (incremento18)

StudentsModule separa student_accounts/student_invitations/course_enrollments/
student_events. Pertenencia student explícita, usuario nuevo por invitación; no
asociar identidades existentes por correo. Activación estrecha72h/consumo único,
hash y función SECURITY DEFINER sin ejecución pública ni cambio de clave activa.
Administración configura student:read/manage, nunca delegados por cargo/área.

Una cuenta activa y activada accede incluso sin matrículas, con estado vacío.
Course:read de sesión permite solicitar lista, pero cada objeto exige matrícula
activa y cuenta activa; filtros antes de páginas20 y revalidación tras bloqueo.
No course:preview/update o autoridad sobre anuncios/tareas. Suspender matrícula
retira solo ese curso; suspender cuenta elimina sesiones. Restaurar conserva
matrículas y no revive sesiones. Eventos y escrituras atómicos, contexto inmutable.

/aula, /aula/cursos/:id y activar-estudiante reutilizan componentes y tema. Login
resuelve destino por rol con allowlist; Shell evita montar espacio de administración
para estudiante. API mantiene autorización por objeto aunque se ignore la interfaz.
Docentes tampoco acceden al directorio estudiantil todavía. No doble rol en una
cuenta, enlace a identidad previa o autoinscripción. Antes de grupos privados,
entregas y notas, añadir ámbito propio: matrícula actual es al curso común y no
atribuye grupo/horario. Una institución; FKs preparadas, no multitenancy completo.
Guía students.md y ADR0021.

### Aula modular y unidades (incremento19)

CourseStructureModule importa CoursesModule y reutiliza withCourseAccess. Capacidad
course:structure por curso, separada de presentación/anuncios/tareas. Migración17
crea course_layouts/course_units/course_structure_events; no amplía grants existentes.
Registro, defaults y validación de documento esquema1 compartidos en subruta pura
@auluniva/appearance/course-layout; no cambia contrato de tema2. Layout GET sin registro
usará defaults/versión0, sin escribir. Composición no determina confidencialidad.

Unidades tienen UUID, texto, estado, posición, versiones y contexto institucional;
lectura filtra publicados antes de página20/cursor visible. Mover intercambia vecinas
y versiona ambas con unicidad diferida en transacción. Eventos atómicos sin repetir
contenido/labels y SQL limitado. Revalida sesión/objeto tras bloqueo institucional.
CourseWorkspace carga documento/editor/preview; CourseContent monta solo módulo activo
y mantiene paneles ARIA inactivos vacíos. Preview de organización es lectura, no
escritura de contenido. Controles/tokens/movimiento compartidos y es/en. Guía
course-structure.md/ADR0022: vínculos de actividades/campos/grupos/CSS requieren
políticas propias; una institución, sin multitenancy completo.

## Tareas en unidades: incremento20

AssignmentModule incorpora vínculo nullable con course_units y FK compuesta por
institución/curso. Lectura aplica publicación tarea/contenedor antes de página y
cursor; general y filtrado comparten política. Cambiar vínculo exige
assignment:manage, no course:structure; metadatos privados mínimos para selector
con capacidad de tareas, sin conceder contenido privado de unidades. Evento
atómico/versiones/bloqueo/revalidación conservados. PATCH omitido preserva vínculo.
CourseAssignments se reutiliza dentro de unidad abierta; solo un módulo montado,
IDs locales, selector paginado/colapsable y controles/tokens/es-en. Migración18
sin nuevos grants. Referencia Moodle en moodle-reference.md; ADR0023 y guía
assignment-units.md. Sin entregas/grupos privados/notas/CSS o multitenancy completo.

Revisión20a: access de InstitutionalShell usa encabezado compacto sin aside;
Acceso comparte preferencias/tema y presenta AccessWelcome decorativo. AccountAccess
conserva submit/validación/autocomplete/returnTo; en login reconsulta solo aparece
ante error. Activación usa contenido único centrado. No nuevas rutas o cambios de
sesión/SQL/permisos; barra autenticada intacta. ADR0008/STYLE2.25 y entrega20a.

Revisión20b: WorkspaceTabs centraliza navegación de planificación/aula (IDs/ARIA/
teclado/montaje activo); ChoiceField conserva selección de ajustes. ApertureArtwork
se reutiliza en acceso, cabeceras e Inicio. workspace-controls para reglas de UI,
workspace-motion para movimiento, tokens de tema persistente intactos. Sin nuevas
rutas/permisos/migraciones. Studio se propone en studio-roadmap.md, sin iniciarlo.

## Auluniva Studio: incremento21

Apariencia evoluciona a editor visual institucional sobre el contrato de tema2.
Migración19 agrega un borrador compartido por institución, revisiones de publicación
y eventos de borrador. Contadores separados y base de publicación; operaciones bajo
bloqueo y revalidación, sin nuevas concesiones de roles. La publicación reutiliza la
escritura anterior e incluye revisión/eventos/vaciado del borrador atómicamente.
PATCH anterior conserva compatibilidad y registra historial; un borrador anterior
queda obsoleto hasta revisión explícita. GET público solo devuelve el publicado.

StudioPreview usa iframe con viewport real y comunicación validada origen/emisor/
contrato, renderizando AccessWelcome/LoginCard de la app. El formulario de acceso
real conserva autenticación; el del lienzo es inerte/sin envío. Solo la ruta pública
/vista-previa/apariencia admite encuadre del mismo origen. No previews de datos
privados, CSS/JS arbitrario ni frontera de aislamiento para futuros estilos libres.
Guía/inventario en deliveries/21-studio-foundation.md; ADR0024 registra decisiones.

## Elementos del acceso: incremento22

El tema mantiene esquema2 y proyección de cinco ajustes. accessPage es una extensión
pública opcional con esquema1, dos elementos registrados y textos/styles separados.
StudioSettings compartido añade el documento al borrador para preservar/publicar/
recuperar toda su configuración. API valida forma/campos/idiomas/contraste; migración20
agrega access_page nullable sin reescribir borrador o snapshots previos.
Clientes anteriores conservan contenido por omisión; recuperar un snapshot sin
contenido prepara la herencia original. No columnas por idioma ni fuente ejecutable.
AccessWelcome/LoginCard/AccountAccess reutilizan useAccessCopy para publicado/lienzo.
Texto React literal, estilos tipados y selección con alternativa de teclado.
Más idiomas requieren adaptador de esquema para completar locales nuevos en null.
ADR0025 y entrega22 documentan alcance, permisos anteriores y pruebas.

## Composición del acceso: incremento24

Registro compartido access-composition valida distribución, permutación de bloques
principales, partes de bienvenida y textos adicionales tipados. AccessPage conserva
esquema1 con composition opcional y adaptación en memoria; tema2, SQL y permisos
siguen iguales. AccessLayout aplica el orden al DOM real en acceso/lienzo; los
componentes eligen h1/h2 según el bloque inicial y mantienen autenticación intacta.
ReorderList reutilizable ofrece movimiento local con botones/foco/anuncio y arrastre
complementario; AccessCompositionEditor compone ese control con tokens, es/en y
publicación existente. No composición arbitraria o autorización por presentación.
ADR0026 y entrega24 documentan compatibilidad, límites y pruebas.

## Material y espacios del acceso: incremento25

Registro compartido access-surface valida cuatro opciones y define opacidad/fondo
conservador de contraste de cristal. AccessPage incorpora surface opcional con
adaptación en memoria, sin SQL/migraciones o nuevos grants. AccessLayout proyecta
solo atributos registrados y un token confiable compartido entre acceso y lienzo.
AccessSurfaceEditor usa controles comunes/es-en y la publicación completa existente.
Tema2 y composición se preservan por separado; recuperar incluye todos los campos.
ADR0027/entrega25 registran compatibilidad, reglas móviles y límites reales.

## Integrantes de grupos: incremento29

AcademicsModule conserva la pertenencia TeachingGroupMembers por institución,
grupo y cuenta estudiantil, con versión, estado y eventos atómicos. No modifica
CourseEnrollments: grupos pueden compartir curso y estudiantes pueden figurar en
varios grupos. Agregar no matricula; retirar no revoca una matrícula independiente.
La lista administrativa proyecta acceso actual al curso sin concederlo.
Capacidades group:members:read/manage, FKs compuestas, SQL limitado y revalidación
tras bloqueo institucional. ADR0031 y entrega29 detallan límites y pruebas.

## Matrícula revisada desde grupos: incremento30

GroupMembersService admite confirmar una creación/restauración de CourseEnrollment
individual a partir de grupo, pertenencia, curso y versiones revisadas. No vínculo
implícito de acceso por pertenecer. Exige las capacidades group:enrollment:manage,
group:members:manage y student:manage, sesión revalidada y bloqueo exclusivo común.
StudentsService comparte operaciones internas de persistencia/eventos dentro de la
transacción autorizada del llamador. Eventos conservan source groupId/memberId;
sin migraciones o privilegios SQL adicionales. ADR0032 detalla contrato y evolución.
