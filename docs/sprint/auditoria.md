# Auditoría de Auluniva · 26 de noviembre de 2026

Recorrido real en el navegador (escritorio ~800 px y móvil 375 px) con tres roles:
administración, estudiante activado por invitación y calificación desde administración.
Flujo probado: crear curso → unidad publicada → tarea con plazo → invitar estudiante →
activar cuenta → matricular → responder y enviar → publicar nota 85/100 → ver recibo.

El flujo completo funciona sin errores de servidor. Lo que sigue es lo que hay que
corregir o mejorar. P0 bloquea una demo, P1 se nota en el uso diario, P2 pulido.

## Cuentas de prueba

- Estudiante: ana.quispe@ucb.test / estudiante-prueba-2026 (matriculada en Programación 1, sis-112)
- Administración: la cuenta del responsable

## A. Fallos funcionales

| #   | P   | Zona   | Fallo                                                                                                                                                                                                                                                                                                                                                                                              | Dónde                                                             |
| --- | --- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| A1  | P0  | Global | Cada `focus`/`visibilitychange` relanza la consulta de sesión y pone `loading=true`: la página entera vuelve a «Consultando el acceso…» al regresar a la pestaña. En un recorrido corto hubo más de 110 peticiones, muchas `/identity/session` abortadas, y una recarga de /aula quedó más de 10 s en «Consultando el acceso…». Revalidar en silencio con un único proveedor de sesión compartido. | `components/account-access.tsx` y componentes con el mismo patrón |
| A2  | P1  | Admin  | Crear curso: si escribes antes de que termine la carga inicial, el formulario se vacía y se pierde el nombre.                                                                                                                                                                                                                                                                                      | `components/course-catalog.tsx`                                   |
| A3  | P1  | Admin  | `pattern` del código de curso es inválido con el modo `v` de HTML (`[a-zA-Z0-9_-]`): el navegador desactiva la validación y lanza error en consola. Escapar el guion.                                                                                                                                                                                                                              | campo Código del curso                                            |
| A4  | P1  | Aula   | «Enviar respuesta» es definitivo con un clic, sin confirmación.                                                                                                                                                                                                                                                                                                                                    | `components/assignment-responses.tsx`                             |
| A5  | P1  | Aula   | Sin guardado automático del borrador; solo un aviso de cambios sin guardar.                                                                                                                                                                                                                                                                                                                        | `components/assignment-responses.tsx`                             |
| A6  | P1  | Aula   | Pestañas del curso con scroll horizontal y barra visible a ~800 px; «Tareas» queda oculta y un clic sobre la pestaña cortada no la activa.                                                                                                                                                                                                                                                         | `course-workspace.tsx`, `course-content.tsx`                      |

## B. Accesibilidad

| #   | P   | Fallo                                                                                                                                |
| --- | --- | ------------------------------------------------------------------------------------------------------------------------------------ |
| B1  | P1  | Radios Borrador/Publicada con nombre accesible «draft»/«published» (valor interno, sin traducir). Unidades y tareas.                 |
| B2  | P1  | Checkboxes de la tarea con nombre accesible «on».                                                                                    |
| B3  | P2  | Tarjetas de Inicio invisibles hasta que termina una animación al hacer scroll (~2 s); el contenido no debe depender de la animación. |

## C. Experiencia y flujos

| #   | P   | Zona       | Problema                                                                                                                                                                                                                                                                   |
| --- | --- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | P0  | Admin      | Añadir un docente exige crear un área en Sedes y áreas, registrar al docente allí, invitarlo, activarlo y marcar 8 casillas en el curso. «Docentes» no está en el menú. Falta una entrada Docentes y plantillas de permisos (Titular, Auxiliar, Solo lectura) con un clic. |
| C2  | P0  | Admin      | Invitaciones y matrículas de una en una, sin correo, sin botón copiar enlace. Un paralelo de 40 es inviable. Falta importar CSV y matrícula masiva.                                                                                                                        |
| C3  | P1  | Admin      | Asignaturas, Periodos/Grupos y Cursos no se conectan: un curso no se vincula a asignatura ni periodo; un grupo no matricula ni asigna docentes.                                                                                                                            |
| C4  | P0  | Aula       | Calificar es una entrega a la vez dentro de un diálogo. Falta tabla de entregas con estado (entregada, atrasada, sin entregar, calificada), filtros y siguiente/anterior.                                                                                                  |
| C5  | P1  | Estudiante | Inicio: «Lo que viene» está al final; arriba hay un bloque genérico «Un paso a la vez» idéntico al de admin. Cerrar sesión está en una tarjeta al final de Inicio, no en el encabezado.                                                                                    |
| C6  | P1  | Admin      | Inicio sin datos útiles: cursos, estudiantes, entregas pendientes, actividad reciente.                                                                                                                                                                                     |
| C7  | P1  | Admin      | En el curso, docentes y matrícula aparecen debajo del contenido de la pestaña activa, mezclados. Deben ser pestañas propias (Personas, Calificaciones, Ajustes).                                                                                                           |
| C8  | P1  | Aula       | Texto plano en unidades, tareas e instrucciones: sin formato, enlaces, imágenes ni bloques de código. El código entregado se muestra sin fuente monoespaciada.                                                                                                             |
| C9  | P1  | Aula       | Dos conceptos de fecha en la tarea: «Fecha límite (opcional)» sin hora y «Usar fecha y hora de entrega». Unificar.                                                                                                                                                         |
| C10 | P2  | Aula       | Ayuda obsoleta «Sin unidad permanece en Tareas…» tras elegir unidad; «Unidad: Unidad 1:» repetido; fechas con segundos y «GMT-4».                                                                                                                                          |
| C11 | P2  | Aula       | Se muestra al estudiante un UUID como «Referencia de entrega».                                                                                                                                                                                                             |
| C12 | P2  | Global     | Botón «Volver a consultar» en casi cada sección: recarga manual como sustituto de datos actualizados.                                                                                                                                                                      |
| C13 | P2  | Admin      | El mensaje de éxito al crear curso aparece al final de la página, lejos del formulario.                                                                                                                                                                                    |
| C14 | P1  | Global     | Móvil: el menú completo ocupa un tercio de la pantalla arriba; falta menú compacto.                                                                                                                                                                                        |

## D. Visual

| #   | P   | Problema                                                                                                                                |
| --- | --- | --------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | P1  | Todas las páginas abren con la misma tarjeta héroe (título + logo 3D): Cursos, Estudiantes, Sedes, Studio.                              |
| D2  | P1  | Rompe las reglas propias: icono en baldosa (libro en el curso, carpeta en sedes), avatar de iniciales «AQ», tintes rosados de cabecera. |
| D3  | P1  | Paneles del aula con colores arbitrarios: «Acerca del curso» bloque rojo gigante, «Tareas» bloque negro.                                |
| D4  | P1  | Toggle Borrador/Publicada: el no seleccionado conserva relleno rosa; no se distingue el estado.                                         |
| D5  | P2  | Tarjeta de unidad a media anchura con el texto partido.                                                                                 |
| D6  | P2  | Botón «Entrar» pegado al texto tras activar la cuenta.                                                                                  |
| D7  | P2  | Todas las tarjetas de curso usan la misma ilustración; no hay portada por curso.                                                        |

## E. Técnico

- Sin repositorio git.
- Código muy denso: 430 líneas de más de 300 caracteres; la más larga, 2.663 en `student-directory.tsx`.
- Las pruebas no se pueden correr desde el entorno de revisión (dependencias instaladas para Windows); se ejecutan en la máquina del responsable.

## Reparto por zona

- **Aula (ChatGPT):** A4, A5, A6, B1, B2, C4, C8, C9, C10, C11, D3, D4, D5 + archivos, materiales y foros.
- **Experiencia del estudiante (Gemini):** B3, C5, C14, D1, D2, D6, D7 + cuestionarios y calendario.
- **Administración e integración (Claude):** A1, A2, A3, C1, C2, C3, C6, C7, C12, C13 + libro de calificaciones, asistencia, notificaciones, base técnica.
