# Periodos y grupos académicos

Incremento 14. Disponible para administración institucional en
/administracion/planificacion. No añade dependencias.

Una asignatura describe qué se enseña; un periodo organiza cuándo; un grupo
identifica a quién se imparte; un curso es el espacio de enseñanza. El grupo
requiere asignatura, pero periodo y curso son opcionales. No exige una jerarquía
campus/facultad/carrera ni un pensum para formación continua o cursos independientes.

## Qué puedes hacer

Crear y editar periodos con nombre/código y fechas opcionales. Si defines fechas,
completa ambas; deben ser fechas de calendario reales y fin no anterior a inicio.
Se guardan como DATE y se muestran en es/en sin desplazarlas por zona horaria.
Crear grupos con nombre/código, asignatura activa y, opcionalmente, periodo activo
y curso existente. Buscar referencias por nombre/código, con 20 por página.
Editar nombre/código y estado. Un curso ausente se puede vincular después.

Asignatura y periodo se conservan desde la creación. Un curso vinculado no se
quita ni sustituye aquí. Estos límites protegen el contexto de registros futuros;
una futura herramienta de corrección deberá autorizar, versionar y auditar cambios.
Varios grupos pueden compartir un curso; no se crea otro curso ni duplica contenido.
Todavía no hay matrículas ni acceso de estudiantes: compartir curso no concede
acceso por sí mismo y necesitará una política explícita antes de introducirlos.

Inactivar conserva datos. Periodos y asignaturas inactivos no se ofrecen para
nuevos grupos; los grupos existentes siguen visibles. Inactivar un grupo no
revoca sesiones ni cambia permisos de su curso. Los códigos se guardan en
minúsculas y son únicos en su institución, también entre registros inactivos.
Nombres escritos por instituciones se conservan sin traducción automática.

## Persistencia y permisos

Migración 12: academic_periods, teaching_groups, academic_events. Relaciones
compuestas por institution_id evitan referencias cruzadas. Versiones y eventos
antes/después se confirman en una transacción. Listados ordenados por UUID,
20 por página, sin filtros de estado o búsqueda del listado principal todavía.
Los selectores sí tienen búsqueda literal parametrizada y paginación.

period:read/manage y offering:read/manage corresponden solo al administrador.
Responsables de áreas y permisos docentes no los reciben automáticamente.
El servicio vuelve a comprobar sesión y capacidades después del bloqueo común.
No acepta institución ni actor del formulario. Las referencias se consultan
solo en la institución viva de la sesión.

API: /api/v1/academics/periods, /groups y /references. Next comunica con Nest
mediante el proxy existente; respuestas privadas no se almacenan en caché.
Acceso caducado lleva al login y vuelve a esta página, conservando solo la ruta.

## Probar

En esta instalación ya está aplicada la migración. En otra copia, detener
desarrollo, ejecutar pnpm.cmd db:migrate y luego pnpm.cmd dev. Abrir Planificación
como administrador, crear un periodo y una asignatura si no existe, crear un
grupo y recargar. Probar las fechas incompletas/invertidas y un código repetido.
Editar/inactivar/reactivar y abrir un curso vinculado. Cambiar idioma desde
Preferencias, comprobar teclado/Escape y un ancho móvil de 320 píxeles.

pnpm.cmd test:academics compila la API y ejecuta nueve pruebas contra PostgreSQL
temporal separado, que se elimina al terminar. No añade ejemplos a tu institución.
No usar pruebas/credenciales ficticias en un despliegue público.

Pendientes: asignación docente verificada, cuentas docentes, permisos por curso,
matrículas, horarios, planes de estudio y correcciones de relaciones. Studio y CSS
institucionales siguen pendientes. Revisar este incremento antes de continuar.

## Docencia: incremento15

Acceso docente al curso vinculado se configura dentro del curso por administración.
No se asigna docente al grupo todavía. Varios grupos que comparten curso comparten
su presentación, con aviso en formulario. Las asignaciones por grupo y horarios
requieren próximo incremento/política, sin duplicar automáticamente cursos.
No conceder course:update a datos oficiales de asignatura/periodo. teaching-access.md.
