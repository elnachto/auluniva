# Organización y responsables

La organización representa partes de una institución, no lecciones de un curso.
Cada parte tiene nombre, código corto, tipo libre y una ubicación opcional. Puede
haber varias partes principales y cualquier combinación de niveles. Usar el tipo
«Programa» permite nombrar una parte; aún no implementa su plan curricular.

## Disponible en la entrega 09

En /administracion/organizacion, la lista inicial muestra las sedes y áreas que
pertenecen directamente a la institución. «Abrir» muestra las partes que contiene
una sede o área. La ruta superior muestra todos sus antecesores; cada nombre
anterior permite volver allí. «Volver a…» vuelve al padre inmediato.

«Añadir sede o área» y «Añadir aquí» abren un diálogo con nombre, tipo y código.
El texto «Se guardará dentro de…» confirma una ubicación fija: para crear en otro
lugar, cancela y abre ese lugar primero. «Editar» cambia los datos sin elegir una
ubicación distinta. «Mover» abre únicamente el selector de destino; la opción
con el nombre de la institución deja la parte directamente dentro de ella.
Guardar abre la ubicación guardada. Cancelar, cerrar o Escape descartan el
borrador; no cierran una escritura en curso. Recargar abre el inicio de la
organización; los datos permanecen guardados en PostgreSQL.

El recorrido consulta solo los antecesores del lugar abierto y sus hijos
inmediatos. No descarga toda la estructura. Una jerarquía muy profunda genera
una lectura por antecesor; evaluar una consulta de ruta agrupada si la medición
real lo requiere. No se fija un número máximo de niveles en el modelo.

Ejemplos posibles, sin modelos predefinidos obligatorios:

- Escuela → Equipo docente, con una dirección institucional.
- Área de Ingenierías → Programa → Equipo docente.
- Sede → Laboratorio, junto a departamentos independientes en el nivel principal.

La lista y las opciones de ubicación tienen páginas de 20 partes. La elección
actual sigue visible si está en otra página. El tipo sigue siendo libre; no se
crean automáticamente responsables a partir del nombre. No hay borrar, archivar,
arrastrar el organigrama ni búsqueda global en esta primera entrega.

Mover conserva ID, código, fecha de creación, hijos y demás referencias. Exige la
versión que se editó; si otra sesión guardó antes, cancela y vuelve a consultar.
No se admite colocar una parte dentro de sí misma o de sus descendientes.
Las ubicaciones ajenas e inexistentes tienen la misma respuesta. El historial de
movimientos guarda institución, actor, fechas, versión y ubicación anterior/nueva.
La creación registra actor y objeto; no tiene aún una instantánea completa de
todos los campos iniciales. El historial no es inmutable frente al propietario SQL.

## Próxima entrega: responsables reales, pendiente de revisión de esta

Tres conceptos separados:

| Concepto               | Ejemplo                     | Qué significa                                                            |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------ |
| Cargo o perfil visible | Dirección de programa       | Nombre que decide la institución; no da acceso por sí mismo              |
| Alcance                | Programa Diseño de sistemas | Dónde se permiten las acciones; descendientes se incluyen explícitamente |
| Categoría docente      | Tiempo completo             | Información organizativa configurable; no cambia autoridad               |

El control institucional podrá preparar un perfil con acciones y asignarlo a una
persona dentro de una parte. Un director podrá crear docentes dentro de su alcance
si recibe esa acción; gestionar personas no permitirá concederles cualquier
permiso. Un decano podrá recibir un sector con descendientes, si se decide así.
Un colegio podrá usar la institución completa sin fabricar niveles vacíos.

Las primeras acciones de personas deberán ser pequeñas y explícitas: consultar,
crear, editar datos organizativos y asignar categorías. Asignar responsables y
delegar serán acciones diferentes. Suspensión y recuperación necesitan reglas
propias de sesión. No trasladar automáticamente notas, matrículas ni datos de
otros sectores a un permiso genérico «gestionar».

Para evaluar una petición, el servidor deberá comprobar sesión vigente,
pertenencia, asignación activa, acción concreta y objeto dentro de su alcance.
Las relaciones relevantes y revocaciones deberán comprobarse también durante la
escritura; definir bloqueo/versiones y comportamiento ante revocación concurrente.
Toda respuesta y consulta SQL deberá filtrar por institución y por alcance. El
administrador actual no es una prueba válida del futuro aislamiento entre sectores.

Antes de habilitar el recorrido, probar con cuentas distintas:

1. Director de un programa: crea y consulta sus docentes; no accede a un hermano
   cambiando el ID, ni enumera sus personas por listas, búsqueda o errores.
2. Responsable de un sector con descendientes: entra solo en ramas incluidas;
   sin esa opción no obtiene autoridad por estar más arriba en el árbol.
3. Docente: no crea responsables, se asciende ni cambia notas sin una asignación
   docente y un permiso académico implementados y comprobados.
4. Concesión o modificación: no supera permisos ni alcance delegables del actor,
   y rechaza la operación completa si falla el historial o la revisión de versión.
5. Revocación, cambio de perfil o movimiento: los accesos afectados se revalidan;
   no depende de ocultar un botón, del idioma o de una caché en el navegador.

Esto es diseño, no una funcionalidad disponible. En esta versión solo existe la
cuenta administradora de la instalación. El siguiente incremento deberá mostrar
qué acciones reales quedan habilitadas y las negativas ejecutadas, sin prometer
ausencia absoluta de vulnerabilidades.

## Studio después de Organización

El responsable pide edición visual comprensible y flexibilidad avanzada: mover
componentes, CSS propio y configuración manual, con editor si aporta valor. El
plan completo y sus límites están en docs/appearance.md. No mezclar permisos de
diseño con autoridad sobre personas o calificaciones. Mantener el estilo Apertura
viva por defecto y separar contenido académico de su presentación.

## Instalar y verificar

Sin dependencias nuevas. Si actualizas otra copia, detener desarrollo, ejecutar
pnpm.cmd db:migrate y volver a iniciar pnpm.cmd dev. La migración 7 no elimina
registros: todas las partes existentes empiezan con parent_id nulo.
pnpm.cmd test:organization compila la API y ejecuta 29 casos en bases temporales.
Pasos de interfaz y otros comandos en docs/testing.md. Decisión en ADR 0012.

## Responsables implementados: incremento 11

La planificación anterior continúa para docentes y delegación; hoy existe el
recorrido acotado de ADR 0014. Abre un lugar para invitar un responsable nuevo:
nombre, correo, cargo libre, acciones y alcance. Consultar siempre está incluido;
editar y crear son independientes. Crear exige descendientes. El nombre del cargo
no autoriza. El administrador comparte la invitación privada, no una contraseña.

La cuenta staff ve Tus áreas. Una asignación sin descendientes solo muestra el
lugar asignado; otra con descendientes permite recorrerlos. Editar datos no mueve
el área. Solo administración puede mover o gestionar responsables, y no moverá
ramas que alteren alcances activos sin revisar/revocar esas responsabilidades.
Revisar permisos permite cambiar cargo/acciones/descendencia o desactivar acceso.
Al revocar la última asignación se eliminan sus sesiones. Restaurar requiere nueva
entrada; si está pendiente de activar, generar nueva invitación. El enlace dura
72 horas, es de un uso y solo se muestra al emitirlo. No hay correo automático.

No se asignan cuentas existentes ni se eliminan cuentas en la UI actual. No se
crean docentes o categorías laborales todavía. Las asignaciones no habilitan
cursos, calificaciones o Studio. Una estructura pequeña puede empezar con un área
propia de tipo libre; aún no hay alcance directo sobre la raíz virtual institucional.
Migración 9, pnpm.cmd test:responsibilities y entrega 11 para probar esta etapa.

## Directorio docente: incremento 12

El estado anterior se amplía con registros docentes persistentes por lugar.
Nombre, contacto opcional, categoría libre, estado y versión; no cuenta de acceso.
Qué puede hacer incorpora consulta y gestión docentes independientes de editar
áreas. Los permisos nuevos requieren decisión explícita del administrador; no se
amplían asignaciones existentes. Ver [docentes](teachers.md) y ADR 0015. No hay
traslado docente, delegación, vinculación a cursos ni calificaciones todavía.
