# Historial de Auluniva

Contenido íntegro del README anterior, reorganizado del incremento más nuevo al más antiguo.
Las limitaciones describen cada etapa histórica; no el producto actual. Los comandos de
la referencia original se ejecutaban desde la raíz. Los enlaces Markdown se ajustaron
al traslado a docs/. No se descartó ningún fragmento.

Origen: main 28f5a51. SHA-256 del README original con finales CRLF de Windows: `6ebb6ba98c86886ff5f859729ae84977cea1893dbe2af290f30601ca0b5511d4`.

Incremento36: calificación de entregas finales de 0 a 100, visible en el recibo
propio. Permiso docente explícito por curso y correcciones versionadas con motivo,
autor y fecha. Guía e inventario: docs/deliveries/36-submission-grades.md y ADR0039.

Incremento35: plazos opcionales de tareas con fecha, hora y zona explícita, margen
para atrasos y cierre automático. Recibos conservan sus plazos y clasificación;
fechas anteriores sin horario no se reinterpretan. Agenda muestra el próximo
límite o cierre. Guía e inventario: docs/deliveries/35-assignment-schedules.md;
ADR0038. Revisión manual diferida a petición del responsable. Next16.4.1 y parches
de body-parser/multer/qs aplicados; no nuevas notas, archivos o intentos.

Las entradas siguientes describen entregas anteriores y sus límites en esa fecha.

Incremento34: cierre y reapertura manual de respuestas por tarea. Cerrar impide
nuevos guardados/envíos, conserva borradores y recibos, y permite seguir revisando
entregas/devoluciones. Solo gestores de tareas del curso; no altera concesiones.
Guía e inventario: docs/deliveries/34-manual-response-reception.md; ADR0037.
Revisión manual diferida a petición del responsable; comprobaciones automáticas
ejecutadas. Fechas orientativas, sin cierre horario, notas o reenvíos nuevos.

Incremento33: devolución escrita por entrega recibida, con autor y fecha. Publicar
exige un permiso adicional por curso; consultar entregas no lo concede. Estudiante
lee la devolución junto al recibo, sin alterar su respuesta original. Sin notas,
adjuntos, edición o segunda devolución todavía. Guía e inventario:
docs/deliveries/33-written-feedback.md; decisión ADR0036. Para revisión humana.

Incremento32: respuestas escritas reales en tareas publicadas. El estudiante
matriculado guarda un borrador privado y lo envía definitivamente; recibe un
recibo persistente. Administración y docentes con permiso explícito por curso
consultan solo respuestas enviadas. Fechas orientativas, sin cierre por hora.
Guía de prueba e inventario: docs/deliveries/32-written-responses.md.
Modelo y límites: docs/submissions.md; decisión ADR0035. Pendiente revisión humana.
Sin adjuntos, notas o reenvíos todavía. Conserva lectura31 y Studio existentes.
La maqueta30f permanece independiente como referencia visual.

Refinamiento 30f de la maqueta de clase: apertura cinabrio/fotografía, navegación
por ubicación de lectura y actividades con mayor jerarquía. Revisada en navegador
y tamaños móviles; sigue separada del aula real. Guía: docs/deliveries/30f-student-class-refinement.md.

Propuesta visual 30e: maqueta HTML de una clase como estudiante, con fotografías,
lectura, práctica y borrador de tarea solo en memoria. Disponible en el servidor
local de maquetas, separada del LMS real; pendiente de revisión visual humana.
Arranque, pruebas y archivos: docs/deliveries/30e-student-class-mockup.md.

Revisión visual30d: Asignaturas adopta la lista editorial compartida, estado y
actualización separados, y descripción extensa desplegable sin recortar contenido.
Guía: docs/deliveries/30d-editorial-subjects.md. Tema y operaciones conservados.

Revisión visual30c: Periodos y grupos comparte la base editorial de Integrantes.
Listas abiertas, relaciones académicas explícitas y acciones agrupadas, con
estilos compartidos en workspace-records.css. Guía: docs/deliveries/30c-editorial-planning.md.

Revisión visual30b: primera integración de Apertura editorial en Integrantes;
personas sin avatares decorativos, estados sin cápsulas, curso con contraste y
diálogos simplificados. Conserva tema y acciones reales; resto del marco pendiente.
Guía vigente de esta revisión: docs/deliveries/30b-editorial-members.md.

Revisión visual30a: dos propuestas HTML de Integrantes para comparar antes de
integrar. Reglas de diseño base actualizadas en STYLE_NAME.md2.39; no se publica
un tema nuevo ni se cambia la interfaz institucional. Arranque y revisión:
docs/deliveries/30a-design-directions.md.

Estado actual: incremento30, matrícula individual revisada desde Integrantes.
Guía vigente: docs/deliveries/30-group-enrollment.md y ADR0032.
La pertenencia del grupo conserva su independencia respecto a la matrícula.
Conserva el inicio28, Studio27 y las matrículas existentes.

Revisión visual29a: integrantes compactos, contexto de curso y estados separados,
en Apertura viva2.37; guía en docs/deliveries/29a-members-visual-refinement.md.

Revisión visual28a: controles del mockup, panel sin desbordamiento y movimiento
en Apertura viva2.35; guía en docs/deliveries/28a-home-visual-refinement.md.
Inicio institucional: docs/deliveries/28-personal-home.md y ADR0030.
Las etapas siguientes describen cómo se llegó a esta base. La decisión actual
está en docs/decisions/0032-reviewed-group-enrollment.md.

## Incremento22: edición de elementos en Studio

Apariencia → Bienvenida/Tarjeta de entrada permite editar textos en es/en y el
estilo propio de cada título. Vista en vivo, herencia original con campo vacío y
fuente del tema opcional; borrador/publicación/historial conservan ambos elementos.
Restablecer uno conserva el otro. No afecta cursos ni la portada del proyecto.

Migración20 conserva tema, borradores e historial; sin dependencias nuevas.
Prueba pnpm.cmd test:appearance y pnpm.cmd test:studio-preview (web3000 activa).
En otra copia, detener desarrollo, pnpm.cmd db:migrate y pnpm.cmd dev.
Guía e inventario en [entrega22](deliveries/22-studio-access-elements.md), ADR0025.
Revisar esta entrega antes de incorporar composición, arrastre o CSS avanzado.

## Incremento21: primera base de Studio

Administración → Apariencia abre Auluniva Studio. Seleccionar Color, Tipografía o
Superficies en panel/lienzo; vista del acceso con componentes reales en escritorio
y móvil. Guardar borrador permite retomarlo sin cambiar el LMS. Publicar aplica el
estilo con historial; Recuperar prepara una versión anterior y Publicar crea otra.
El borrador es institucional compartido, con versiones/conflictos y permisos previos.

Migración19 conserva el tema previo; sin nuevas dependencias. En otra copia detener
desarrollo, pnpm.cmd db:migrate y pnpm.cmd dev. Pruebas: test:appearance y
test:studio-preview (esta última requiere web3000). Guía, límites e inventario
por archivo en [entrega21](deliveries/21-studio-foundation.md); ADR0024.
No CSS libre, glass/gooey, nuevas fuentes o movimiento de bloques todavía. Revisar
esta base antes de continuar con composición o código de configuración.

## Incremento20: tareas dentro de unidades

Ver tareas en una unidad permite leer y, con assignment:manage, crear/editar allí.
Elegir unidad cambia ubicación sin duplicar; Sin unidad conserva la lista general.
La lectura exige tarea y unidad publicadas, también en Tareas; borrar no existe.
Gestores de tareas eligen con metadatos privados mínimos, sin editar unidades.
Migración18 conserva registros anteriores sin unidad y permisos existentes.
Pruebas: pnpm.cmd test:assignments (25 casos). Sin dependencias nuevas.
Guía docs/assignment-units.md, ADR0023 e inventario de entrega20. Comparación
con documentación oficial y prioridades en docs/moodle-reference.md. Revisar
este incremento antes de empezar entregas, notas o ampliar Studio.

Revisión20a: entrada institucional sin barra lateral vacía, bienvenida visual y
formulario adaptable; conserva autenticación y retorno a página solicitada.
Apertura viva2.25 y [entrega20a](deliveries/20a-institutional-access.md).

Revisión20b: Apertura viva2.26 recupera continuidad visual del LMS y pestañas
compartidas en planificación/aula. Tema/cuentas/datos conservados; sin dependencias
o migraciones nuevas. Guía e inventario en entrega20b. Primer alcance de Studio
propuesto en docs/studio-roadmap.md; revisar este ajuste antes de implementarlo.

## Incremento19: aula modular y unidades de aprendizaje

El curso tiene secciones navegables, nombres/orden/visibilidad guardados y unidades
como lista/tarjetas. Unidades reales de texto con borrador/publicada/archivada y
orden versionado; lectura solo publicadas. course:structure independiente por curso,
sin ampliación docente automática. Personalizar aula tiene preview/cancelación y
guarda composición; ocultar sección no cambia permisos de API. No campos libres,
CSS, adjuntos, actividades vinculadas, notas o asistencia todavía. Migración17,
pnpm.cmd test:course-structure, [guía](course-structure.md), ADR0022 e
[inventario de entrega19](deliveries/19-modular-classroom.md). Sin dependencias
nuevas. Revisar este incremento antes del siguiente.

## Incremento18: cuentas estudiantiles y matrículas

Administración → Estudiantes invita cuentas nuevas con enlace privado; cada curso
permite matricular y suspender matrícula sin borrar. Cuenta activada entra en /aula,
con Inicio y Mis cursos; solo lee publicados de cursos matriculados. Suspender
cuenta elimina sesiones; restaurar conserva matrículas y requiere nueva entrada.
Sin autoinscripción, correo automático, grupos privados, entregas o notas.
Migración16, pnpm.cmd test:students, [guía](students.md), ADR0021 e
[inventario de entrega18](deliveries/18-students-and-enrollments.md).
Una institución, permisos previos conservados y ninguna concesión docente nueva.
Sin dependencias nuevas. Revisar este incremento antes del siguiente.

## Incremento17: tareas de cursos

El curso admite tareas con título, instrucciones y fecha de calendario opcional.
Se guardan como borrador, se publican o se archivan sin borrar; la lectura muestra
solo publicadas. Gestionar tareas requiere assignment:manage concedido expresamente
por curso, independiente de presentación y anuncios. No hay entregas ni notas aún.
Migración15, pnpm.cmd test:assignments y pnpm.cmd test:assignment-dates.
[Guía](assignments.md), ADR0020 e [inventario de entrega17](deliveries/17-course-assignments.md).
Sin dependencias nuevas. Revisar y probar esta etapa antes de la siguiente.

## Incremento16: anuncios de cursos

En el curso puedes publicar, editar y archivar anuncios de texto simple.
Los docentes necesitan Publicar, editar y archivar anuncios concedido expresamente
en ese curso; editar presentación no lo incluye. La vista estudiante muestra solo
publicados. Cursos compartidos comparten anuncios, sin correo ni matrícula real.
Migración14, pnpm.cmd test:announcements, [guía](announcements.md),
ADR0019 e [inventario de entrega16](deliveries/16-course-announcements.md).
Sin dependencias nuevas; revisar este incremento antes de tareas o Studio.

## Incremento15: cuentas docentes y permisos por curso

La administración invita una cuenta docente desde su registro en Sedes y áreas.
En cada curso puede conceder consulta y, opcionalmente, edición de presentación.
El docente ve solo sus cursos. Desactivar asignación/cuenta/registro retira acceso
sin borrar historia, con revalidación y versiones. No concede administración.
Migración13, pnpm.cmd test:teaching, [guía](teaching-access.md),
[permisos y evolución](permissions.md) y [entrega15](deliveries/15-teaching-access.md).
Sin dependencias nuevas. Roles completos, delegación, actividades y fotos pendientes.

## Incremento 14: periodos y grupos

En /administracion/planificacion, la administración crea periodos y grupos de
asignaturas, con periodo y curso existente opcionales. Edición versionada e
inactivación sin borrar; no concede acceso ni asigna docentes o estudiantes.
Migración 12, pnpm.cmd test:academics, [guía](academics.md), ADR 0017 e
[inventario de entrega 14](deliveries/14-periods-and-groups.md).
Revisar y probar este paso antes de comenzar asignaciones/horarios o Studio.

## Incremento 13: catálogo de asignaturas

En /administracion/asignaturas, la administración define nombre, código y
descripción opcional, edita y marca inactiva sin borrar. Una asignatura define
qué se enseña; un curso conserva su espacio de enseñanza independiente por ahora.
No hay pensum, horario o asignación docente todavía. Sin dependencias nuevas.

Migración 11 y pnpm.cmd test:subjects. Guía [asignaturas](subjects.md),
ADR 0016 e [inventario de entrega 13](deliveries/13-subject-catalog.md).
Revisar este incremento antes de vincular cursos, periodos, grupos o planes.

Corrección 13a: las páginas privadas llevan al login al caducar la sesión y
regresan a la página solicitada tras entrar. pnpm.cmd test:session-navigation;
[pruebas e inventario](deliveries/13a-session-redirect.md).

## Incremento 12: registro docente por sector

Abre un área para registrar/editar docentes, con contacto y categoría opcionales,
estado y versión. Responsables requieren teacher:read / teacher:manage concedidos
explícitamente para ese alcance. No reciben estos permisos automáticamente ni
pueden delegarlos. Categorías no conceden autoridad. No se crean cuentas docentes.

Migración 10, pnpm.cmd test:teachers, guía docs/teachers.md y
[entrega 12](deliveries/12-teaching-directory.md). Revisar este paso antes de
añadir acceso docente, cursos por área o Studio. Sin dependencias nuevas.

## Incremento 11: responsables por área

En Sedes y áreas, abre un lugar y usa Responsables de este lugar. Invita una cuenta
nueva, escribe su cargo y elige consultar/editar/crear y si incluye descendientes.
La persona activa con un enlace privado y contraseña propia; acceso revocable y
versionado, con auditoría. La cuenta responsable ve únicamente sus áreas.
No recibe cursos, apariencia, gestión de personas o facultad de delegar.

La novena migración conserva administrador, institución y apariencia anteriores.
Para otra copia: detener desarrollo, pnpm.cmd db:migrate y pnpm.cmd dev.
Sin dependencias nuevas. pnpm.cmd test:responsibilities prueba cuentas reales
ficticias en PostgreSQL temporal. Guía, límites e inventario por archivo en
[entrega 11](deliveries/11-area-responsibilities.md); ADR 0014 y docs/testing.md.
Revisar este incremento antes de continuar con docentes o Studio.

Incremento 10, Apertura viva 2.14: Preferencias agrupa idioma y movimiento;
ruta de sectores sin cápsulas, controles compartidos y tema con fondo y espaciado
persistentes además de color, títulos y formas. Octava migración compatible con
el tema anterior, contrato visual 2 y permisos/auditoría conservados. El responsable
priorizó esta base de Apariencia. El incremento 11 retoma responsables por área;
la delegación por parte de esos responsables y las cuentas docentes siguen pendientes. Pruebas e inventario en docs/deliveries/10-appearance-foundation.md.

Incremento 09, primera parte: estructura organizativa flexible. En Sedes y áreas
puedes colocar una parte dentro de otra y recorrer sus niveles. Revisión 2.11:
la lista aparece primero, la ruta muestra la ubicación completa y Añadir, Editar
y Mover abren formularios separados. Añadir aquí guarda dentro del lugar abierto.
Se rechazan ciclos, ubicaciones ajenas y versiones obsoletas; mover conserva sus
descendientes y registra ambas ubicaciones. La séptima migración conserva las
partes existentes en el nivel principal. No instala dependencias adicionales.
Responsables por área incorporados en el incremento 11; registros docentes por área
en el 12, con permisos explícitos. Cuentas docentes y permisos por curso incorporados en el incremento15.
Revisión 2.13: el LMS incorpora entradas, respuestas de controles y movimiento
decorativo en Inicio. Puede desactivarse en Preferencias; recuerda la elección
en este navegador y respeta movimiento reducido. No cambia el tema institucional.

Incremento 08: creación, listado y apertura de cursos reales, vista previa del
estudiante y un inicio administrativo renovado. Se conserva la apariencia
institucional persistente con color, títulos y formas.

Revisión visual 2.9: navegación, bienvenida, formularios y estados vacíos usan
el tema predeterminado con superficies claras y acciones para empezar; los ajustes
institucionales siguen aplicándose. Guía de revisión en docs/testing.md.
Edición de sedes y áreas con control de versión y auditoría; LMS
en español e inglés, con catálogos preparados para ampliar idiomas. Campus y
unidades de tipo libre, con creación auditada y permisos
explícitos en una API que rechaza rutas sin política. Marca «Apertura» en encabezado, pie e icono;
primera cuenta administradora y sesiones persistentes, con acceso y cierre reales.
Se conserva la presentación pública y el registro institucional.
El acceso y la administración tienen una interfaz institucional propia, con
Inicio, Cursos, Sedes y áreas y Apariencia, separada visualmente de la presentación del proyecto.
Puedes verla en /administracion: es la instalación local real en desarrollo,
no una maqueta ni un instalador descargable. Web pública y LMS comparten todavía
el mismo proceso Next.js; ADR 0008 documenta la separación y su evolución.
Puedes crear, consultar, editar y relacionar campus y otras áreas; archivo pendiente.
El selector de idioma del LMS traduce acceso, inicio, organización, mensajes y
fechas; recuerda la preferencia en una cookie independiente de la sesión. La
presentación pública, configuración inicial y páginas legales siguen en español.
Guía para añadir idiomas y límites actuales en docs/i18n.md.
En /administracion/apariencia puedes previsualizar cambios, guardar para la
instalación o cancelar. Acceso y administración cargan el tema desde API; la web
pública conserva la marca del proyecto. Guía y límites en docs/appearance.md.
En /administracion/cursos puedes crear un curso con nombre, código y descripción,
abrirlo y explorar su vista estudiante. Es una vista previa con tu cuenta
administradora; no cambia tu rol. Las cuentas estudiantiles reales acceden en /aula desde el incremento18. Los cursos
se conservan en PostgreSQL y no exigen una sede o estructura académica concreta.
La presentación de cursos se edita con permiso explícito; respuestas escritas desde32, borrado y calificaciones pendientes. Responsables y docentes acceden mediante invitación;
registrar docentes no crea cuentas automáticamente.
Guía de alcance y evolución en docs/courses.md.
Web, API y PostgreSQL verificados localmente, incluidos caída y recuperación
de la base. Docker Desktop está operativo tras reparar su directorio temporal.
La portada presenta el proyecto con composiciones ligadas al scroll y un acento
de texto con seis transformaciones y pausa. Blanco, cinabrio y grafito, con fuentes
Bricolage Grotesque y Hanken Grotesk servidas localmente. STYLE_NAME.md define el lenguaje visual.
El movimiento completo puede desactivarse y respeta movimiento reducido.
Documentación y Descargas tienen rutas propias; la descarga disponible es una guía
local de texto. No hay un instalador ni una release pública del LMS.
«Mi instalación» vive en /instalacion y conserva la conexión y el formulario reales.
El formulario «Tu institución» permite guardar nombre y código una sola vez.
Requiere SETUP_TOKEN del servidor. Tras registrar la institución, se muestra su
identidad guardada. Debajo se crea la primera cuenta administradora con la misma
clave, nombre, correo y contraseña de 15 a 128 caracteres, repetida para confirmar.
/acceso abre una sesión de ocho horas; /administracion muestra los datos autorizados.
Cerrar sesión la revoca en PostgreSQL. Edición institucional y recuperación de
contraseñas siguen pendientes.
Las instrucciones de prueba están en docs/testing.md y el inventario de archivos
con su función y tecnología está en docs/files.md.

## Referencia del README original

### Auluniva: presentación original

LMS en desarrollo, con una institución por instalación y evolución documentada
hacia múltiples instituciones.

### Estado real original

## Requisitos

- Node.js 24 LTS para iniciar pnpm; pnpm descarga y utiliza Node.js 24.21.0
  para este proyecto mediante .npmrc, sin sustituir el Node global.
- pnpm 10.34.6.
- Docker Desktop funcionando con contenedores Linux.

## Configuración

Las configuraciones locales ya están preparadas en esta instalación.
En una copia nueva del repositorio, copiar .env.example a .env en la raíz;
copiar apps/api/.env.example a apps/api/.env y
apps/web/.env.example a apps/web/.env.local.
Las claves incluidas son ejemplos exclusivos para el desarrollo local.
Para migraciones, copiar apps/api/.env.migration.example a apps/api/.env.migration
y completar MIGRATION_DATABASE_URL con el propietario de la base definido en .env.
Ese archivo nunca lo carga el servidor API. Generar una clave aleatoria para
SETUP_TOKEN en apps/api/.env; sin clave, el registro inicial está deshabilitado.
En este equipo ambas configuraciones ya están preparadas. Ejecutar db:migrate
aplica las migraciones nuevas sin volver a ejecutar las anteriores.
Conservar SETUP_TOKEN hasta registrar institución y primera cuenta; después puede
retirarse y reiniciarse la API. Esto no deshabilita el acceso de la cuenta existente.
WEB_ORIGIN de la API debe coincidir exactamente con http://127.0.0.1:3000 en
local; no intercambiar localhost y 127.0.0.1. En producción requiere HTTPS.
AULUNIVA_APP_PASSWORD debe coincidir con la contraseña de DATABASE_URL.
PostgreSQL de Auluniva usa el puerto local 5433: el 5432 ya está ocupado en
este equipo. POSTGRES_PORT y el puerto de DATABASE_URL deben coincidir.

Guardar infrastructure/postgres/init/001-app-role.sh como UTF-8 con finales LF.
El script de inicialización solo se ejecuta con un volumen vacío.
La API utiliza un rol PostgreSQL sin privilegios de superusuario.

## Ejecutar desde la raíz

    pnpm.cmd install
    pnpm.cmd typecheck
    pnpm.cmd build
    docker compose up -d --wait
    pnpm.cmd db:migrate
    pnpm.cmd dev

Web: http://127.0.0.1:3000
Configuración institucional: http://127.0.0.1:3000/instalacion
Acceso: http://127.0.0.1:3000/acceso
Administración: http://127.0.0.1:3000/administracion
Organización: http://127.0.0.1:3000/administracion/organizacion
Apariencia: http://127.0.0.1:3000/administracion/apariencia
Cursos: http://127.0.0.1:3000/administracion/cursos
Guía: http://127.0.0.1:3000/documentacion
Descargas: http://127.0.0.1:3000/descargar
API: http://127.0.0.1:3001/api/v1/health/ready

## Verificar desde otra terminal

    pnpm.cmd test
    pnpm.cmd test:institution
    pnpm.cmd test:identity
    pnpm.cmd test:organization
    pnpm.cmd test:appearance
    pnpm.cmd test:i18n

Tras detener PostgreSQL, ejecutar las pruebas con
EXPECTED_DATABASE_STATUS=unavailable como variable de entorno.
Reiniciar PostgreSQL, retirar esa variable y repetir las pruebas.

## Datos y límites

El volumen postgres_data conserva los datos entre reinicios.
El esquema auluniva contiene institución, instalación, usuarios, pertenencias,
sesiones, contadores de intentos, organización y apariencia institucional con
sus eventos. Contraseñas con hash scrypt y sal aleatoria;
solo hashes SHA-256 de los tokens de sesión se guardan en la base.
Cookie HttpOnly y SameSite=Lax; en producción Secure y prefijo \_\_Host-.
Las migraciones usan node-pg-migrate 9.0.0 y un rol propietario separado.
Las pruebas institucionales (8) y de identidad (14) crean y eliminan bases
temporales propias, sin registrar datos de ejemplo en la instalación habitual.
La creación de unidades y su evento se confirman en la misma transacción.
La API puede editar únicamente nombre, código, tipo, ubicación, versión y fecha de edición;
no puede borrar unidades ni consultar/alterar/borrar eventos. La edición exige
organization:update y registra cambios anteriores/nuevos en la misma transacción.
Este incremento no crea tablas de cursos ni valida backup/restauración.
Modelo de amenazas, permisos y controles pendientes en docs/security.md.
No implementa recuperación, cambio de contraseña, MFA ni verificación de correo.
El límite por IP es compartido tras el proxy web local: revisar la confianza en
proxies y sus cuotas antes de un despliegue público. Detalles en ADR 0005.
Los servicios locales se enlazan a 127.0.0.1.

## Licencia y avisos

Copyright (C) 2026 los autores y colaboradores de Auluniva.
El material original de esta copia —código, scripts, documentación y gráficos—
es software libre: puede redistribuirse y modificarse bajo GNU GPL versión 3 o,
a elección de quien recibe la copia, cualquier versión posterior publicada por
la Free Software Foundation. Se distribuye sin garantía en los términos de GPL.
Texto íntegro en LICENSE. Identificador: GPL-3.0-or-later.
Las dependencias y fuentes conservan sus propias licencias; ver THIRD_PARTY_NOTICES.md.
Los contenidos y datos de instituciones no se relicencian por usar el software.
No se ha publicado una release ni realizado un registro oficial de marca.
Explicación de alcance y pasos pendientes en docs/licensing.md.

Términos: http://127.0.0.1:3000/terminos
Privacidad: http://127.0.0.1:3000/privacidad
Licencia y créditos: http://127.0.0.1:3000/licencia

Términos y privacidad describen la versión local; falta completar operador legal,
contacto y jurisdicción y revisarlos antes de recibir usuarios externos.
El responsable autoriza el incremento 07. Guardado de apariencia desde interfaz
y valoración humana pendientes; no se cambia el tema real para probar escrituras.

Consulta STYLE_NAME.md, docs/architecture.md, docs/decisions y docs/development-journal.md.
El asistente crea los archivos por autorización del responsable y entrega
instrucciones de prueba por incremento. Revisar este antes de continuar.
