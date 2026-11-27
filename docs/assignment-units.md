# Tareas dentro de unidades

Incremento20. Las unidades reúnen su contenido y las tareas vinculadas. Tareas
continúa siendo la lista general; una tarea sin unidad permanece allí. No hay
entregas ni evaluación todavía. Comparación/prioridades: [Moodle](moodle-reference.md).

## Probarlo en la instalación local

1. Entrar como administrador en Cursos y abrir o crear un curso de prueba.
2. En Unidades de aprendizaje crear una unidad publicada y otra en borrador.
3. Abrir Ver tareas en la primera y Nueva tarea. La ubicación propuesta debe
   ser esa unidad. Escribir instrucciones y publicar; recargar y volver a
   abrirla. Debe conservarse la misma tarea, también en Tareas.
4. Editar tarea → Elegir unidad. Cambiar a la segunda y guardar. Desaparece de
   la primera y aparece al gestionar la segunda. La lista general de gestión
   avisa que no es visible para estudiantes porque la unidad es privada.
5. Ver como estudiante: esa tarea no aparece ni dentro de unidades ni en Tareas.
   Publicar la segunda unidad y volver a consultar/reabrir la vista: aparece.
   Archivar la unidad la oculta otra vez, conservando tarea y vínculo.
6. Editar tarea → Sin unidad → Guardar. Vuelve a la lista general de lectura si
   está publicada; ya no está dentro de la unidad. Cancelar una selección no
   cambia la ubicación guardada. Las tareas borrador/archivadas siguen privadas.
7. Probar inglés, móvil, teclado/radios y Escape/retorno de foco. Con muchas
   unidades, el selector ofrece páginas20 y conserva la selección al cambiar.
8. Con cuenta docente de prueba concedida al curso: gestionar tareas permite
   cambiar ubicación; organizar unidades por sí solo no permite hacerlo.
   El selector revela títulos/estados de todas las unidades a gestores de
   tareas, sin contenido privado ni permiso para editar unidades.
9. Dos pestañas editando la misma tarea: segunda escritura exige reconsulta.
   No reenviar una escritura sin confirmación: consultar antes de intentarlo.

Usar contenido de prueba que quieras conservar: no hay borrado. Los ejemplos
del asistente se revisan en una base separada. Migrar no añade ejemplos reales.

## Contrato y límites

Migración18 añade unit_id nullable y FK(institution_id,course_id,unit_id). Los
registros anteriores permanecen sin unidad. UUID/versiones/historia conservados,
sin nuevas dependencias. Una institución por instalación, sin multitenancy completo.

POST/PATCH /courses/:courseId/assignments admite unitId UUID/null. POST omitido
equivale a null; PATCH omitido conserva relación para clientes anteriores.
GET admite unitId UUID o none, además de after y publishedOnly=true. General,
filtrado y cursor aplican una misma regla: lectura solo tarea publicada y unidad
publicada (o sin unidad). Gestores ven privadas salvo publishedOnly. Cursor ajeno,
privado o de otro filtro no entrega resultados. Proyección añade unit null o
{id,title,state}; sin contenido del contenedor ni datos de personas.

GET /assignments/unit-options requiere assignment:manage por curso, solo after,
páginas20 en orden de unidades, con ID/título/estado. No abre course:structure,
matrícula/evaluación. Elegir unidad no modifica su estado, versión o contenido.
Evento de tarea incluye IDs antes/después y campo unitId, nunca copia nombres o
instrucciones. FKs/versionado/bloqueo institucional/evento atómico/SQL limitado
conservados. La API no ejecuta HTML o CSS escritos por las instituciones.

Ocultar pestaña sigue siendo presentación. Archivar/borrador de unidad sí
restringe lectura de tareas vinculadas. No poner secretos en títulos: los
gestores de tareas pueden leer nombres de unidades privadas para elegirlas.
Curso compartido conserva contenido común, sin separación privada por grupo.
Sin orden manual de tareas, adjuntos, restricciones por progreso, entregas,
calificaciones, asistencia o Studio completo.

Automatización: pnpm.cmd test:assignments incluye14 casos nuevos y11 existentes
en PostgreSQL temporal. [Entrega20](deliveries/20-assignments-in-units.md) contiene
inventario y resultados. Revisar antes de iniciar las entregas estudiantiles.
