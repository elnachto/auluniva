# ADR0039 · Calificación por entrega final

20 de noviembre de 2026. Incremento36.

La administración puede calificar entregas finales. Un docente necesita `submission:grade`
y `submission:review` en el curso correspondiente. Se mantiene `course:read` como base
para cualquier concesión docente. Tener permiso para editar tareas o publicar devoluciones
no habilita calificar. La migración amplía las capacidades admitidas sin concederlas a
accesos docentes existentes. Los cambios de concesión y de nota usan el mismo bloqueo
transaccional por institución y el servidor vuelve a comprobar la sesión tras adquirirlo.

El puntaje admite 0 a 100 con hasta dos decimales. La API representa centésimas enteras
(`scoreUnits` de 0 a 10000) para evitar redondeos y distingue cero de ausencia. El formulario
acepta coma o punto decimal y presenta el resultado en el idioma activo. Publicar es
inmediato. Primera publicación requiere versión esperada cero y motivo nulo. Cada
corrección requiere la versión vigente y un motivo de hasta 500 caracteres. Un conflicto
responde 409 y obliga a consultar de nuevo.

PostgreSQL guarda la nota como una cadena de revisiones con contexto completo de
institución/curso/tarea/entrega, versión, puntaje, cuenta autora, fecha y motivo.
La nota vigente es la última revisión. El rol de ejecución tiene permisos de lectura
y anexado limitados en esa tabla. Una FK verifica la revisión anterior y el trigger
exige entrega final del mismo contexto. Una revisión se confirma en una transacción.
La recepción cerrada sigue permitiendo revisar y calificar entregas ya enviadas.

La vista docente de revisión recibe la nota vigente en cada entrega final consultable.
El estudiante la recibe solo en su propio recibo y con matrícula y publicación vigentes.
La API no proyecta motivo, autoría ni revisiones anteriores en esos recorridos.
El historial se conserva para auditoría de base de datos. El incremento se limita a la
nota por entrega: libro de notas, escala configurable, rúbrica, retiro de una nota y
pantalla para consultar el historial requieren incrementos propios.
