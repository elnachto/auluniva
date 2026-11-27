# Cursos reales y vista estudiante

## Qué puedes hacer

En /administracion/cursos, crea un espacio de enseñanza con nombre, código y
descripción opcional. Código de 2–40 caracteres ASCII, letras/números/guiones,
único en la institución; sirve como referencia estable. No es una matrícula,
contraseña ni código que conceda acceso. Nombre Unicode hasta 160 y descripción
hasta 4000 caracteres, mostrados literalmente sin ejecutar HTML.

Lista paginada de hasta 20, apertura del curso y vista previa estudiante con
descripción real. No es una simulación poblada: si no hay contenido, lo indica.
Hoy puedes editar nombre/descripción y asignar acceso docente explícito, además
de publicar anuncios y gestionar tareas. Secciones, entregas, notas, borrado y
gestión por grupos sigue pendiente.
Crear deja un registro persistente; usa nombres/códigos que quieras
conservar en tu instalación. No hay botón para eliminarlo todavía.

## Vista previa

Ver como estudiante abre /administracion/cursos/:id/vista-estudiante. Oculta
controles de gestión, presenta el mismo contenido y permite volver. El aviso
indica que sigues usando la cuenta administradora. No representa el
acceso de un estudiante matriculado y no altera la sesión. Desde el incremento18,
el acceso real del estudiante está en /aula con matrícula comprobada por la API.

CourseContent separa presentación de lectura y autorización. Cada servidor
comprueba permisos/alcance, aunque se abra una URL directa. No inferir permisos
de un menú oculto, estilo, parámetro de URL, código académico o rol enviado.

## Persistencia y evolución

Sexta migración: courses por institution_id; course_events con actor, curso,
institución, acción y fecha. Curso/evento atómicos. GET cursos y detalle requieren
course:read; POST course:create; preview course:preview. Solo administrador hoy.
Errores ocultan SQL; acceso perdido limpia interfaz al reconsultar o caducar.

Una unidad organiza la institución; un curso organiza enseñanza. Asignatura
de catálogo ya existe como dominio independiente desde el incremento 13. Periodos y grupos
ya existen desde el incremento 14 con vínculo opcional a cursos existentes.
Se podrán vincular con relaciones opcionales; no exigir campus/facultad/carrera
para todos. Conservar ID de curso y scope al cambiar su vinculación. Evolución
a varias instituciones requiere resolver contexto autorizado y probar cada
consulta; no se habilita por existir una columna institution_id.

Inicio y curso reutilizan color, fuente y radios institucionales, es/en y contenido
original. Futuro Studio añade layout/componentes y hojas de estilo con un contrato
propio sin reescribir cursos. ADR 0011 registra la decisión de este incremento.

## Pruebas

Desde la raíz: pnpm.cmd test:courses. Compila API y ejecuta 15 pruebas en PostgreSQL
temporal separado, eliminado al concluir. No usa ni modifica cursos de tu institución.
Pasos manuales en docs/testing.md; seguridad y límites en docs/security.md.

## Vínculo académico opcional

Desde el incremento 14, un grupo de asignatura puede vincular este curso. Varios
grupos pueden compartirlo; no se crea contenido automáticamente. Vincular no
concede permisos ni crea matrículas. Un curso ya vinculado se conserva; inactivar
grupo no cambia su acceso. Política docente/estudiantil pendiente. docs/academics.md.

## Acceso docente y edición de presentación (incremento15)

Curso puede tener varias cuentas docentes con concesión independiente. Listado y
detalle filtran objeto por sesión viva y grants antes de cursor; preview usa el
mismo alcance. course:update solo nombre/descripcion, versión y evento atómico.
Código oficial/contexto estables. UI usa permisos del curso, no solo agregado de
sesión. Profesor con consulta no ve edición ni creación; administración configura
Acceso docente al curso. Cambiar presentación afecta grupos que comparten curso.
Perfil/cuenta/concesión inactivos suspende acceso; ver teaching-access.md.
No hay imagen ni notas todavía. Anuncios y tareas se incorporaron después, con
capacidades independientes como se describe a continuación.

## Anuncios desde incremento16

CourseContent incorpora anuncios comunes al curso: publicados para lectura y
vista estudiante, archivados solo para gestión. announcement:manage es independiente
de course:update; administración y docentes concedidos pueden gestionar mensajes,
incluso los de otros gestores del mismo curso. Editar presentación sigue limitado
a nombre/descripción. [Guía de anuncios](announcements.md), migración14 y ADR0019.

## Tareas desde incremento17

Título/instrucciones/fecha opcional, borrador por defecto, publicación y archivo.
assignment:manage por curso controla gestión; course:read solo permite publicadas.
Preview pide publishedOnly=true y no transforma la autoridad de la sesión.
Navegación de lectura incluye Acerca/Anuncios/Tareas. Curso compartido implica
tareas comunes, incluidas ediciones de otros gestores. Fecha es día sin hora ni
cierre; no hay entregas o notas. [Guía](assignments.md), migración15 y ADR0020.

## Matrícula desde incremento18

Estudiantes de este curso permite matricular cuentas activas (incluso pendientes
de activar), suspender y restaurar con versión. Directorio e invitaciones en
/administracion/estudiantes; aula real en /aula/cursos/:id. Cuenta activada/matrícula
activa da lectura publicada, no preview ni edición. Curso compartido tiene contenido
común; no selección privada por grupo. [Guía](students.md), migración16 y ADR0021.

## Aula modular desde incremento19

Personalizar aula cambia nombres/orden/secciones y vista de unidades, con preview
de lectura/guardar/cancelar. Curso muestra un módulo activo; primera sección visible
abre al entrar. Unidades de aprendizaje son temas/semanas/etapas, no sedes/áreas.
Borrador/publicada/archivada y orden reales, edición con permiso course:structure.
Docente requiere concesión explícita; estudiante/preview solo publicados. Ocultar
sección no modifica autorización en la API. [Guía](course-structure.md), migración17
y ADR0022. Notas, asistencia, campos libres y Studio completo siguen pendientes.
