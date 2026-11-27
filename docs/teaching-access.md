# Cuentas docentes y acceso a cursos

## Recepción de respuestas desde incremento34

Gestionar tareas permite cerrar/reabrir recepción del curso concedido, desde Editar
tarea. Consultar entregas o publicar devoluciones no lo concede. Cerrar preserva
borradores, finales y comentarios; permite seguir revisando finales y publicando
la devolución que corresponda con permiso. No permite ver borradores estudiantiles.
Curso compartido implica cierre común a sus grupos. No hay cierre automático por
fecha, zona horaria o excepción por estudiante en esta etapa. Entrega34 y ADR0037.

## Publicar devoluciones desde incremento33

Qué puede hacer añade Publicar devoluciones escritas del curso. Requiere Consultar
entregas recibidas; sin ella la casilla está deshabilitada. Retirar consulta retira
la selección de publicación en el formulario. El servidor y PostgreSQL validan la
misma dependencia. No se concede automáticamente a docentes existentes.

Entregas recibidas → Escribir devolución → Publicar devolución. Texto sin HTML,
hasta4.000 unidades UTF-16, publicación definitiva única en esta etapa, sin nota o
correo. Estudiante consulta comentario, autor y fecha junto a su recibo. No admite
edición/segunda devolución todavía; cerrar con texto sin publicar ofrece continuar
o descartarlo. Datos y límites en [respuestas](submissions.md) y entrega33.

## Revisión de respuestas desde incremento32

Qué puede hacer añade Consultar entregas recibidas del curso (submission:review).
Requiere Consultar curso y es independiente de edición, anuncios, tareas o unidades.
No se añade automáticamente a docentes existentes. En Tareas, Entregas recibidas
muestra respuestas enviadas, nombre, referencia, hora e instrucciones conservadas;
no muestra borradores, correos, notas ni un directorio general. Retirar permiso o
acceso docente se revalida dentro de la transacción. No concede matrícula o envío
en nombre de un estudiante. Curso compartido implica revisión de sus respuestas,
sin restricción por grupos todavía: conceder solo a quien deba revisar ese curso.
Contrato y límites: [respuestas](submissions.md). Las etapas siguientes son historia.

Incremento 15. La administración invita desde Sedes y áreas → abrir área →
Docentes → Cuenta y acceso. Registro y cuenta son conceptos separados: el nombre
se toma del registro y el correo de entrada se introduce expresamente. Contacto
o categoría no identifican ni vinculan una cuenta automáticamente. Solo cuentas
nuevas; si ya existe ese correo, no se vincula, cambia contraseña ni amplía acceso.
Confirmar identidad/correo con la persona por un canal institucional: no hay
verificación de propiedad del correo ni envío automático en esta etapa.

La invitación privada dura72horas y se consume una vez; solo su hash se guarda.
/activar-docente recibe el token en fragmento, lo retira de la URL y pide a la
persona elegir su contraseña. Reabrir enlace original si recarga antes de terminar.
Se reemite solo para cuentas pendientes, activas y con registro activo; el token
anterior deja de servir. No recupera o cambia claves de cuentas activadas.

En Cursos → abrir curso → Acceso docente al curso → Añadir docente, buscar una
cuenta activada y activa, seleccionar Consultar o también Editar presentación.
Guardar crea una asignación real, versionada y auditable. No asigna estudiantes,
crea cursos, cambia asignatura o concede administración. El docente encuentra
sus cursos en Inicio/Cursos; puede consultar y usar la vista estudiante del mismo
contenido. Editar presentación permite nombre/descripcion, conserva código/UUID.
Fotos, materiales, horarios y notas siguen pendientes; anuncios y tareas tienen
capacidades propias desde los incrementos16 y17.

Permisos se conceden al curso completo, independientemente de sus grupos. Si
varios grupos comparten curso, cambios afectan a todos; formulario lo indica.
La asignación docente por grupo, y datos privados de cada grupo, son posteriores.
Las cuentas y matrículas estudiantiles del incremento18 se gestionan solo por
administración; docentes aún no reciben el listado. Curso independiente admite acceso.

## Revocar y restaurar

Desactivar una asignación retira ese curso y conserva otros accesos. Cambiar
acciones retira edición sin impedir lectura. Desactivar cuenta o registro docente
suspende concesiones dependientes; la sesión se elimina cuando no quedan otras
adscripciones activas ni responsabilidades. Restaurar conserva concesiones, puede
reanudarlas y requiere entrar de nuevo si la sesión fue eliminada; no es una
restauración vacía. Revisar permisos antes de restaurar. Registro pendiente
inactivado pierde su invitación aunque vuelva a estar activo: necesita reemisión.
Si quedan otros alcances, la sesión sigue vigente solo para ellos.

Las concesiones no se trasladan por edición; cuenta/curso/contexto son estables.
Conflicto de versión exige cerrar/reconsultar antes de guardar. Historial atómico
de estados y permisos no guarda tokens, claves o correos; edición del curso guarda
su texto anterior/nuevo, por lo que evitar datos personales en descripciones.
Sin eliminación/retención automática ni consola de historial.

Migración13 conserva cuentas previas, responsabilidades, cursos y apariencia.
No da acceso docente a nadie por migrar. No instala dependencias. Modelo permite
varias adscripciones de la misma identidad, probado con datos aislados; vincular
una cuenta existente desde UI requiere un flujo de aceptación/verificación futuro.
Permisos por rol/área/curso y evolución de delegación en docs/permissions.md.

Pruebas: pnpm.cmd test:teaching (14casos reales en PostgreSQL temporal). Para otra
copia, desarrollo detenido → pnpm.cmd db:migrate → pnpm.cmd dev. En esta instalación
ya está migrado; usar cuenta habitual y no credenciales de ejemplos.
## Anuncios desde incremento16

En Qué puede hacer se puede conceder Publicar, editar y archivar anuncios por
curso, independiente de Editar nombre y descripción. La consulta sigue requerida.
La migración no añade esta capacidad a docentes existentes. El administrador
la elige expresamente. Sin ella, los anuncios se leen publicados y no se gestionan.
Curso compartido implica anuncios comunes. Guía [anuncios](announcements.md).

## Tareas desde incremento17

Qué puede hacer incorpora Crear, editar, publicar y archivar tareas. Es una
elección independiente de presentación y anuncios; consultar sigue requerido.
La migración15 no agrega la capacidad a concesiones previas y editar una concesión
conserva sus capacidades seleccionadas. Borradores/archivadas solo para gestores;
consulta y vista estudiante solo publicadas. Mismo curso implica tareas comunes.
No concede entrega o calificación. Guía [tareas](assignments.md).


Incremento18: una matrícula permite lectura publicada al estudiante, no acceso
docente. teaching:manage y permisos existentes se conservan. Los docentes todavía
no gestionan alumnado, entregas o notas. Guía students.md.

## Organización del aula desde incremento19

Qué puede hacer incorpora Organizar secciones y unidades del curso, independiente
de presentación/anuncios/tareas. Consulta sigue requerida; nueva capacidad no se
añade a concesiones existentes. Permite composición y unidades comunes, no permisos
de personas, notas o apariencia institucional. Course:structure se conserva al
reabrir/guardar concesión. Guía course-structure.md.

## Incremento35 · Fecha y hora por tarea

El docente con assignment:manage configura zona, límite y cierre para atrasos,
comunes al curso. No basta lectura/presentación/estructura. Revisores con permiso
reciben la clasificación y el snapshot de la entrega final, sin borradores o
correos. Conservar las concesiones anteriores; no se añade ninguna al migrar.
