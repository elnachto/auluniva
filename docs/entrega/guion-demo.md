# Guion de demostración de Auluniva

Duración objetivo: 9 minutos y 30 segundos, incluidos los cambios de cuenta.

## Preparación antes de presentar

- Usar datos ficticios y ensayar sobre la misma instalación que se mostrará.
- Tener tres perfiles de navegador separados para estudiante, docente y administración: las pestañas de un mismo perfil comparten sesión.
- Comprobar Programación I (SIS-112), una entrega final calificable y un intento de cuestionario disponible.
- Antes de cada ensayo, ejecutar `pnpm demo:reset --yes` con el propietario de la base de demo en `apps/api/.env.migration`. En Docker, usar el comando de [Plan B](plan-b-demo.md). El reinicio elimina el progreso de ensayo de los tres cursos demo y vuelve a sembrar entregas, notas, foros, notificaciones e intentos de ejemplo, con plazos renovados y Ana sin intentos consumidos. Cierra las sesiones demo: volver a entrar en los tres perfiles. Exige base `auluniva_*`, institución `demo` y ninguna cuenta institucional ajena a las ocho cuentas demo.
- Preparar un CSV de estudiantes con las columnas `nombre,email`, una fila válida nueva y otra con correo inválido. Mostrar la vista previa sin confirmar la importación.
- Tener abierto el repositorio en arquitectura y seguridad para el cierre.

| Rol            | Correo                        | Contraseña               |
| -------------- | ----------------------------- | ------------------------ |
| Estudiante     | ana.quispe@demo.auluniva.test | EstudianteDemo2026!      |
| Docente        | docente@demo.auluniva.test    | DocenteDemo2026!Auluniva |
| Administración | admin@demo.auluniva.test      | AdminDemo2026!Auluniva   |

## Recorrido

Los tiempos son acumulados. Las etiquetas y posiciones deben confirmarse en el ensayo previo.

| Tiempo    | Clics y qué mostrar                                                                                                                                                  | Qué decir                                                                                                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:30 | Mostrar la portada y entrar en el acceso.                                                                                                                            | "Partimos de la dificultad de encontrar actividades, corregir y adaptar visualmente el aula en nuestra experiencia con Moodle; Auluniva propone recorridos concentrados por rol y una identidad institucional configurable." |
| 0:30–1:00 | Perfil estudiante → /acceso → cuenta de Ana → entrar → mostrar cursos y próximos plazos.                                                                             | "El estudiante comienza por sus cursos y lo que debe entregar próximamente."                                                                                                                                                 |
| 1:00–1:35 | Cursos → Programación I → abrir una unidad → mostrar instrucciones y actividades publicadas.                                                                         | "El curso reúne el contenido y las actividades sin mostrar controles de administración."                                                                                                                                     |
| 1:35–2:10 | Abrir una tarea → mostrar el borrador o, si ya fue enviada, el recibo y su devolución.                                                                               | "Una respuesta guardada es un borrador; el envío final conserva evidencia y permite consultar la devolución."                                                                                                                |
| 2:10–3:10 | Volver al curso → cuestionario publicado → iniciar o reanudar → responder una pregunta → esperar la confirmación de guardado → mostrar contador y mapa de preguntas. | "El contador representa una fecha límite fijada y validada por el servidor; cambiar el reloj del equipo no concede tiempo adicional."                                                                                        |
| 3:10–3:30 | Volver al curso → mostrar las notas propias. No completar las seis preguntas durante la exposición.                                                                  | "Cada estudiante consulta sus resultados; los ensayos del cuestionario requieren revisión docente."                                                                                                                          |
| 3:30–4:00 | Cambiar al perfil docente → entrar con Carlos Mendoza → Cursos → Programación I.                                                                                     | "El docente accede al mismo curso con las capacidades que le fueron concedidas."                                                                                                                                             |
| 4:00–5:00 | Abrir una tarea → Entregas recibidas → seleccionar una entrega → sacar el foco de los campos → pulsar J, K y N → introducir una nota → confirmar su publicación.     | "J y K recorren las entregas y N abre la nota; los atajos se suspenden al escribir para que corregir sea rápido y controlado."                                                                                               |
| 5:00–5:45 | Abrir el libro de calificaciones → mostrar actividades, ponderaciones y resultados → exportar CSV → abrir el archivo descargado.                                     | "El libro reúne las calificaciones y permite exportarlas a CSV para continuar el trabajo fuera del sistema."                                                                                                                 |
| 5:45–6:10 | Cambiar al perfil administrador → entrar → mostrar los indicadores del inicio.                                                                                       | "La administración organiza cuentas, cursos y apariencia desde datos de la API."                                                                                                                                             |
| 6:10–6:55 | Estudiantes → importación CSV → seleccionar el archivo preparado → vista previa → señalar la fila válida y el error → cancelar sin confirmar.                        | "La importación permite revisar errores por fila antes de crear cuentas e invitaciones."                                                                                                                                     |
| 6:55–7:35 | Cursos → Programación I → acceso docente → selector de plantillas → alternar Titular, Auxiliar y Solo lectura sin guardar → desplegar capacidades.                   | "Las plantillas facilitan elegir permisos, pero el servidor comprueba cada capacidad y su alcance por curso."                                                                                                                |
| 7:35–8:30 | Apariencia → Studio → cambiar un color o una forma → mostrar la previsualización → deshacer el cambio local.                                                         | "Studio permite adaptar la identidad con controles tipados, previsualización y publicación explícita."                                                                                                                       |
| 8:30–9:00 | Mostrar el diagrama de arquitectura del README y database.service.ts.                                                                                                | "Es un monolito modular: Next.js presenta la interfaz, NestJS aplica las reglas y PostgreSQL conserva los datos mediante transacciones."                                                                                     |
| 9:00–9:30 | Mostrar identity.security.ts, la autorización de cursos y rich-text.ts.                                                                                              | "La seguridad se comprueba en el servidor: sesiones revocables, permisos por objeto, protección de origen y HTML sanitizado; el alcance actual es una institución por instalación."                                          |

## Frases para preguntas o demoras

- Sobre Moodle: "No afirmamos que estas funciones sean exclusivas; nuestra propuesta se centra en la experiencia y el alcance implementado."
- Si el intento está agotado: mostrar la configuración y explicar el control de intentos; preparar el siguiente ensayo con `pnpm demo:reset --yes` antes de abrir las sesiones. El sembrado ordinario no reinicia los intentos.
- Si falla una pantalla: dedicar como máximo 20 segundos a comprobarla y pasar al siguiente bloque.
- Si se pierde internet: cambiar a la instalación local preparada según plan-b-demo.md.
- Si también falla la instalación local: usar las capturas como evidencia visual, aclarando que ya no es una ejecución en vivo.
- No afirmar migración completa desde Moodle, compatibilidad SCORM/LTI, multi-institución completa ni seguridad absoluta.

## Ensayo

Cronometrar el recorrido completo. Confirmar especialmente el intento disponible, J/K/N fuera de los campos de escritura, la descarga del CSV, la vista previa de importación y el acceso a Studio. Objetivo: terminar entre 8 y 10 minutos.
