# Auluniva — Documento del Proyecto

---

## Portada

- **Universidad:** Universidad Católica Boliviana "San Pablo"
- **Carrera:** Carrera de Ingeniería de Sistemas
- **Asignatura:** Tecnologías Web II
- **Proyecto:** Auluniva — Sistema de Gestión de Aprendizaje (LMS) institucional
- **Docente:** Ing. Miguel Ángel Pacheco Arteaga
- **Estudiante:** Ignacio Joaquín Sanga Olmos
- **Semestre:** Sexto semestre
- **Sede y fecha:** La Paz, noviembre de 2026
- **Licencia del código fuente:** GNU GPL v3 o posterior (`GPL-3.0-or-later`)

---

## 1. Introducción y objetivos

### 1.1 Introducción

**Auluniva** es un Sistema de Gestión de Aprendizaje (LMS) de código abierto desarrollado como monorepo con **Next.js 16** (interfaz web), **NestJS 12** (API REST) y **PostgreSQL 18.4** (persistencia relacional). El sistema combina una presentación institucional adaptable (Auluniva Studio y el lenguaje visual _Apertura viva 3.0_) con flujos reales de gestión académica, aula estudiantil, tareas con entregas y devoluciones, cuestionarios, materiales, libro de calificaciones, foros, calendario y notificaciones en la aplicación.

En el estado actual, cada instalación opera con **una institución activa** (`installation_settings`), manteniendo `institution_id` y claves foráneas compuestas en el esquema `auluniva` como base preparada para una futura evolución multi-institución (fuera del alcance actual).

### 1.2 Objetivo general

Diseñar, implementar y verificar un LMS institucional seguro, accesible y personalizable que permita gestionar estructura académica, cursos, actividades evaluables y comunicación del aula bajo autorización explícita en servidor.

### 1.3 Objetivos específicos

1. Separar responsabilidades entre la interfaz web (`apps/web`), la lógica y autorización del backend (`apps/api`), los contratos compartidos (`packages/appearance`, `packages/scheduling`) y la base de datos PostgreSQL.
2. Implementar control de acceso por defecto denegado (_deny-by-default_) con sesiones opacas persistidas, contraseñas con `scrypt`, permisos por objeto y revalidación transaccional.
3. Proveer a estudiantes y docentes un ciclo completo de aprendizaje: unidades, materiales (archivos y enlaces), tareas con borradores/recibos/adjuntos congelados, cuestionarios de 6 tipos de pregunta, libro de calificaciones ponderado con exportación CSV, foros moderados, calendario y notificaciones.
4. Garantizar una experiencia coherente en escritorio y móvil (375 px), bilingüe (`es`/`en`), con soporte de movimiento reducido y pruebas automatizadas por módulo.

---

## 2. Requisitos (formato ISO/IEC/IEEE 29148)

### 2.1 Requisitos funcionales (RF)

| ID        | Módulo                       | Especificación del requisito                                                                                                                                                                                                                                                                                               |
| --------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RF-01** | Instalación                  | El sistema deberá permitir registrar una única institución (nombre y código) y la primera cuenta administradora mediante un `SETUP_TOKEN` válido en servidor, cerrando el registro tras completarse.                                                                                                                       |
| **RF-02** | Identidad y sesiones         | El sistema deberá autenticar usuarios mediante correo y contraseña, emitir sesiones opacas de 8 horas en cookie `HttpOnly` y permitir el cierre de sesión con revocación en PostgreSQL.                                                                                                                                    |
| **RF-03** | Organización                 | El sistema deberá permitir a usuarios autorizados crear, listar, editar y mover unidades organizativas (sedes y áreas) en una estructura jerárquica libre, impidiendo ciclos y conflictos de versión.                                                                                                                      |
| **RF-04** | Responsables y docentes      | El sistema deberá permitir invitar responsables por área y docentes mediante enlaces de activación de un solo uso (72 h), con concesiones explícitas por alcance o curso y revocación inmediata.                                                                                                                           |
| **RF-05** | Catálogo y planificación     | El sistema deberá permitir gestionar asignaturas, periodos académicos, grupos docentes e integrantes, con matrícula revisada hacia cursos sin duplicación.                                                                                                                                                                 |
| **RF-06** | Estudiantes y matrículas     | El sistema deberá permitir invitar cuentas estudiantiles, matricularlas o suspender su matrícula por curso, y restringir `/aula` a cursos con matrícula activa y contenidos publicados.                                                                                                                                    |
| **RF-07** | Aula modular y unidades      | El sistema deberá permitir configurar secciones visibles del curso y administrar unidades de aprendizaje (`draft`, `published`, `archived`) con orden versionado.                                                                                                                                                          |
| **RF-08** | Tareas y horarios            | El sistema deberá permitir crear y editar tareas vinculadas o no a una unidad, con cierre manual (`accepting_responses`) y plazos opcionales con fecha, hora, zona horaria explícita y margen de atraso.                                                                                                                   |
| **RF-09** | Entregas, adjuntos y recibos | El sistema deberá permitir al estudiante guardar borradores privados con autoguardado, adjuntar hasta 5 archivos (≤ 25 MB cada uno, verificados por _magic bytes_) y enviar definitivamente generando un recibo inmutable con adjuntos congelados.                                                                         |
| **RF-10** | Revisión, devolución y notas | El sistema deberá permitir a docentes autorizados revisar entregas recibidas, descargar solo adjuntos de entregas enviadas (`submitted`), publicar una devolución escrita y registrar calificaciones (0–100) versionadas con motivo.                                                                                       |
| **RF-11** | Cuestionarios                | El sistema deberá ofrecer un banco de preguntas y cuestionarios con 6 tipos (`single_choice`, `multiple_choice`, `true_false`, `short_answer`, `numeric`, `essay`), pantalla previa de inicio (sin crear intento en `GET`), temporizador y límite de intentos en servidor, autocorrección, cola de ensayos y estadísticas. |
| **RF-12** | Archivos y materiales        | El sistema deberá permitir subir archivos (hasta 25 MB, validación por _magic bytes_, descarga autorizada únicamente por API) y publicar materiales de archivo o enlace externo en las unidades del curso.                                                                                                                 |
| **RF-13** | Libro de calificaciones      | El sistema deberá consolidar notas de tareas y cuestionarios por categorías ponderadas, mostrar la vista "Mis notas" al estudiante con promedio y exportar CSV compatible con Excel en español (BOM UTF-8 y `;`).                                                                                                          |
| **RF-14** | Calendario                   | El sistema deberá consolidar próximos plazos de tareas y cuestionarios en vistas de agenda y mes, filtrables por curso, para estudiantes y personal autorizado.                                                                                                                                                            |
| **RF-15** | Foros por curso              | El sistema deberá ofrecer foros de debate y foros de anuncios (solo lectura para estudiantes), temas, respuestas anidadas en hilo y moderación docente (fijar, cerrar y ocultar temas o respuestas).                                                                                                                       |
| **RF-16** | Notificaciones en la app     | El sistema deberá mostrar una campana de notificaciones en el encabezado con contador de no leídas, eventos (`assignment_new`, `grade_published`, `feedback_received`, `forum_reply`, `deadline_24h`), marcado individual y marcado global como leído.                                                                     |
| **RF-17** | Auluniva Studio              | El sistema deberá permitir editar en borrador, previsualizar, deshacer/rehacer localmente, exportar/importar JSON validado y publicar el tema institucional (color, tipografía, formas, superficie y elementos de acceso) con historial de revisiones.                                                                     |
| **RF-18** | Internacionalización         | El sistema deberá ofrecer la interfaz del LMS en español (`es`) e inglés (`en`) con cambio en vivo y formateo localizado de fechas mediante `Intl.DateTimeFormat`.                                                                                                                                                         |
| **RF-19** | Importación CSV              | La administración autorizada deberá poder revisar un CSV de hasta 200 estudiantes mediante vista previa sin escritura, identificar errores por fila y confirmar únicamente las filas válidas para generar cuentas e invitaciones.                                                                                          |
| **RF-20** | Plantillas de acceso docente | La administración autorizada deberá poder seleccionar Titular, Auxiliar o Solo lectura para preparar capacidades explícitas por curso; el servidor deberá validar las capacidades y el acceso activo sin tratar la plantilla del cliente como autoridad.                                                                   |

### 2.2 Requisitos no funcionales (RNF)

| ID         | Categoría                       | Especificación del requisito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RNF-01** | Seguridad (autorización)        | Toda ruta privada de la API deberá rechazar peticiones sin política explícita (_deny-by-default_) y revalidar sesión y permisos por objeto en PostgreSQL antes de leer o escribir.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **RNF-02** | Seguridad (credenciales y CSRF) | Las contraseñas deberán almacenarse con `scrypt` y sal aleatoria; los tokens de sesión solo por hash SHA-256; las mutaciones privadas deberán verificar `Origin === WEB_ORIGIN` y cabecera `X-Auluniva-Client`.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **RNF-03** | Seguridad (archivos)            | Ningún archivo subido deberá servirse directamente desde disco público; toda carga validará tamaño ≤ 25 MB y _magic bytes_, y toda descarga comprobará permisos en cada petición.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **RNF-04** | Integridad de datos             | Las operaciones de escritura y sus eventos de auditoría deberán confirmarse en la misma transacción PostgreSQL, utilizando un rol de ejecución (`auluniva_app`) con privilegios mínimos distinto al propietario de migraciones (`auluniva_owner`).                                                                                                                                                                                                                                                                                                                                                                                        |
| **RNF-05** | Usabilidad y diseño adaptable   | Las pantallas del estudiante y de gestión propia deberán operar sin desbordamiento horizontal desde `375 px` (móvil) hasta escritorio (`1280 px+`) y mantener popovers/diálogos dentro del viewport.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **RNF-06** | Accesibilidad y movimiento      | Los colores institucionales publicados deberán cumplir contraste mínimo `4,5:1` contra blanco; todas las animaciones deberán respetar `prefers-reduced-motion: reduce`, ofrecer pausa manual y nunca ocultar contenido esperando animación.                                                                                                                                                                                                                                                                                                                                                                                               |
| **RNF-07** | Rendimiento medible             | p95 < 200 ms en `/api/v1/health/ready` y `/api/v1/courses` con 20 conexiones concurrentes. El objetivo se evalúa por ruta en HTTP, con sesión estudiantil para cursos y duración de 15 s por ruta, registrando equipo, datos, errores y parámetros en [rendimiento.md](rendimiento.md). La medición local del 28 de noviembre de 2026 cumple la meta: p95 de 14,11 ms en salud y 109,75 ms en cursos, con 20 conexiones y sin errores. No es una medición del VPS público. Los timeouts de consulta de 1.500/2.000 ms no demuestran cumplir esta meta.                                                                                    |
| **RNF-08** | Mantenibilidad                  | El código deberá compilar en TypeScript estricto (`pnpm typecheck`) sin advertencias de linter (`pnpm lint`) y contar con pruebas automatizadas por módulo usando `node --test`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **RNF-09** | Portabilidad                    | El entorno de desarrollo deberá ejecutarse de forma reproducible en Windows y Linux mediante Node.js 24 LTS, pnpm 10 y PostgreSQL 18.4 en Docker Compose.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **RNF-10** | Privacidad y trazabilidad       | Los mensajes de error de la API no deberán exponer trazas SQL, hashes ni credenciales; los textos de usuario se renderizarán de forma segura sin HTML arbitrario ejecutable.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **RNF-11** | Concurrencia y consistencia     | Las operaciones por curso que usan `withCourseAccess` deberán adquirir el bloqueo asesor transaccional por institución (compartido en lectura, exclusivo en escritura), releer sesión y permisos tras adquirirlo y comprobar el objeto en la misma transacción. Una escritura versionada con versión obsoleta deberá responder 409 sin sobrescribir datos. La revocación y la escritura deberán ordenarse mediante el mismo bloqueo; si la revocación se confirma primero, la operación posterior se rechaza. La cifra de 20 conexiones de RNF-07 no implica 20 escrituras paralelas: las escrituras institucionales pueden serializarse. |

**Reproducción de RNF-07:** ejecutar `pnpm perf:check http://127.0.0.1:3400 --connections 20 --duration 15` sobre el despliegue local preparado. Exigir p95 inferior a 200 ms en ambas rutas, muestras válidas y ausencia de errores HTTP o de conexión; conservar la duración, equipo y parámetros. La cifra real y las condiciones se conservan en [rendimiento.md](rendimiento.md); la sección 7 reproduce los percentiles por ruta. La meta se cumple en ese entorno y conjunto de datos. Esta ronda documental no ejecuta carga contra producción.

**Verificación de RNF-11:** revisar `authorized` y `withCourseAccess` en `apps/api/src/modules/courses/courses.service.ts`, la transacción en `apps/api/src/infrastructure/database/database.service.ts` y los casos de concurrencia, versiones y revocación en `apps/api/test/submissions.test.mjs` y `apps/api/test/teaching.test.mjs`. Un bloqueo asesor es cooperativo: protege los recorridos que respetan el protocolo; no impide por sí solo SQL externo privilegiado. No se afirma que toda la API use este helper ni que las pruebas hayan sido reejecutadas en esta entrega.

---

### 2.3 Historias de usuario y criterios de aceptación

Las siguientes 12 historias concretan los RF. Los escenarios son especificaciones de aceptación, no resultados de pruebas ejecutadas ni una suite Cucumber conectada a la aplicación. Cada archivo usa el dialecto Gherkin español y conserva exactamente los escenarios de esta sección.

#### HU-01 — Acceder y cerrar sesión

**Como estudiante quiero acceder con mi cuenta y cerrar sesión para proteger mi información académica.**

RF relacionado: RF-02. Archivo: [hu-01.feature](../requisitos/hu-01.feature).

```gherkin
# language: es
@HU-01 @RF-02
Característica: HU-01 Acceder y cerrar sesión
  Como estudiante quiero acceder con mi cuenta y cerrar sesión para proteger mi información académica.

  Escenario: Acceso válido
    Dado que tengo una cuenta estudiantil activada
    Cuando inicio sesión con credenciales válidas
    Entonces recibo una sesión y puedo consultar mis cursos matriculados

  Escenario: Sesión revocada
    Dado que inicié sesión y luego cerré sesión
    Cuando reutilizo la cookie anterior en una operación privada
    Entonces el servidor rechaza el acceso sin devolver datos del aula
```

#### HU-02 — Entregar una tarea

**Como estudiante quiero guardar y enviar mi tarea para presentar una evidencia de mi trabajo dentro del plazo.**

RF relacionado: RF-08, RF-09. Archivo: [hu-02.feature](../requisitos/hu-02.feature).

```gherkin
# language: es
@HU-02 @RF-08 @RF-09
Característica: HU-02 Entregar una tarea
  Como estudiante quiero guardar y enviar mi tarea para presentar una evidencia de mi trabajo dentro del plazo.

  Escenario: Confirmar una entrega
    Dado que tengo matrícula activa y una tarea publicada que admite respuestas
    Cuando guardo mi borrador y confirmo el envío definitivo dentro del plazo autorizado
    Entonces obtengo un recibo con el contenido enviado y los adjuntos congelados

  Escenario: Recepción cerrada
    Dado que una tarea tiene cerrada la recepción y mi respuesta sigue en borrador
    Cuando intento enviar la respuesta
    Entonces el servidor rechaza el envío y no crea un recibo final
```

#### HU-03 — Rendir un cuestionario con tiempo del servidor

**Como estudiante quiero rendir un cuestionario con un límite de tiempo controlado por el servidor para ser evaluado con reglas consistentes.**

RF relacionado: RF-11. Archivo: [hu-03.feature](../requisitos/hu-03.feature).

```gherkin
# language: es
@HU-03 @RF-11
Característica: HU-03 Rendir un cuestionario con tiempo del servidor
  Como estudiante quiero rendir un cuestionario con un límite de tiempo controlado por el servidor para ser evaluado con reglas consistentes.

  Escenario: Inicio explícito
    Dado que tengo matrícula activa y un intento disponible de un cuestionario abierto
    Cuando consulto la pantalla previa y después confirmo el inicio
    Entonces la consulta previa no crea intentos y el inicio devuelve el intento con su fecha límite y la hora del servidor

  Escenario: Plazo vencido
    Dado que la fecha límite del intento ya venció según el servidor
    Cuando cambio el reloj del navegador e intento guardar una respuesta
    Entonces el cambio local no amplía el plazo y el servidor no acepta una nueva respuesta fuera de tiempo
```

#### HU-04 — Consultar Mis notas

**Como estudiante quiero consultar Mis notas para conocer mis resultados y el promedio disponible del curso.**

RF relacionado: RF-13. Archivo: [hu-04.feature](../requisitos/hu-04.feature).

```gherkin
# language: es
@HU-04 @RF-13
Característica: HU-04 Consultar Mis notas
  Como estudiante quiero consultar Mis notas para conocer mis resultados y el promedio disponible del curso.

  Escenario: Notas propias
    Dado que estoy matriculado en un curso con calificaciones publicadas
    Cuando abro Mis notas
    Entonces veo mis resultados y el promedio calculado según las categorías del curso

  Escenario: Resultados restringidos
    Dado que un cuestionario tiene resultados todavía ocultos por su política
    Cuando consulto Mis notas
    Entonces no recibo el puntaje restringido antes del momento autorizado
```

#### HU-05 — Consultar el calendario

**Como estudiante quiero consultar los plazos por curso en un calendario para organizar mis próximas actividades.**

RF relacionado: RF-14. Archivo: [hu-05.feature](../requisitos/hu-05.feature).

```gherkin
# language: es
@HU-05 @RF-14
Característica: HU-05 Consultar el calendario
  Como estudiante quiero consultar los plazos por curso en un calendario para organizar mis próximas actividades.

  Escenario: Agenda y mes
    Dado que tengo cursos matriculados con actividades publicadas y plazos configurados
    Cuando abro el calendario y alterno agenda y mes
    Entonces puedo identificar las fechas de las actividades accesibles

  Escenario: Filtrar por curso
    Dado que mi calendario contiene actividades de dos cursos
    Cuando selecciono uno de los cursos en el filtro
    Entonces la vista muestra los eventos correspondientes al curso seleccionado
```

#### HU-06 — Consultar materiales

**Como estudiante quiero descargar materiales publicados para estudiar los recursos del curso al que pertenezco.**

RF relacionado: RF-12. Archivo: [hu-06.feature](../requisitos/hu-06.feature).

```gherkin
# language: es
@HU-06 @RF-12
Característica: HU-06 Consultar materiales
  Como estudiante quiero descargar materiales publicados para estudiar los recursos del curso al que pertenezco.

  Escenario: Descarga autorizada
    Dado que tengo matrícula activa y un material de archivo publicado
    Cuando solicito descargar el archivo desde el curso
    Entonces la API autoriza la descarga y devuelve el material

  Escenario: Objeto ajeno
    Dado que no tengo acceso a otro curso
    Cuando solicito un archivo de ese curso usando su identificador
    Entonces el servidor rechaza la solicitud sin entregar el archivo
```

#### HU-07 — Calificar con J/K/N

**Como docente quiero recorrer entregas con J y K y abrir la nota con N para corregir con menos interacciones.**

RF relacionado: RF-10. Archivo: [hu-07.feature](../requisitos/hu-07.feature).

```gherkin
# language: es
@HU-07 @RF-10
Característica: HU-07 Calificar con J/K/N
  Como docente quiero recorrer entregas con J y K y abrir la nota con N para corregir con menos interacciones.

  Escenario: Atajos de corrección
    Dado que tengo permisos de revisión y calificación y hay entregas finales seleccionables
    Cuando pulso J para avanzar y K para retroceder fuera de campos de escritura y pulso N
    Entonces se seleccionan las entregas correspondientes y se abre el formulario de nota

  Escenario: Escribir sin activar atajos
    Dado que estoy escribiendo en un campo del formulario de corrección
    Cuando introduzco las letras J, K y N
    Entonces las letras se escriben sin cambiar de entrega ni activar la apertura de nota
```

#### HU-08 — Exportar el libro de calificaciones

**Como docente quiero exportar el libro de calificaciones a CSV para revisar los resultados en una hoja de cálculo.**

RF relacionado: RF-13. Archivo: [hu-08.feature](../requisitos/hu-08.feature).

```gherkin
# language: es
@HU-08 @RF-13
Característica: HU-08 Exportar el libro de calificaciones
  Como docente quiero exportar el libro de calificaciones a CSV para revisar los resultados en una hoja de cálculo.

  Escenario: Exportación válida
    Dado que tengo los permisos requeridos para consultar y exportar las notas de un curso
    Cuando solicito exportar el libro de calificaciones
    Entonces recibo un CSV con BOM UTF-8 y separador punto y coma que corresponde al curso autorizado

  Escenario: Sin capacidad de revisión
    Dado que solo tengo lectura del curso sin capacidad para revisar entregas
    Cuando intento exportar las notas de los estudiantes
    Entonces el servidor deniega la exportación de los resultados ajenos
```

#### HU-09 — Importar estudiantes por CSV

**Como administrador quiero importar estudiantes mediante CSV con vista previa para reducir el registro manual y detectar errores antes de confirmar.**

RF relacionado: RF-06, RF-19. Archivo: [hu-09.feature](../requisitos/hu-09.feature).

```gherkin
# language: es
@HU-09 @RF-06 @RF-19
Característica: HU-09 Importar estudiantes por CSV
  Como administrador quiero importar estudiantes mediante CSV con vista previa para reducir el registro manual y detectar errores antes de confirmar.

  Escenario: Vista previa sin escritura
    Dado que tengo permiso para gestionar estudiantes y un CSV con filas válidas e inválidas
    Cuando ejecuto la vista previa de importación
    Entonces obtengo resultados por fila sin crear cuentas ni invitaciones

  Escenario: Confirmar filas válidas
    Dado que revisé un lote con una fila válida nueva y otra con correo inválido
    Cuando confirmo la importación
    Entonces se crea la cuenta e invitación de la fila válida y la fila inválida se informa sin crearla
```

#### HU-10 — Asignar plantillas de acceso docente

**Como administrador quiero asignar plantillas de acceso por curso para conceder a cada docente las capacidades que necesita.**

RF relacionado: RF-04, RF-20. Archivo: [hu-10.feature](../requisitos/hu-10.feature).

```gherkin
# language: es
@HU-10 @RF-04 @RF-20
Característica: HU-10 Asignar plantillas de acceso docente
  Como administrador quiero asignar plantillas de acceso por curso para conceder a cada docente las capacidades que necesita.

  Escenario: Plantilla Solo lectura
    Dado que administro un curso y tengo un docente activado al que asignar acceso
    Cuando selecciono Solo lectura y confirmo la concesión
    Entonces el docente puede leer ese curso sin obtener capacidades de edición ni de calificación

  Escenario: Alcance de Auxiliar
    Dado que selecciono la plantilla Auxiliar para una concesión docente
    Cuando reviso las capacidades antes de guardar
    Entonces puedo conceder revisión y calificación sin conceder gestión de cuestionarios ni edición de la estructura del curso
```

#### HU-11 — Personalizar con Studio

**Como administrador quiero previsualizar y publicar la apariencia institucional para adaptar la identidad del aula a mi universidad.**

RF relacionado: RF-17. Archivo: [hu-11.feature](../requisitos/hu-11.feature).

```gherkin
# language: es
@HU-11 @RF-17
Característica: HU-11 Personalizar con Studio
  Como administrador quiero previsualizar y publicar la apariencia institucional para adaptar la identidad del aula a mi universidad.

  Escenario: Borrador separado del publicado
    Dado que tengo permiso de apariencia y un tema publicado
    Cuando modifico un color permitido en el borrador de Studio
    Entonces veo el cambio en la previsualización sin cambiar todavía el tema público

  Escenario: Publicación controlada
    Dado que revisé un borrador válido y su versión sigue vigente
    Cuando confirmo la publicación con permiso de actualización
    Entonces el tema validado se publica y queda registrada una revisión
```

#### HU-12 — Participar en un foro

**Como estudiante quiero responder en el foro de consultas para resolver dudas con mi curso.**

RF relacionado: RF-15, RF-16. Archivo: [hu-12.feature](../requisitos/hu-12.feature).

```gherkin
# language: es
@HU-12 @RF-15 @RF-16
Característica: HU-12 Participar en un foro
  Como estudiante quiero responder en el foro de consultas para resolver dudas con mi curso.

  Escenario: Conversación habilitada
    Dado que tengo acceso a un foro de debate y el tema está abierto
    Cuando envío una respuesta válida
    Entonces la respuesta aparece en el hilo con mi autoría

  Escenario: Anuncios de solo lectura
    Dado que accedo como estudiante a un foro de anuncios
    Cuando intento crear un tema o una respuesta
    Entonces el servidor rechaza la escritura del estudiante en ese foro
```

### 2.4 Matriz de diagnóstico

Diagnóstico cualitativo del problema de proyecto a partir de los recorridos descritos por el autor. No se dispone de un estudio comparativo de Moodle/Classroom ni de una muestra representativa de universidades bolivianas: las causas son hipótesis de trabajo que deben validarse. No se atribuyen vulnerabilidades, costos ni lentitud universal a esos productos.

| Problema observado en los recorridos de Moodle/Classroom                        | Causa propuesta para investigar                                              | Impacto en la universidad                                  | Solución o respuesta en Auluniva                                                                                                               | RF/RNF                       |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| El estudiante debe buscar entre secciones para ubicar actividades por realizar. | Organización y configuración del curso dispersas.                            | Tiempo de búsqueda y riesgo de omitir actividades.         | Inicio por rol, unidades y próximos plazos con acceso al calendario.                                                                           | RF-07, RF-14; RNF-05         |
| La corrección repetitiva exige muchas interacciones.                            | Flujo de revisión sin uso sistemático de atajos.                             | Mayor esfuerzo de corrección por paralelo.                 | Tabla de entregas, búsqueda y navegación J/K/N fuera de campos de escritura.                                                                   | RF-10; RNF-05                |
| Se recopian cuentas desde listas a formularios individuales.                    | Proceso administrativo manual o falta de capacitación en cargas masivas.     | Errores y duplicados en el registro.                       | CSV con vista previa y resultado por fila antes de confirmar.                                                                                  | RF-06, RF-19; RNF-04         |
| Se conceden accesos docentes más amplios de lo necesario.                       | Plantillas o permisos configurados sin revisión de alcance.                  | Riesgo de modificación o lectura indebida.                 | Plantillas Titular, Auxiliar y Solo lectura con capacidades por curso verificadas por API.                                                     | RF-04, RF-20; RNF-01         |
| Hay dudas sobre plazos al cambiar equipo o zona horaria.                        | Dependencia de la interpretación local del tiempo.                           | Conflictos al justificar entregas e intentos.              | Tiempo del servidor, plazos con zona explícita y recibo de envío.                                                                              | RF-08, RF-09, RF-11; RNF-11  |
| Se consolidan notas manualmente entre actividades.                              | Flujo de reporte fragmentado o configuración insuficiente.                   | Errores de transcripción y demora en comunicar resultados. | Libro ponderado, Mis notas y CSV con BOM UTF-8.                                                                                                | RF-13; RNF-04                |
| La respuesta se percibe lenta en horarios de uso.                               | Hipótesis: conectividad, dimensionamiento, consultas o carga concurrente.    | Espera y abandono del recorrido.                           | Pool, límites de consulta y medición HTTP reproducible; p95 local medido: salud 14,11 ms y cursos 109,75 ms, con 20 conexiones; ver sección 7. | RNF-07, RNF-09               |
| La identidad visual resulta poco adaptable al contexto institucional.           | Configuración de temas o recursos técnicos insuficientes para adaptarla.     | Menor apropiación institucional y trabajo de soporte.      | Studio con tokens validados, borrador y publicación.                                                                                           | RF-17, RF-18; RNF-06         |
| Dos operadores pueden intentar modificar el mismo dato.                         | Ausencia de revisión visible de versiones o uso simultáneo sin coordinación. | Sobrescritura y conflictos de autorización.                | Bloqueos asesores, revalidación y conflicto 409 en operaciones versionadas.                                                                    | RF-03, RF-10; RNF-04, RNF-11 |

### 2.5 Diagrama de Ishikawa

El enunciado central solicitado para la rúbrica es **“Los LMS actuales son lentos, complejos y poco seguros para universidades bolivianas”**. Se usa como problema de investigación, no como conclusión probada sobre Moodle, Classroom o el conjunto de universidades. Las seis espinas expresan causas posibles; deben contrastarse con entrevistas, recorridos y mediciones.

![Diagrama de Ishikawa con Métodos, Tecnología, Personas, Infraestructura, Costos y Seguridad](../arquitectura/ishikawa.svg)

Fuente: elaboración del proyecto; hipótesis derivadas de la matriz de diagnóstico. [SVG original](../arquitectura/ishikawa.svg).

---

## 3. Arquitectura

Auluniva es un monolito modular desplegado en contenedores: Next.js presenta la web, NestJS concentra las reglas y PostgreSQL conserva los datos. En desarrollo y en Compose sin Caddy, Next.js puede reenviar `/api/v1` al origen interno de API. En VPS, `deploy/Caddyfile` dirige `/api/*` a NestJS y el resto a Next.js. Ningún navegador recibe credenciales de PostgreSQL.

### C4 Nivel 1 — Contexto

Los actores son estudiante, docente y administrador. El navegador se muestra explícitamente como cliente externo para hacer visible el canal de acceso; no sustituye al actor humano. El servicio de correo se incluye como integración futura: no hay transporte SMTP implementado en el recorrido actual, y los enlaces de invitación se distribuyen manualmente.

```mermaid
C4Context
    title C4 Nivel 1 — Contexto
    Person(estudiante, "Estudiante", "Consulta cursos y realiza actividades")
    Person(docente, "Docente", "Publica actividades y evalúa")
    Person(admin, "Administrador", "Gestiona cuentas y configuración")
    System_Ext(navegador, "Navegador", "Cliente web en escritorio y móvil")
    System(auluniva, "Auluniva", "LMS de una institución por instalación")
    System_Ext(correo, "Servicio de correo", "Futuro: entrega de mensajes; sin transporte implementado")
    Rel(estudiante, navegador, "Estudia y entrega actividades", "Interfaz HTML y eventos de usuario")
    Rel(docente, navegador, "Gestiona y corrige cursos", "Interfaz HTML y eventos de usuario")
    Rel(admin, navegador, "Configura la institución", "Interfaz HTML y eventos de usuario")
    Rel(navegador, auluniva, "Consulta y ejecuta operaciones autorizadas", "HTTPS; HTML, JavaScript y JSON; cookie HttpOnly")
    Rel(auluniva, correo, "Integración prevista; no operativa", "SMTP con TLS o API HTTPS; adaptador no implementado")
```

Las relaciones persona-navegador son interacción local, no conexiones de red. La relación de correo representa una evolución, no una dependencia necesaria para ejecutar la demo.

### C4 Nivel 2 — Contenedores

```mermaid
C4Container
    title C4 Nivel 2 — Contenedores
    System_Ext(browser, "Navegador", "Cliente HTML, CSS y JavaScript")
    System_Boundary(lms, "Auluniva") {
        Container(caddy, "Caddy HTTPS", "Caddy / Docker", "Termina TLS y enruta solicitudes")
        Container(web, "Web Next.js", "Next.js 16 / React / Node.js", "Interfaz y proxy del mismo origen")
        Container(api, "API NestJS", "NestJS 12 / TypeScript / Node.js", "Autorización y dominio")
        ContainerDb(db, "PostgreSQL", "PostgreSQL 18 / esquema auluniva", "Datos y restricciones institucionales")
        ContainerDb(files, "Almacenamiento de archivos", "Volumen files_prod_data / disco local", "Archivos privados")
        Container(migrate, "Contenedor migrate", "Node.js / node-pg-migrate", "Proceso de migración que termina antes de la API")
    }
    Rel(browser, caddy, "Accede al LMS", "HTTPS 443; HTML y JSON")
    Rel(caddy, web, "Enruta páginas", "HTTP interno a web:3000")
    Rel(caddy, api, "Enruta /api/*", "HTTP interno a api:3001; JSON")
    Rel(web, api, "SSR y proxy según despliegue", "HTTP interno; API_INTERNAL_URL; JSON")
    Rel(api, db, "Consulta y modifica con rol limitado", "pg; protocolo PostgreSQL TCP 5432; SQL parametrizado")
    Rel(api, files, "Guarda y descarga con autorización", "FileStorageDriver; E/S de sistema de archivos /data/files")
    Rel(migrate, db, "Aplica migraciones con rol propietario", "node-pg-migrate; protocolo PostgreSQL TCP 5432")
```

`migrate` es una tarea de arranque, no un servicio REST. Compose espera que PostgreSQL esté saludable y que migrate termine correctamente antes de iniciar la API. El volumen de archivos es almacenamiento, no un servidor HTTP independiente. Fuentes: `compose.prod.yaml`, `compose.vps.yaml`, `deploy/Caddyfile`, `apps/api/Dockerfile`, `apps/web/Dockerfile` y `apps/web/next.config.ts`.

### C4 Nivel 3 — Componentes de la API

Este nivel describe la API del `main` documentado (`d939c04`), cuya calidad se midió en local. **AccessPolicyGuard** es aquí la etiqueta funcional de autorización solicitada para la rúbrica; la clase implementada se llama **AccessGuard**, en `apps/api/src/modules/identity/access.guard.ts`, y se registra como `APP_GUARD` en IdentityModule. No se presupone una clase distinta con aquel nombre.

Los guards se ejecutan antes de los pipes del recorrido NestJS. `ValidationPipe` valida DTOs antes de que el controlador invoque el caso de uso. El filtro global captura excepciones: las flechas hacia él representan propagación de errores, no llamadas manuales desde los servicios. Los contratos de notas/agenda y almacenamiento son puertos parciales; los servicios todavía conocen SQL y clases concretas en algunos recorridos.

```mermaid
C4Component
    title C4 Nivel 3 — Componentes de la API
    Container_Ext(web, "Web / Caddy", "Next.js / Caddy", "Entrada del mismo origen")
    Container_Boundary(api, "API NestJS") {
        Component(access, "AccessPolicyGuard (AccessGuard)", "NestJS CanActivate / APP_GUARD", "Política explícita, sesión y origen")
        Component(validation, "ValidationPipe", "NestJS / class-validator / class-transformer", "DTOs estrictos en endpoints migrados")
        Component(controllers, "Controladores y DTOs", "NestJS / TypeScript", "Adaptadores HTTP de entrada")
        Component(domain, "Módulos de dominio", "NestJS / servicios", "Cursos, tareas, cuestionarios, notas, calendario y archivos")
        Component(ports, "GradeSource / AgendaSource", "Interfaces TypeScript / tokens DI", "Puertos de consulta de notas y agenda")
        Component(storage, "FileStorageDriver", "Interfaz TypeScript / LocalDiskStorageDriver", "Puerto y adaptador de archivos privados")
        Component(pool, "Pool de PostgreSQL", "pg / DatabaseService", "Máximo 5 conexiones; transacciones y consultas")
        Component(problems, "ProblemDetailsFilter", "NestJS ExceptionFilter / APP_FILTER", "Errores RFC 7807, sin trazas privadas")
    }
    ContainerDb(db, "PostgreSQL", "PostgreSQL 18", "Persistencia y restricciones")
    ContainerDb(files, "Archivos privados", "Volumen /data/files", "Almacenamiento local")
    Rel(web, access, "Solicitudes de la API", "HTTP interno; JSON y cookie HttpOnly")
    Rel(access, validation, "Autoriza antes de validar el cuerpo", "Pipeline NestJS; contexto local")
    Rel(validation, controllers, "Entrega DTO validado", "Objetos TypeScript; memoria local")
    Rel(controllers, domain, "Invoca casos de uso", "Métodos TypeScript; Promise")
    Rel(domain, ports, "Consulta fuentes de notas y agenda", "Interfaces y tokens DI; llamadas locales")
    Rel(domain, storage, "Gestiona archivos autorizados", "put / getStream / remove; Promise")
    Rel(domain, pool, "Ejecuta SQL y transacciones", "pg PoolClient; parámetros separados")
    Rel(pool, db, "Lee y escribe con rol limitado", "Protocolo PostgreSQL TCP 5432")
    Rel(storage, files, "Persiste y recupera contenido", "E/S del sistema de archivos; streams")
    Rel(access, problems, "Propaga denegaciones de acceso", "Excepciones NestJS; captura global")
    Rel(validation, problems, "Propaga errores de validación", "Excepciones NestJS; captura global")
    Rel(domain, problems, "Propaga errores del recorrido", "Excepciones; captura global")
    Rel(problems, web, "Devuelve la respuesta de error", "HTTP; application/problem+json")
```

<details class="svg-source"><summary>SVG vectorial del C4 Nivel 3</summary>

<svg width="1375pt" height="678pt"
 viewBox="0.00 0.00 1375.00 678.00" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<g id="graph0" class="graph" transform="scale(1 1) rotate(0) translate(21.6 655.92)">

<title>G</title>
<polygon fill="white" stroke="none" points="-21.6,21.6 -21.6,-655.92 1353.15,-655.92 1353.15,21.6 -21.6,21.6"/>
<!-- web -->
<g id="node1" class="node">
<title>web</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M226.11,-624.12C226.11,-624.12 108.92,-624.12 108.92,-624.12 102.92,-624.12 96.92,-618.12 96.92,-612.12 96.92,-612.12 96.92,-557.64 96.92,-557.64 96.92,-551.64 102.92,-545.64 108.92,-545.64 108.92,-545.64 226.11,-545.64 226.11,-545.64 232.11,-545.64 238.11,-551.64 238.11,-557.64 238.11,-557.64 238.11,-612.12 238.11,-612.12 238.11,-618.12 232.11,-624.12 226.11,-624.12"/>
<text xml:space="preserve" text-anchor="middle" x="167.52" y="-600.18" font-family="Arial" font-size="17.00">Web / Caddy</text>
<text xml:space="preserve" text-anchor="middle" x="167.52" y="-579.78" font-family="Arial" font-size="17.00">[Sistema]</text>
<text xml:space="preserve" text-anchor="middle" x="167.52" y="-559.38" font-family="Arial" font-size="17.00">Next.js / Caddy</text>
</g>
<!-- access -->
<g id="node2" class="node">
<title>access</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M781.21,-634.32C781.21,-634.32 513.82,-634.32 513.82,-634.32 507.82,-634.32 501.82,-628.32 501.82,-622.32 501.82,-622.32 501.82,-547.44 501.82,-547.44 501.82,-541.44 507.82,-535.44 513.82,-535.44 513.82,-535.44 781.21,-535.44 781.21,-535.44 787.21,-535.44 793.21,-541.44 793.21,-547.44 793.21,-547.44 793.21,-622.32 793.21,-622.32 793.21,-628.32 787.21,-634.32 781.21,-634.32"/>
<text xml:space="preserve" text-anchor="middle" x="647.52" y="-610.38" font-family="Arial" font-size="17.00">AccessPolicyGuard (AccessGuard)</text>
<text xml:space="preserve" text-anchor="middle" x="647.52" y="-589.98" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="647.52" y="-569.58" font-family="Arial" font-size="17.00">NestJS CanActivate /</text>
<text xml:space="preserve" text-anchor="middle" x="647.52" y="-549.18" font-family="Arial" font-size="17.00">APP_GUARD</text>
</g>
<!-- web&#45;&gt;access -->
<g id="edge1" class="edge">
<title>web&#45;&gt;access</title>
<path fill="none" stroke="#a52a21" d="M238.6,-584.88C305.28,-584.88 407.23,-584.88 492.66,-584.88"/>
<polygon fill="#a52a21" stroke="#a52a21" points="492.62,-587.33 499.62,-584.88 492.62,-582.43 492.62,-587.33"/>
<text xml:space="preserve" text-anchor="middle" x="369.96" y="-607.38" font-family="Arial" font-size="13.00">Solicitudes de la API</text>
<text xml:space="preserve" text-anchor="middle" x="369.96" y="-591.78" font-family="Arial" font-size="13.00">[HTTP interno; JSON y cookie HttpOnly]</text>
</g>
<!-- validation -->
<g id="node3" class="node">
<title>validation</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M1216.28,-634.32C1216.28,-634.32 1036.75,-634.32 1036.75,-634.32 1030.75,-634.32 1024.75,-628.32 1024.75,-622.32 1024.75,-622.32 1024.75,-547.44 1024.75,-547.44 1024.75,-541.44 1030.75,-535.44 1036.75,-535.44 1036.75,-535.44 1216.28,-535.44 1216.28,-535.44 1222.28,-535.44 1228.28,-541.44 1228.28,-547.44 1228.28,-547.44 1228.28,-622.32 1228.28,-622.32 1228.28,-628.32 1222.28,-634.32 1216.28,-634.32"/>
<text xml:space="preserve" text-anchor="middle" x="1126.52" y="-610.38" font-family="Arial" font-size="17.00">ValidationPipe</text>
<text xml:space="preserve" text-anchor="middle" x="1126.52" y="-589.98" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="1126.52" y="-569.58" font-family="Arial" font-size="17.00">NestJS / class&#45;validator</text>
<text xml:space="preserve" text-anchor="middle" x="1126.52" y="-549.18" font-family="Arial" font-size="17.00">/ class&#45;transformer</text>
</g>
<!-- access&#45;&gt;validation -->
<g id="edge2" class="edge">
<title>access&#45;&gt;validation</title>
<path fill="none" stroke="#a52a21" d="M793.83,-584.88C865.34,-584.88 949.96,-584.88 1015.97,-584.88"/>
<polygon fill="#a52a21" stroke="#a52a21" points="1015.82,-587.33 1022.82,-584.88 1015.82,-582.43 1015.82,-587.33"/>
<text xml:space="preserve" text-anchor="middle" x="908.98" y="-607.38" font-family="Arial" font-size="13.00">Autoriza antes de validar el cuerpo</text>
<text xml:space="preserve" text-anchor="middle" x="908.98" y="-591.78" font-family="Arial" font-size="13.00">[Pipeline NestJS; contexto local]</text>
</g>
<!-- problems -->
<g id="node9" class="node">
<title>problems</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M979.17,-454.24C979.17,-454.24 795.86,-454.24 795.86,-454.24 789.86,-454.24 783.86,-448.24 783.86,-442.24 783.86,-442.24 783.86,-367.36 783.86,-367.36 783.86,-361.36 789.86,-355.36 795.86,-355.36 795.86,-355.36 979.17,-355.36 979.17,-355.36 985.17,-355.36 991.17,-361.36 991.17,-367.36 991.17,-367.36 991.17,-442.24 991.17,-442.24 991.17,-448.24 985.17,-454.24 979.17,-454.24"/>
<text xml:space="preserve" text-anchor="middle" x="887.52" y="-430.3" font-family="Arial" font-size="17.00">ProblemDetailsFilter</text>
<text xml:space="preserve" text-anchor="middle" x="887.52" y="-409.9" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="887.52" y="-389.5" font-family="Arial" font-size="17.00">NestJS ExceptionFilter /</text>
<text xml:space="preserve" text-anchor="middle" x="887.52" y="-369.1" font-family="Arial" font-size="17.00">APP_FILTER</text>
</g>
<!-- access&#45;&gt;problems -->
<g id="edge10" class="edge">
<title>access&#45;&gt;problems</title>
<path fill="none" stroke="#a52a21" d="M628.6,-534.96C624.51,-515.93 624.4,-494.96 636.18,-479.24 653.66,-455.92 716.68,-437.54 775.24,-425"/>
<polygon fill="#a52a21" stroke="#a52a21" points="775.64,-427.42 781.98,-423.58 774.63,-422.62 775.64,-427.42"/>
<text xml:space="preserve" text-anchor="middle" x="743.85" y="-498.74" font-family="Arial" font-size="13.00">Propaga denegaciones de acceso</text>
<text xml:space="preserve" text-anchor="middle" x="743.85" y="-483.14" font-family="Arial" font-size="13.00">[Excepciones NestJS; captura global]</text>
</g>
<!-- controllers -->
<g id="node4" class="node">
<title>controllers</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M183.03,-444.04C183.03,-444.04 12,-444.04 12,-444.04 6,-444.04 0,-438.04 0,-432.04 0,-432.04 0,-377.56 0,-377.56 0,-371.56 6,-365.56 12,-365.56 12,-365.56 183.03,-365.56 183.03,-365.56 189.03,-365.56 195.03,-371.56 195.03,-377.56 195.03,-377.56 195.03,-432.04 195.03,-432.04 195.03,-438.04 189.03,-444.04 183.03,-444.04"/>
<text xml:space="preserve" text-anchor="middle" x="97.52" y="-420.1" font-family="Arial" font-size="17.00">Controladores y DTOs</text>
<text xml:space="preserve" text-anchor="middle" x="97.52" y="-399.7" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="97.52" y="-379.3" font-family="Arial" font-size="17.00">NestJS / TypeScript</text>
</g>
<!-- validation&#45;&gt;controllers -->
<g id="edge3" class="edge">
<title>validation&#45;&gt;controllers</title>
<path fill="none" stroke="#a52a21" d="M1024.09,-565.37C978.99,-554.14 926.79,-536.74 884.61,-510.44 868.52,-500.41 872.7,-487.26 855.52,-479.24 761.35,-435.27 491.82,-465.57 388.52,-454.24 327.02,-447.5 258.76,-436.33 203.82,-426.42"/>
<polygon fill="#a52a21" stroke="#a52a21" points="204.28,-424.01 196.96,-425.17 203.41,-428.83 204.28,-424.01"/>
<text xml:space="preserve" text-anchor="middle" x="987.56" y="-498.74" font-family="Arial" font-size="13.00">Entrega DTO validado</text>
<text xml:space="preserve" text-anchor="middle" x="987.56" y="-483.14" font-family="Arial" font-size="13.00">[Objetos TypeScript; memoria local]</text>
</g>
<!-- validation&#45;&gt;problems -->
<g id="edge11" class="edge">
<title>validation&#45;&gt;problems</title>
<path fill="none" stroke="#a52a21" d="M1123.22,-534.85C1119.62,-515.46 1112.47,-494.26 1098.52,-479.24 1072.62,-451.37 1035.6,-434.07 999.77,-423.34"/>
<polygon fill="#a52a21" stroke="#a52a21" points="1000.53,-421.01 993.12,-421.44 999.18,-425.72 1000.53,-421.01"/>
<text xml:space="preserve" text-anchor="middle" x="1223.88" y="-498.74" font-family="Arial" font-size="13.00">Propaga errores de validación</text>
<text xml:space="preserve" text-anchor="middle" x="1223.88" y="-483.14" font-family="Arial" font-size="13.00">[Excepciones NestJS; captura global]</text>
</g>
<!-- domain -->
<g id="node5" class="node">
<title>domain</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M570.54,-444.04C570.54,-444.04 416.49,-444.04 416.49,-444.04 410.49,-444.04 404.49,-438.04 404.49,-432.04 404.49,-432.04 404.49,-377.56 404.49,-377.56 404.49,-371.56 410.49,-365.56 416.49,-365.56 416.49,-365.56 570.54,-365.56 570.54,-365.56 576.54,-365.56 582.54,-371.56 582.54,-377.56 582.54,-377.56 582.54,-432.04 582.54,-432.04 582.54,-438.04 576.54,-444.04 570.54,-444.04"/>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-420.1" font-family="Arial" font-size="17.00">Módulos de dominio</text>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-399.7" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-379.3" font-family="Arial" font-size="17.00">NestJS / servicios</text>
</g>
<!-- controllers&#45;&gt;domain -->
<g id="edge4" class="edge">
<title>controllers&#45;&gt;domain</title>
<path fill="none" stroke="#a52a21" d="M195.66,-404.8C256.58,-404.8 334.59,-404.8 395.5,-404.8"/>
<polygon fill="#a52a21" stroke="#a52a21" points="395.46,-407.25 402.46,-404.8 395.46,-402.35 395.46,-407.25"/>
<text xml:space="preserve" text-anchor="middle" x="299.76" y="-427.3" font-family="Arial" font-size="13.00">Invoca casos de uso</text>
<text xml:space="preserve" text-anchor="middle" x="299.76" y="-411.7" font-family="Arial" font-size="13.00">[Métodos TypeScript; Promise]</text>
</g>
<!-- ports -->
<g id="node6" class="node">
<title>ports</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M347.35,-258.56C347.35,-258.56 117.68,-258.56 117.68,-258.56 111.68,-258.56 105.68,-252.56 105.68,-246.56 105.68,-246.56 105.68,-171.68 105.68,-171.68 105.68,-165.68 111.68,-159.68 117.68,-159.68 117.68,-159.68 347.35,-159.68 347.35,-159.68 353.35,-159.68 359.35,-165.68 359.35,-171.68 359.35,-171.68 359.35,-246.56 359.35,-246.56 359.35,-252.56 353.35,-258.56 347.35,-258.56"/>
<text xml:space="preserve" text-anchor="middle" x="232.52" y="-234.62" font-family="Arial" font-size="17.00">GradeSource / AgendaSource</text>
<text xml:space="preserve" text-anchor="middle" x="232.52" y="-214.22" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="232.52" y="-193.82" font-family="Arial" font-size="17.00">Interfaces TypeScript /</text>
<text xml:space="preserve" text-anchor="middle" x="232.52" y="-173.42" font-family="Arial" font-size="17.00">tokens DI</text>
</g>
<!-- domain&#45;&gt;ports -->
<g id="edge5" class="edge">
<title>domain&#45;&gt;ports</title>
<path fill="none" stroke="#a52a21" d="M403.94,-391.63C360.91,-381.62 311.41,-363.42 277.36,-330.36 260.07,-313.57 249.38,-289.49 242.8,-267.28"/>
<polygon fill="#a52a21" stroke="#a52a21" points="245.2,-266.75 240.97,-260.66 240.48,-268.06 245.2,-266.75"/>
<text xml:space="preserve" text-anchor="middle" x="381.44" y="-318.66" font-family="Arial" font-size="13.00">Consulta fuentes de notas y agenda</text>
<text xml:space="preserve" text-anchor="middle" x="381.44" y="-303.06" font-family="Arial" font-size="13.00">[Interfaces y tokens DI; llamadas</text>
<text xml:space="preserve" text-anchor="middle" x="381.44" y="-287.46" font-family="Arial" font-size="13.00">locales]</text>
</g>
<!-- storage -->
<g id="node7" class="node">
<title>storage</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M583.76,-258.56C583.76,-258.56 403.27,-258.56 403.27,-258.56 397.27,-258.56 391.27,-252.56 391.27,-246.56 391.27,-246.56 391.27,-171.68 391.27,-171.68 391.27,-165.68 397.27,-159.68 403.27,-159.68 403.27,-159.68 583.76,-159.68 583.76,-159.68 589.76,-159.68 595.76,-165.68 595.76,-171.68 595.76,-171.68 595.76,-246.56 595.76,-246.56 595.76,-252.56 589.76,-258.56 583.76,-258.56"/>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-234.62" font-family="Arial" font-size="17.00">FileStorageDriver</text>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-214.22" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-193.82" font-family="Arial" font-size="17.00">Interfaz TypeScript /</text>
<text xml:space="preserve" text-anchor="middle" x="493.52" y="-173.42" font-family="Arial" font-size="17.00">LocalDiskStorageDriver</text>
</g>
<!-- domain&#45;&gt;storage -->
<g id="edge6" class="edge">
<title>domain&#45;&gt;storage</title>
<path fill="none" stroke="#a52a21" d="M493.52,-365.07C493.52,-337.1 493.52,-298.87 493.52,-267.38"/>
<polygon fill="#a52a21" stroke="#a52a21" points="495.97,-267.63 493.52,-260.63 491.07,-267.63 495.97,-267.63"/>
<text xml:space="preserve" text-anchor="middle" x="596.11" y="-310.86" font-family="Arial" font-size="13.00">Gestiona archivos autorizados</text>
<text xml:space="preserve" text-anchor="middle" x="596.11" y="-295.26" font-family="Arial" font-size="13.00">[put / getStream / remove; Promise]</text>
</g>
<!-- pool -->
<g id="node8" class="node">
<title>pool</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M829.74,-248.36C829.74,-248.36 665.29,-248.36 665.29,-248.36 659.29,-248.36 653.29,-242.36 653.29,-236.36 653.29,-236.36 653.29,-181.88 653.29,-181.88 653.29,-175.88 659.29,-169.88 665.29,-169.88 665.29,-169.88 829.74,-169.88 829.74,-169.88 835.74,-169.88 841.74,-175.88 841.74,-181.88 841.74,-181.88 841.74,-236.36 841.74,-236.36 841.74,-242.36 835.74,-248.36 829.74,-248.36"/>
<text xml:space="preserve" text-anchor="middle" x="747.52" y="-224.42" font-family="Arial" font-size="17.00">Pool de PostgreSQL</text>
<text xml:space="preserve" text-anchor="middle" x="747.52" y="-204.02" font-family="Arial" font-size="17.00">[Componente]</text>
<text xml:space="preserve" text-anchor="middle" x="747.52" y="-183.62" font-family="Arial" font-size="17.00">pg / DatabaseService</text>
</g>
<!-- domain&#45;&gt;pool -->
<g id="edge7" class="edge">
<title>domain&#45;&gt;pool</title>
<path fill="none" stroke="#a52a21" d="M583.03,-390.55C624.3,-380.3 671.2,-362.22 703.52,-330.36 723.29,-310.87 734.24,-281.78 740.27,-257.1"/>
<polygon fill="#a52a21" stroke="#a52a21" points="742.63,-257.76 741.8,-250.39 737.85,-256.67 742.63,-257.76"/>
<text xml:space="preserve" text-anchor="middle" x="843.06" y="-310.86" font-family="Arial" font-size="13.00">Ejecuta SQL y transacciones</text>
<text xml:space="preserve" text-anchor="middle" x="843.06" y="-295.26" font-family="Arial" font-size="13.00">[pg PoolClient; parámetros separados]</text>
</g>
<!-- domain&#45;&gt;problems -->
<g id="edge12" class="edge">
<title>domain&#45;&gt;problems</title>
<path fill="none" stroke="#a52a21" d="M582.92,-404.8C639.84,-404.8 714.05,-404.8 774.97,-404.8"/>
<polygon fill="#a52a21" stroke="#a52a21" points="774.96,-407.25 781.96,-404.8 774.96,-402.35 774.96,-407.25"/>
<text xml:space="preserve" text-anchor="middle" x="683.2" y="-427.3" font-family="Arial" font-size="13.00">Propaga errores del recorrido</text>
<text xml:space="preserve" text-anchor="middle" x="683.2" y="-411.7" font-family="Arial" font-size="13.00">[Excepciones; captura global]</text>
</g>
<!-- files -->
<g id="node11" class="node">
<title>files</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M564.77,-78.48C564.77,-78.48 418.26,-78.48 418.26,-78.48 412.26,-78.48 406.26,-72.48 406.26,-66.48 406.26,-66.48 406.26,-12 406.26,-12 406.26,-6 412.26,0 418.26,0 418.26,0 564.77,0 564.77,0 570.77,0 576.77,-6 576.77,-12 576.77,-12 576.77,-66.48 576.77,-66.48 576.77,-72.48 570.77,-78.48 564.77,-78.48"/>
<text xml:space="preserve" text-anchor="middle" x="491.52" y="-54.54" font-family="Arial" font-size="17.00">Archivos privados</text>
<text xml:space="preserve" text-anchor="middle" x="491.52" y="-34.14" font-family="Arial" font-size="17.00">[Almacenamiento]</text>
<text xml:space="preserve" text-anchor="middle" x="491.52" y="-13.74" font-family="Arial" font-size="17.00">Volumen /data/files</text>
</g>
<!-- storage&#45;&gt;files -->
<g id="edge9" class="edge">
<title>storage&#45;&gt;files</title>
<path fill="none" stroke="#a52a21" d="M492.93,-159.11C492.66,-136.54 492.35,-109.87 492.08,-87.52"/>
<polygon fill="#a52a21" stroke="#a52a21" points="494.53,-87.66 492,-80.69 489.63,-87.72 494.53,-87.66"/>
<text xml:space="preserve" text-anchor="middle" x="603.18" y="-122.98" font-family="Arial" font-size="13.00">Persiste y recupera contenido</text>
<text xml:space="preserve" text-anchor="middle" x="603.18" y="-107.38" font-family="Arial" font-size="13.00">[E/S del sistema de archivos; streams]</text>
</g>
<!-- db -->
<g id="node10" class="node">
<title>db</title>
<path fill="none" stroke="black" stroke-width="1.4" d="M818.51,-78.48C818.51,-78.48 680.52,-78.48 680.52,-78.48 674.52,-78.48 668.52,-72.48 668.52,-66.48 668.52,-66.48 668.52,-12 668.52,-12 668.52,-6 674.52,0 680.52,0 680.52,0 818.51,0 818.51,0 824.51,0 830.51,-6 830.51,-12 830.51,-12 830.51,-66.48 830.51,-66.48 830.51,-72.48 824.51,-78.48 818.51,-78.48"/>
<text xml:space="preserve" text-anchor="middle" x="749.52" y="-54.54" font-family="Arial" font-size="17.00">PostgreSQL</text>
<text xml:space="preserve" text-anchor="middle" x="749.52" y="-34.14" font-family="Arial" font-size="17.00">[Almacenamiento]</text>
<text xml:space="preserve" text-anchor="middle" x="749.52" y="-13.74" font-family="Arial" font-size="17.00">PostgreSQL 18</text>
</g>
<!-- pool&#45;&gt;db -->
<g id="edge8" class="edge">
<title>pool&#45;&gt;db</title>
<path fill="none" stroke="#a52a21" d="M747.98,-169.18C748.27,-144.82 748.65,-113.27 748.95,-87.47"/>
<polygon fill="#a52a21" stroke="#a52a21" points="751.4,-87.51 749.04,-80.48 746.5,-87.45 751.4,-87.51"/>
<text xml:space="preserve" text-anchor="middle" x="848.11" y="-122.98" font-family="Arial" font-size="13.00">Lee y escribe con rol limitado</text>
<text xml:space="preserve" text-anchor="middle" x="848.11" y="-107.38" font-family="Arial" font-size="13.00">[Protocolo PostgreSQL TCP 5432]</text>
</g>
<!-- problems&#45;&gt;web -->
<g id="edge13" class="edge">
<title>problems&#45;&gt;web</title>
<path fill="none" stroke="#a52a21" d="M783.27,-423.85C728.35,-433.21 659.84,-444.66 598.52,-454.24 521.95,-466.2 500.76,-459 425.95,-479.24 363.84,-496.05 296.56,-523.61 246.21,-546.23"/>
<polygon fill="#a52a21" stroke="#a52a21" points="245.35,-543.94 239.98,-549.05 247.36,-548.4 245.35,-543.94"/>
<text xml:space="preserve" text-anchor="middle" x="522.23" y="-498.74" font-family="Arial" font-size="13.00">Devuelve la respuesta de error</text>
<text xml:space="preserve" text-anchor="middle" x="522.23" y="-483.14" font-family="Arial" font-size="13.00">[HTTP; application/problem+json]</text>
</g>
</g>
</svg>

</details>

| Componente                 | Evidencia real en el código                                                                                                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autorización               | `apps/api/src/modules/identity/access.guard.ts`; `apps/api/src/modules/identity/identity.module.ts`.                                                                                                  |
| Filtro y contrato de error | `apps/api/src/config/problem-details.filter.ts`; `apps/api/src/config/problem-details.ts`; registro `APP_FILTER` en `apps/api/src/app.module.ts`.                                                     |
| Validación y DTOs          | `apps/api/src/config/validation.ts`; registro `APP_PIPE` en `apps/api/src/app.module.ts`; `login.dto.ts`, `assignment.dto.ts`, `submission.dto.ts`, `course.dto.ts` y `roster.dto.ts` en sus módulos. |
| Dominio y puertos          | `apps/api/src/modules/assignments/assignments.module.ts`; `apps/api/src/contracts/grade-source.ts`; `apps/api/src/contracts/agenda-source.ts`; consumidores en GradebookService y CalendarService.    |
| Archivos y base            | `apps/api/src/modules/files/storage.driver.ts`; `apps/api/src/modules/files/files.module.ts`; `apps/api/src/infrastructure/database/database.service.ts`.                                             |

El SVG vectorial se incluye dentro de este mismo Markdown, además de incorporarse al PDF, para mantener la entrega limitada a los dos archivos solicitados.

### Arquitectura limpia (hexagonal) y principios SOLID

La implementación presenta **separación modular y puertos concretos**, no una arquitectura hexagonal pura en todos sus módulos. Varios servicios usan NestJS y SQL directamente. Los ejemplos siguientes describen lo que existe en el código, con sus límites:

| Principio o concepto                          | Ejemplo real y ruta                                                                                                                                                                                                                                                      | Qué demuestra y qué no demuestra                                                                                                                                                                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SRP: responsabilidades por dominio            | `apps/api/src/modules/assignments/assignments.module.ts`, `apps/api/src/modules/quizzes/quizzes.module.ts`, `apps/api/src/modules/files/files.module.ts`                                                                                                                 | Los módulos reúnen controladores y proveedores de tareas, cuestionarios y archivos respectivamente. NestJS organiza responsabilidades; no prueba que cada clase tenga una única razón de cambio.                                                                                                   |
| Puertos de lectura y DIP                      | `apps/api/src/contracts/grade-source.ts`: `GradeSource`, `GRADE_SOURCE`; `apps/api/src/contracts/agenda-source.ts`: `AgendaSource`, `AGENDA_SOURCE`                                                                                                                      | Definen operaciones y tipos para consultar notas y agenda sin acoplar el contrato a la tabla concreta de tareas. No todos los archivos de contracts son puertos: `rich-text.ts` contiene validación y sanitización.                                                                                |
| Adaptadores e inyección de puertos            | `apps/api/src/modules/assignments/assignments.module.ts` registra `AssignmentGradesSource` y `AssignmentAgendaSource` con `useExisting`; `apps/api/src/modules/gradebook/gradebook.service.ts` y `apps/api/src/modules/calendar/calendar.service.ts` consumen los tokens | Hay inversión de dependencias para las fuentes de tareas. Los consumidores aún inyectan `QuizGradesSource` y `QuizAgendaSource` como clases concretas: el desacoplamiento es parcial.                                                                                                              |
| DIP y OCP en almacenamiento                   | `apps/api/src/modules/files/storage.driver.ts`: `FileStorageDriver`, `FILE_STORAGE_DRIVER`, `LocalDiskStorageDriver`; `apps/api/src/modules/files/files.service.ts`; `apps/api/src/modules/files/files.module.ts`                                                        | FilesService recibe el contrato mediante un token; FilesModule enlaza el driver de disco. Un adaptador S3 podría implementar put/getStream/remove y sustituirse en la composición. S3 no está implementado.                                                                                        |
| ISP: contratos pequeños                       | `apps/api/src/contracts/agenda-source.ts`, `apps/api/src/contracts/grade-source.ts`, `apps/api/src/modules/files/storage.driver.ts`                                                                                                                                      | La agenda pide upcoming; notas pide items/entries; almacenamiento pide put/getStream/remove. Los consumidores no necesitan una interfaz única con todas las operaciones del LMS.                                                                                                                   |
| LSP: sustitución como obligación del contrato | `apps/api/src/modules/files/storage.driver.ts`                                                                                                                                                                                                                           | LocalDiskStorageDriver implementa el contrato. Otro driver debe preservar las promesas de esas operaciones; con un solo adaptador implementado no se afirma una prueba de sustitución entre varios proveedores.                                                                                    |
| SRP y autorización por defecto denegada       | `apps/api/src/modules/identity/access.guard.ts`: **AccessGuard**; `apps/api/src/modules/identity/access.policy.ts`; registro APP_GUARD en `apps/api/src/modules/identity/identity.module.ts`                                                                             | El guard lee la política, rechaza handlers sin política, verifica origen de mutaciones, sesión y permiso, y entrega el principal al recorrido. AccessPolicyGuard es la etiqueta funcional del C4; el nombre de clase real es AccessGuard. La autorización por objeto se completa en los servicios. |
| Límite de la separación hexagonal             | `apps/api/src/modules/courses/courses.service.ts`, `apps/api/src/infrastructure/database/database.service.ts`                                                                                                                                                            | withCourseAccess y el pool centralizan autorización y transacciones, pero los servicios de aplicación conocen SQL y tipos de pg; no hay un repositorio abstracto independiente para todo el dominio.                                                                                               |

### Decisiones de arquitectura (ADR)

Estos ADR documentan decisiones implementadas y sus compensaciones; no sustituyen los registros históricos de `docs/decisions/`.

- [ADR 001 — Sesiones opacas en lugar de JWT](../arquitectura/adr/001-sesiones-opacas.md).
- [ADR 002 — SQL parametrizado con pg y node-pg-migrate en lugar de ORM](../arquitectura/adr/002-sql-parametrizado.md).
- [ADR 003 — Monorepo pnpm](../arquitectura/adr/003-monorepo-pnpm.md).

---

## 4. Modelo de datos

El esquema `auluniva` (31 migraciones en `apps/api/migrations/` hasta `1796150000000-notifications.js`) agrupa las entidades principales acotadas por `institution_id`:

```mermaid
erDiagram
  institutions ||--o| installation_settings : "institucion activa"
  institutions ||--o{ users : "via memberships"
  institutions ||--o{ institution_memberships : "tiene"
  users ||--o{ institution_memberships : "pertenece"
  users ||--o{ sessions : "abre"

  institutions ||--o{ organizational_units : "estructura"
  institutions ||--o{ subjects : "catalogo"
  institutions ||--o{ academic_periods : "planifica"
  institutions ||--o{ courses : "ofrece"
  courses ||--o{ teaching_grants : "autoriza"
  courses ||--o{ course_enrollments : "matricula"
  student_accounts ||--o{ course_enrollments : "cursa"

  courses ||--o{ course_units : "organiza"
  courses ||--o{ course_materials : "publica"
  courses ||--o{ stored_files : "almacena"
  course_materials }o--o| stored_files : "adjunta"

  courses ||--o{ course_assignments : "asigna"
  course_units ||--o{ course_assignments : "contiene"
  course_assignments ||--o{ assignment_submissions : "recibe"
  assignment_submissions ||--o{ submission_attachments : "congela"
  stored_files ||--o{ submission_attachments : "referencia"
  assignment_submissions ||--o| submission_feedback : "devolucion"
  assignment_submissions ||--o{ submission_grade_revisions : "califica"

  courses ||--o{ course_quizzes : "evalua"
  course_quizzes ||--o{ course_quiz_items : "incluye"
  course_quiz_questions ||--o{ course_quiz_items : "reutiliza"
  course_quizzes ||--o{ quiz_attempts : "registra"
  quiz_attempts ||--o{ quiz_attempt_answers : "responde"

  courses ||--o{ course_grade_categories : "pondera"
  courses ||--o{ course_forums : "comunica"
  course_forums ||--o{ forum_topics : "contiene"
  forum_topics ||--o{ forum_posts : "hilos"
  institution_memberships ||--o{ notifications : "notifica"
```

---

## 5. Endpoints principales por módulo

Todas las rutas están montadas bajo el prefijo global `/api/v1` definido en `apps/api/src/main.ts`.

| Módulo                        | Rutas principales                                                                                                                                                                                                                                          | Control de acceso                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Health**                    | `GET /health/live`, `GET /health/ready`                                                                                                                                                                                                                    | Pública explícita                                                                     |
| **Installation**              | `GET /installation/institution`, `POST /installation/institution`                                                                                                                                                                                          | Pública / `SETUP_TOKEN` (una sola vez)                                                |
| **Identity**                  | `GET /identity/setup`, `POST /identity/administrator`, `POST /identity/login`, `GET /identity/session`, `POST /identity/logout`                                                                                                                            | Pública / `SETUP_TOKEN` / `session:read`                                              |
| **Organization**              | `GET /organization/units`, `GET /organization/units/:id`, `POST /organization/units`, `PATCH /organization/units/:id`                                                                                                                                      | `organization:read`, `create`, `update`, `reparent`                                   |
| **Responsibilities**          | `GET/POST /responsibilities`, `PATCH /responsibilities/:id`, `POST /responsibilities/:id/invitation`, `POST /responsibilities/activate`                                                                                                                    | Administración / activación por token                                                 |
| **Teachers & Teaching**       | `GET/POST/PATCH /teachers`, `GET/POST/PATCH /teaching/accounts`, `GET/POST/PATCH /teaching/grants`, `POST /teaching/activate`                                                                                                                              | `teacher:*`, `teaching:*` / token                                                     |
| **Subjects & Academics**      | `GET/POST/PATCH /subjects`, `GET/POST/PATCH /academics/periods`, `GET/POST/PATCH /academics/groups`, `GET/POST/PATCH /academics/groups/:groupId/members`                                                                                                   | `subject:*`, `period:*`, `offering:*`, `group:*`                                      |
| **Students**                  | `GET/POST/PATCH /students/accounts`, `GET/POST/PATCH /students/enrollments`, `POST /students/activate`                                                                                                                                                     | `student:read`, `student:manage` / token                                              |
| **Courses & Structure**       | `GET/POST/PATCH /courses`, `GET /courses/overview`, `GET /courses/:id/student-preview`, `GET/PATCH /courses/:courseId/structure`, `GET/POST/PATCH /courses/:courseId/units`, `POST .../move`                                                               | `course:read`, `create`, `update`, `preview`, `structure`                             |
| **Announcements**             | `GET/POST/PATCH /courses/:courseId/announcements`                                                                                                                                                                                                          | `course:read`, `announcement:manage`                                                  |
| **Assignments & Submissions** | `GET/POST/PATCH /courses/:courseId/assignments`, `GET .../my-response`, `POST .../my-response/draft`, `POST .../my-response/send`, `GET .../received-responses`, `GET .../review-roster`, `POST .../feedback`, `POST .../grade`                            | `course:read`, `assignment:manage`, `submission:write`, `review`, `feedback`, `grade` |
| **Files & Materials**         | `POST /courses/:courseId/files`, `GET /courses/:courseId/files/:fileId/download`, `GET/POST/PATCH/DELETE /courses/:courseId/materials`, `GET/PUT .../submissions/:submissionId/attachments`                                                                | `course:read`, `course:structure`, dueño o `submission:review` (solo `submitted`)     |
| **Quizzes**                   | `GET/POST/PATCH/DELETE /courses/:courseId/quiz-bank`, `GET/POST/PATCH /courses/:courseId/quizzes`, `PUT .../items`, `POST .../attempts`, `PATCH .../answers/:qId`, `POST .../submit`, `GET .../statistics`, `GET .../essays`, `POST .../essays/:qId/grade` | `course:read`, `quiz:manage`, `quiz:grade`                                            |
| **Gradebook**                 | `GET /courses/:courseId/gradebook`, `GET .../gradebook/me`, `GET .../gradebook/csv`, `PUT .../gradebook/categories`                                                                                                                                        | `course:read`, `submission:review` / `quiz:grade`                                     |
| **Calendar**                  | `GET /calendar/events`                                                                                                                                                                                                                                     | `course:read` (filtrado por rol/cursos)                                               |
| **Forums**                    | `GET/POST /courses/:courseId/forums`, `GET/POST .../:forumId/topics`, `GET .../:topicId`, `POST .../:topicId/posts`, `PATCH .../:topicId`, `PATCH .../posts/:postId`                                                                                       | `course:read`, moderación `course:structure`/`announcement:manage`                    |
| **Notifications**             | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`                                                                                                                                                                       | `course:read` (estrictamente acotado al usuario en sesión)                            |
| **Appearance / Studio**       | `GET /appearance`, `GET /appearance/manage`, `GET /appearance/studio`, `GET /appearance/revisions`, `PATCH /appearance/draft`, `POST /appearance/draft/discard`, `POST /appearance/draft/publish`                                                          | Pública (tema publicado) / `appearance:read`, `appearance:update`                     |

---

## 6. Seguridad

### Controles implementados y verificados

- **Política por defecto denegada:** `AccessGuard` (etiqueta funcional AccessPolicyGuard en C4) rechaza cualquier ruta sin permiso o anotación `@PublicRoute()`.
- **Autenticación y sesiones:** contraseñas con `scrypt` y sal aleatoria; sesiones opacas de 8 horas guardadas solo como hash SHA-256 en PostgreSQL; cookie `HttpOnly`, `SameSite=Lax` (con `Secure` y prefijo `__Host-` en producción); cuotas persistentes de intentos fallidos por correo e IP.
- **Protección CSRF y cabeceras:** mutaciones privadas validan `Origin === WEB_ORIGIN` y `X-Auluniva-Client`; middleware de API fija `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: no-referrer`.
- **Autorización por objeto y concurrencia:** cada operación crítica revalida sesión, cuenta activa y concesión tras el bloqueo transaccional en PostgreSQL (`withCourseAccess` / bloqueos asesores), evitando escaladas, IDOR y carreras entre revocación y escritura.
- **Archivos y adjuntos:** tope de 25 MB, validación de tipo real por _magic bytes_, descarga únicamente vía API con permiso en cada petición; los adjuntos de entrega (`purpose = 'submission'`) solo los descarga su dueño o un revisor con `submission:review` cuando la entrega está en estado `submitted` (borradores y archivos sin vincular devuelven `403`).
- **Mínimo privilegio en PostgreSQL:** la API opera con el rol `auluniva_app` sin privilegios de superusuario ni `DDL`; las migraciones usan `auluniva_owner` mediante `.env.migration` separado.
- **Integridad de entregas y calificaciones:** triggers SQL impiden alterar entregas enviadas; las calificaciones son revisiones de solo anexado con motivo, autor y fecha; las respuestas de cuestionarios no exponen claves de corrección antes de la política configurada.

### Calidad y controles verificados en main

- **RFC 7807:** ProblemDetailsFilter responde `application/problem+json` con `type`, `title`, `status`, `detail` e `instance` cuando corresponde. Conserva `message`, `errorCode`, `statusCode` y `error` para la compatibilidad web. La instancia usa la plantilla de ruta, no un identificador privado; las rutas ajenas a `/api/v1` mantienen el 404 HTML de Express.
- **DTOs estrictos:** login, creación/edición de tareas, borrador/envío de entregas, creación de cursos e importación de estudiantes usan `ValidationPipe` con `whitelist`, `forbidNonWhitelisted` y `transform`. Se conserva la validación de dominio; los demás endpoints, incluida la importación de docentes y asignaturas, siguen con validación manual.
- **CORS:** se permite únicamente `WEB_ORIGIN` con credenciales. CORS no sustituye las comprobaciones de origen, cabecera propia, sesión ni permisos; la web continúa usando el mismo origen. Evidencia: `apps/api/src/config/cors.ts` y `apps/api/src/main.ts`.
- **Redes Compose:** `edge` conecta Caddy, web y API; `backend` conecta API, migrate y PostgreSQL. En la prueba local web no resuelve postgres, mientras API sí. La separación de redes complementa la autorización; no demuestra que los contenedores sean invulnerables.

Estos controles y las cifras de cobertura corresponden a la revisión local de [calidad-api.md](calidad-api.md), que declara expresamente que los cambios de esa ronda no están desplegados. No se atribuyen automáticamente al servidor público.

### Alcance y evolución

El cambio de contraseña y la recuperación administrada están implementados en `apps/api/src/modules/identity/password.service.ts`. MFA, recuperación por correo, verificación de correo, un driver S3, auditoría consultable, retención institucional y multitenancy completo son evoluciones fuera del alcance verificado. La cobertura no acredita su implementación ni elimina la necesidad de revisar copias de seguridad y configuración operativa.

---

## 7. Pruebas, cobertura y rendimiento medidos

### 7.1 Calidad de API

Resultados locales del 28 de noviembre de 2026, registrados en [calidad-api.md](calidad-api.md), sobre la revisión de calidad con main integrado. Esta ronda documental reproduce la evidencia; no vuelve a ejecutar las suites ni la carga.

| Indicador                                   | Resultado real                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| Suites de API bajo c8, ejecutadas una a una | **361 de 361 pruebas**                                                     |
| Cobertura de líneas                         | **93,08 %**: 12.846 de 13.801 líneas, 127 archivos de src, sin exclusiones |
| Cobertura de ramas                          | **88,01 %**                                                                |
| Cobertura de funciones                      | **95,58 %**                                                                |
| test:unit                                   | 206 de 206                                                                 |
| test:integration                            | 11 de 11                                                                   |
| Lint y comprobación de tipos                | Correctos en la ejecución documentada                                      |

Los conjuntos unitario, de integración y de cobertura se solapan: no se suman para presentar un total mayor. La cobertura V8 cuenta importaciones y declaraciones al cargar módulos; por eso debe leerse junto a ramas y funciones. El informe identifica menor cobertura en `main.ts` (0 % en esa captura), `calendar.service.ts` (28,71 %), `quiz-agenda.source.ts` (40 %) y `calendar.controller.ts` (60 %). CI tiene preparado el artefacto `cobertura-api`, pero el informe no acredita una ejecución del paso de cobertura en GitHub.

### 7.2 Latencias por ruta

Fuente: [rendimiento.md](rendimiento.md). Medición del **28 de noviembre de 2026, 05:31:21 UTC (01:31:21 de La Paz)**. Generador y servidor en el mismo equipo: Windows 10.0.26300 x64, Node 24.21.0, Ryzen 5 8500G, 12 CPU lógicas y 31,1 GiB de RAM. Destino `http://127.0.0.1:3400`; **20 conexiones, 15 s por ruta**, HTTP/1.1, pipelining 1 y una sesión estudiantil demo compartida.

| Ruta                     | p50 ms | p95 ms | p99 ms |   req/s | Respuestas |
| ------------------------ | -----: | -----: | -----: | ------: | ---------: |
| /api/v1/health/ready     |   8.58 |  14.11 |  21.17 | 2219.87 |      33290 |
| /                        |  62.47 |  95.88 | 154.08 |  297.34 |       4460 |
| /api/v1/courses          |  88.09 | 109.75 | 123.08 |  222.00 |       3330 |
| /aula                    |  52.71 |  80.29 | 119.30 |  359.47 |       5392 |
| /api/v1/courses/overview | 120.19 | 157.83 | 181.99 |  160.67 |       2410 |

**Conclusión RNF-07:** cumple en este ensayo local: p95 de salud **14,11 ms** y de cursos **109,75 ms**, ambos inferiores a 200 ms. Todas las rutas terminaron sin errores de conexión, timeouts ni respuestas distintas de HTTP 200. No se extrapola esta conclusión a un número distinto de estudiantes o al VPS público.

La pila aislada `auluniva-perf` usó Docker Desktop e imágenes de producción, sin Caddy ni TLS. La API se ejecutó con `NODE_ENV=development` para aceptar HTTP local; la web, en producción. La semilla tenía seis estudiantes y tres cursos; otras aplicaciones del equipo permanecieron abiertas. Se hizo una petición previa por ruta, sin calentamiento sostenido. Los percentiles son observados, con resolución de 0,01 ms y rango más próximo. `/aula` mide HTML, no ejecución de JavaScript; `/api/v1/courses/overview` mide además los datos del inicio. No se midieron usuarios distintos ni escrituras concurrentes.

### 7.3 Reproducción

Con la pila local y su entorno privado preparados según el informe:

```powershell
pnpm.cmd lint
pnpm.cmd typecheck
pnpm.cmd test:unit
pnpm.cmd test:integration
pnpm.cmd test:coverage
pnpm.cmd perf:check http://127.0.0.1:3400 --connections 20 --duration 15
```

La cobertura necesita PostgreSQL local y el propietario en `apps/api/.env.migration`; el informe navegable se genera en `apps/api/coverage/lcov-report/index.html`. El comando de rendimiento reemplaza su informe: conservar las condiciones de medición junto a las cifras al repetirlo. Las historias Gherkin son criterios de aceptación documentados, no 24 pruebas adicionales ejecutadas.

---

## 8. Despliegue publicado y separación de versiones

**Auluniva está publicado en [https://auluniva.org](https://auluniva.org)** desde el 27 de noviembre de 2026, con HTTPS, HSTS y [Swagger público](https://auluniva.org/api/docs). La evidencia operativa es la sección 6 de [despliegue-auluniva-org.md](despliegue-auluniva-org.md); este documento reproduce el registro y no presenta una nueva comprobación remota como ejecutada.

| Aspecto                               | Estado registrado                                                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sitio                                 | VPS Ubuntu, despliegue Docker con Caddy y certificados Let's Encrypt para auluniva.org y www                                                                  |
| HTTPS y redirecciones                 | HTTP a HTTPS con 308; www al dominio principal con 301, conservando la ruta                                                                                   |
| HSTS observado en el servidor         | `Strict-Transport-Security: max-age=31536000`, sin includeSubDomains ni preload                                                                               |
| HSTS del código de main               | El Caddyfile usa `max-age=15552000; includeSubDomains`; el registro indica que ese cambio todavía no está en el servidor                                      |
| Swagger                               | `/api/docs` y OpenAPI disponibles; 139 operaciones registradas en el despliegue descrito, con `SWAGGER_ENABLED=true`                                          |
| Autenticación                         | `WEB_ORIGIN=https://auluniva.org`, `TRUST_PROXY=true`; sesión Secure/HttpOnly y cuentas privilegiadas no publicadas en portada                                |
| Revisión del servidor                 | `a29a170`, según `/opt/auluniva/REVISION` en el registro operativo                                                                                            |
| Calidad y rendimiento de esta entrega | Revisados en main `d939c04`, con las pruebas y medición **locales** de las secciones 6 y 7; el informe de calidad señala que sus cambios no se han desplegado |

### Contenedores y redes en main

Las imágenes multi-etapa de web y API ejecutan como usuario `node`. Next.js usa salida standalone; NestJS aplica reglas y PostgreSQL conserva los datos. `migrate` usa el propietario y debe finalizar correctamente antes de arrancar API; el rol API conserva permisos limitados. PostgreSQL y los archivos usan volúmenes persistentes, no un directorio público.

En la composición actual, **edge = Caddy, web, API** y **backend = API, migrate, PostgreSQL**. API es el único servicio de ejecución presente en ambas redes; migrate solo requiere backend. Web no resuelve el servicio PostgreSQL en la comprobación local documentada. No se añade `internal: true` ni se afirma un aislamiento distinto del declarado en los Compose. Actualizar el VPS con esas redes recreará contenedores: conservar volúmenes y revisar la operación antes de aplicarla.

### Límites operativos

La publicación del sitio no equivale a verificar todas las tareas de operación. El registro distingue pruebas locales de actualización, vuelta atrás y restauración de las realizadas en el servidor. El driver de archivos implementado es LocalDiskStorageDriver; S3/GCS es una evolución. La política de respaldos, monitoreo, configuración legal y privilegios debe mantenerse por el operador; no se declara completada por las cifras de cobertura ni por el certificado HTTPS.

---

## 9. Manual de usuario breve por rol

Las siguientes capturas fueron tomadas sobre la instancia de demostración en vivo (`http://127.0.0.1:3200`) poblada con `pnpm db:seed:demo`.

### 9.1 Acceso al sistema

Todos los roles ingresan desde `/acceso` con su correo y contraseña. El sistema redirige automáticamente a `/aula` (estudiante) o `/administracion` (docente y administración) y conserva el selector de idioma (`es`/`en`) y pausa de movimiento.

![Pantalla de acceso institucional](capturas/01-acceso.png)

### 9.2 Rol Estudiante (`/aula`)

1. **Inicio personal (`/aula`):** muestra el saludo, el mazo de próximas entregas (_Lo que viene_, hasta 4 tarjetas con enlace al calendario) y las tarjetas de cursos matriculados.
2. **Recorrido del curso (`/aula/cursos/:id`):** pestañas para **Unidades** (con materiales descargables/enlaces, tareas y cuestionarios), **Tareas** (borrador con autoguardado, hasta 5 adjuntos congelados al enviar y recibo con nota/devolución), **Cuestionarios** (pantalla previa de inicio y rendición adaptativa), **Foros** (anuncios de solo lectura y consultas en hilo) y **Mis notas** (promedio en anillo de progreso).
3. **Calendario (`/aula/calendario`) y Notificaciones:** agenda mensual/lista de plazos y campana en el encabezado accesible tanto en escritorio como en móvil a ancho completo.

![Inicio del estudiante](capturas/02-estudiante-inicio.png)

![Recorrido del curso para estudiante](capturas/03-estudiante-curso.png)

![Rendición de cuestionario en curso con mapa de preguntas](capturas/04-estudiante-cuestionario-curso.png)

![Resultado de cuestionario enviado](capturas/05-estudiante-cuestionario-resultado.png)

![Mis notas del estudiante](capturas/06-estudiante-mis-notas.png)

![Foro de consultas con respuestas anidadas](capturas/07-estudiante-foros.png)

![Panel de notificaciones en móvil 375 px](capturas/08-estudiante-notificaciones-movil.png)

### 9.3 Rol Docente (`/administracion`)

El docente accede únicamente a los cursos donde tiene concesión activa (`teaching_grants`). Desde cada curso puede gestionar:

- **Materiales (`/administracion/cursos/:id/materiales`):** subir archivos (arrastrar y soltar con progreso real) o añadir enlaces externos por unidad, publicar o mantener en borrador.
- **Tareas y entregas:** crear tareas con horarios/cierres, revisar el listado de entregas recibidas con atajos `J`/`K`/`N`, descargar adjuntos de entregas enviadas, publicar devoluciones y calificar con historial versionado.
- **Cuestionarios:** administrar banco de preguntas, configurar políticas de intentos/resultados, revisar estadísticas y calificar preguntas de ensayo.
- **Libro de calificaciones (`/administracion/cursos/:id/calificaciones`):** ponderar categorías (tareas/cuestionarios), ver promedios finales y exportar CSV para Excel en español.
- **Foros (`/administracion/cursos/:id/foros`):** crear foros de anuncios o debate y moderar temas/respuestas (`Fijar`, `Cerrar`, `Ocultar`).

![Tabla de corrección docente con entregas recibidas y adjuntos](capturas/09-docente-correccion.png)

![Libro de calificaciones docente](capturas/10-docente-calificaciones.png)

![Gestión docente de materiales y archivos](capturas/11-docente-materiales.png)

### 9.4 Rol Administración (`/administracion`)

La cuenta administradora centraliza la configuración institucional:

- **Inicio (`/administracion`):** indicadores de cursos, estudiantes, docentes, entregas calificadas y actividad reciente.
- **Docentes (`/administracion/docentes`):** invitación individual o por CSV y asignación de cursos con plantillas de acceso.
- **Estudiantes (`/administracion/estudiantes`):** importación masiva desde CSV con vista previa, invitaciones y matrícula masiva desde cada curso.
- **Sedes y áreas (`/administracion/organizacion`), Asignaturas y Periodos:** estructura organizativa, catálogo académico y planificación.
- **Apariencia (`/administracion/apariencia`):** Auluniva Studio para personalizar y publicar el tema institucional.

![Inicio de administración con indicadores en vivo](capturas/12-admin-inicio.png)

![Gestión e invitación de docentes](capturas/13-admin-docentes.png)

![Importación masiva de estudiantes desde CSV](capturas/14-admin-importar-csv.png)

---

## 10. Conclusiones y trabajo futuro

### Conclusiones

- La separación estricta entre `apps/web`, `apps/api` y PostgreSQL con privilegios mínimos permitió crecer por incrementos verificables con autorización explícita y trazabilidad transaccional de los datos académicos.
- El lenguaje visual _Apertura viva 3.0_ unificó el LMS estudiantil y las pantallas operativas con la identidad de la portada pública, manteniendo lienzo blanco, tipografía fluida, objetos volumétricos por tipo de actividad y compatibilidad móvil a 375 px.
- La verificación combinada (pruebas automatizadas con `node --test` + recorridos reales en navegador con datos demo) detectó y corrigió defectos concretos antes de cada integración.

### Trabajo futuro

1. **Editor enriquecido en foros:** integrar el editor de contenido enriquecido compartido una vez consolidado en `main`.
2. **Evolución operativa:** desplegar por separado los cambios locales de calidad ya verificados, ampliar el driver de archivos a S3 y mantener ensayos de restauración; el sitio HTTPS con HSTS y Swagger ya está publicado.
3. **Seguridad avanzada de cuentas:** MFA para administración/docencia, recuperación y cambio de contraseña por correo y consola consultable de auditoría.
4. **Evolución multi-institución:** reemplazar el resolvedor singleton de `installation_settings` por contexto multi-tenant con aislamiento completo y pruebas de cruce entre instituciones.
