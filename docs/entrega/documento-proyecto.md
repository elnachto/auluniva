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

En el estado actual, cada instalación opera con **una institución activa** (`installation_settings`), manteniendo `institution_id` y claves foráneas compuestas en el esquema `auluniva` como base preparada para una futura evolución multi-institución (aún pendiente).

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
| **RNF-07** | Rendimiento medible             | p95 < 200 ms en `/api/v1/health/ready` y `/api/v1/courses` con 20 conexiones concurrentes. El objetivo se evalúa por ruta en HTTP, con sesión estudiantil para cursos y duración de 15 s por ruta, registrando equipo, datos, errores y parámetros en [rendimiento.md](rendimiento.md). Es un criterio de aceptación pendiente de medición, no una cifra obtenida. Los timeouts de consulta de 1.500/2.000 ms no demuestran cumplir esta meta.                                                                                                                                                                                            |
| **RNF-08** | Mantenibilidad                  | El código deberá compilar en TypeScript estricto (`pnpm typecheck`) sin advertencias de linter (`pnpm lint`) y contar con pruebas automatizadas por módulo usando `node --test`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **RNF-09** | Portabilidad                    | El entorno de desarrollo deberá ejecutarse de forma reproducible en Windows y Linux mediante Node.js 24 LTS, pnpm 10 y PostgreSQL 18.4 en Docker Compose.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **RNF-10** | Privacidad y trazabilidad       | Los mensajes de error de la API no deberán exponer trazas SQL, hashes ni credenciales; los textos de usuario se renderizarán de forma segura sin HTML arbitrario ejecutable.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **RNF-11** | Concurrencia y consistencia     | Las operaciones por curso que usan `withCourseAccess` deberán adquirir el bloqueo asesor transaccional por institución (compartido en lectura, exclusivo en escritura), releer sesión y permisos tras adquirirlo y comprobar el objeto en la misma transacción. Una escritura versionada con versión obsoleta deberá responder 409 sin sobrescribir datos. La revocación y la escritura deberán ordenarse mediante el mismo bloqueo; si la revocación se confirma primero, la operación posterior se rechaza. La cifra de 20 conexiones de RNF-07 no implica 20 escrituras paralelas: las escrituras institucionales pueden serializarse. |

**Verificación de RNF-07:** ejecutar `pnpm perf:check http://127.0.0.1:3400 --connections 20 --duration 15` sobre el despliegue local preparado. Exigir p95 inferior a 200 ms en ambas rutas, muestras válidas y ausencia de errores HTTP o de conexión; conservar la duración, equipo y parámetros. La cifra real y la conclusión de cumplimiento se registran únicamente en [rendimiento.md](rendimiento.md). Esta ronda documental no ejecuta carga contra producción.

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

| Problema observado en los recorridos de Moodle/Classroom              | Causa propuesta para investigar                                              | Impacto en la universidad                                  | Solución o respuesta en Auluniva                                                                      | RF/RNF                       |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| El estudiante debe buscar entre secciones para ubicar pendientes.     | Organización y configuración del curso dispersas.                            | Tiempo de búsqueda y riesgo de omitir actividades.         | Inicio por rol, unidades y próximos plazos con acceso al calendario.                                  | RF-07, RF-14; RNF-05         |
| La corrección repetitiva exige muchas interacciones.                  | Flujo de revisión sin uso sistemático de atajos.                             | Mayor esfuerzo de corrección por paralelo.                 | Tabla de entregas, búsqueda y navegación J/K/N fuera de campos de escritura.                          | RF-10; RNF-05                |
| Se recopian cuentas desde listas a formularios individuales.          | Proceso administrativo manual o falta de capacitación en cargas masivas.     | Errores y duplicados en el registro.                       | CSV con vista previa y resultado por fila antes de confirmar.                                         | RF-06, RF-19; RNF-04         |
| Se conceden accesos docentes más amplios de lo necesario.             | Plantillas o permisos configurados sin revisión de alcance.                  | Riesgo de modificación o lectura indebida.                 | Plantillas Titular, Auxiliar y Solo lectura con capacidades por curso verificadas por API.            | RF-04, RF-20; RNF-01         |
| Hay dudas sobre plazos al cambiar equipo o zona horaria.              | Dependencia de la interpretación local del tiempo.                           | Conflictos al justificar entregas e intentos.              | Tiempo del servidor, plazos con zona explícita y recibo de envío.                                     | RF-08, RF-09, RF-11; RNF-11  |
| Se consolidan notas manualmente entre actividades.                    | Flujo de reporte fragmentado o configuración insuficiente.                   | Errores de transcripción y demora en comunicar resultados. | Libro ponderado, Mis notas y CSV con BOM UTF-8.                                                       | RF-13; RNF-04                |
| La respuesta se percibe lenta en horarios de uso.                     | Hipótesis: conectividad, dimensionamiento, consultas o carga concurrente.    | Espera y abandono del recorrido.                           | Pool, límites de consulta y medición HTTP reproducible; meta p95 explícita aún pendiente de medición. | RNF-07, RNF-09               |
| La identidad visual resulta poco adaptable al contexto institucional. | Configuración de temas o recursos técnicos insuficientes para adaptarla.     | Menor apropiación institucional y trabajo de soporte.      | Studio con tokens validados, borrador y publicación.                                                  | RF-17, RF-18; RNF-06         |
| Dos operadores pueden intentar modificar el mismo dato.               | Ausencia de revisión visible de versiones o uso simultáneo sin coordinación. | Sobrescritura y conflictos de autorización.                | Bloqueos asesores, revalidación y conflicto 409 en operaciones versionadas.                           | RF-03, RF-10; RNF-04, RNF-11 |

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
    Rel(auluniva, correo, "Integración prevista; no operativa", "SMTP con TLS o API HTTPS; pendiente de elegir")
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

### Arquitectura limpia (hexagonal) y principios SOLID

La implementación presenta **separación modular y puertos concretos**, no una arquitectura hexagonal pura en todos sus módulos. Varios servicios usan NestJS y SQL directamente. Los ejemplos siguientes describen lo que existe en el código, con sus límites:

| Principio o concepto                          | Ejemplo real y ruta                                                                                                                                                                                                                                                      | Qué demuestra y qué no demuestra                                                                                                                                                                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SRP: responsabilidades por dominio            | `apps/api/src/modules/assignments/assignments.module.ts`, `apps/api/src/modules/quizzes/quizzes.module.ts`, `apps/api/src/modules/files/files.module.ts`                                                                                                                 | Los módulos reúnen controladores y proveedores de tareas, cuestionarios y archivos respectivamente. NestJS organiza responsabilidades; no prueba que cada clase tenga una única razón de cambio.                                                                                                 |
| Puertos de lectura y DIP                      | `apps/api/src/contracts/grade-source.ts`: `GradeSource`, `GRADE_SOURCE`; `apps/api/src/contracts/agenda-source.ts`: `AgendaSource`, `AGENDA_SOURCE`                                                                                                                      | Definen operaciones y tipos para consultar notas y agenda sin acoplar el contrato a la tabla concreta de tareas. No todos los archivos de contracts son puertos: `rich-text.ts` contiene validación y sanitización.                                                                              |
| Adaptadores e inyección de puertos            | `apps/api/src/modules/assignments/assignments.module.ts` registra `AssignmentGradesSource` y `AssignmentAgendaSource` con `useExisting`; `apps/api/src/modules/gradebook/gradebook.service.ts` y `apps/api/src/modules/calendar/calendar.service.ts` consumen los tokens | Hay inversión de dependencias para las fuentes de tareas. Los consumidores aún inyectan `QuizGradesSource` y `QuizAgendaSource` como clases concretas: el desacoplamiento es parcial.                                                                                                            |
| DIP y OCP en almacenamiento                   | `apps/api/src/modules/files/storage.driver.ts`: `FileStorageDriver`, `FILE_STORAGE_DRIVER`, `LocalDiskStorageDriver`; `apps/api/src/modules/files/files.service.ts`; `apps/api/src/modules/files/files.module.ts`                                                        | FilesService recibe el contrato mediante un token; FilesModule enlaza el driver de disco. Un adaptador S3 podría implementar put/getStream/remove y sustituirse en la composición. S3 no está implementado.                                                                                      |
| ISP: contratos pequeños                       | `apps/api/src/contracts/agenda-source.ts`, `apps/api/src/contracts/grade-source.ts`, `apps/api/src/modules/files/storage.driver.ts`                                                                                                                                      | La agenda pide upcoming; notas pide items/entries; almacenamiento pide put/getStream/remove. Los consumidores no necesitan una interfaz única con todas las operaciones del LMS.                                                                                                                 |
| LSP: sustitución como obligación del contrato | `apps/api/src/modules/files/storage.driver.ts`                                                                                                                                                                                                                           | LocalDiskStorageDriver implementa el contrato. Otro driver debe preservar las promesas de esas operaciones; con un solo adaptador implementado no se afirma una prueba de sustitución entre varios proveedores.                                                                                  |
| SRP y autorización por defecto denegada       | `apps/api/src/modules/identity/access.guard.ts`: **AccessGuard**; `apps/api/src/modules/identity/access.policy.ts`; registro APP_GUARD en `apps/api/src/modules/identity/identity.module.ts`                                                                             | El guard lee la política, rechaza handlers sin política, verifica origen de mutaciones, sesión y permiso, y entrega el principal al recorrido. El nombre AccessPolicyGuard del diagrama anterior no existe como clase en esta revisión. La autorización por objeto se completa en los servicios. |
| Límite de la separación hexagonal             | `apps/api/src/modules/courses/courses.service.ts`, `apps/api/src/infrastructure/database/database.service.ts`                                                                                                                                                            | withCourseAccess y el pool centralizan autorización y transacciones, pero los servicios de aplicación conocen SQL y tipos de pg; no hay un repositorio abstracto independiente para todo el dominio.                                                                                             |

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

- **Política por defecto denegada:** `AccessPolicyGuard` rechaza cualquier ruta sin permiso o anotación `@PublicRoute()`.
- **Autenticación y sesiones:** contraseñas con `scrypt` y sal aleatoria; sesiones opacas de 8 horas guardadas solo como hash SHA-256 en PostgreSQL; cookie `HttpOnly`, `SameSite=Lax` (con `Secure` y prefijo `__Host-` en producción); cuotas persistentes de intentos fallidos por correo e IP.
- **Protección CSRF y cabeceras:** mutaciones privadas validan `Origin === WEB_ORIGIN` y `X-Auluniva-Client`; middleware de API fija `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: no-referrer`.
- **Autorización por objeto y concurrencia:** cada operación crítica revalida sesión, cuenta activa y concesión tras el bloqueo transaccional en PostgreSQL (`withCourseAccess` / bloqueos asesores), evitando escaladas, IDOR y carreras entre revocación y escritura.
- **Archivos y adjuntos:** tope de 25 MB, validación de tipo real por _magic bytes_, descarga únicamente vía API con permiso en cada petición; los adjuntos de entrega (`purpose = 'submission'`) solo los descarga su dueño o un revisor con `submission:review` cuando la entrega está en estado `submitted` (borradores y archivos sin vincular devuelven `403`).
- **Mínimo privilegio en PostgreSQL:** la API opera con el rol `auluniva_app` sin privilegios de superusuario ni `DDL`; las migraciones usan `auluniva_owner` mediante `.env.migration` separado.
- **Integridad de entregas y calificaciones:** triggers SQL impiden alterar entregas enviadas; las calificaciones son revisiones de solo anexado con motivo, autor y fecha; las respuestas de cuestionarios no exponen claves de corrección antes de la política configurada.

### Límites conocidos y controles pendientes antes de producción pública

- **Pendiente:** despliegue bajo HTTPS con proxy confiable explícito y revisión de cuotas por IP real.
- **Pendiente:** MFA para cuentas privilegiadas, recuperación y cambio de contraseña por usuario, verificación de correo electrónico.
- **Pendiente:** CSP estricta completa para scripts, auditoría consultable desde interfaz, política de retención/exportación de datos y aislamiento multi-institución (RLS / resolvedor multi-tenant).

---

## 7. Pruebas

El repositorio ejecuta pruebas automatizadas con el corredor nativo `node --test` y verificación estática con TypeScript y ESLint.

### Comandos principales (desde la raíz del repositorio)

En Windows PowerShell usar `pnpm.cmd`; en Linux usar `pnpm`.

| Comando                                                                                                                                                                                                                                                                                                                      | Qué verifica                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm typecheck`                                                                                                                                                                                                                                                                                                             | Compilación estricta de tipos en `apps/api`, `apps/web` y paquetes.                                                                        |
| `pnpm lint`                                                                                                                                                                                                                                                                                                                  | Reglas ESLint con `--max-warnings 0`.                                                                                                      |
| `pnpm test:base`                                                                                                                                                                                                                                                                                                             | `session-store`, catálogos `i18n-features` y validación de `course-code` (10 casos).                                                       |
| `pnpm test:i18n`                                                                                                                                                                                                                                                                                                             | Negociación de idioma, parámetros y formateo de fechas `es`/`en` (4 casos).                                                                |
| `pnpm test:apertura`                                                                                                                                                                                                                                                                                                         | Tokens derivados de `apertura-3.css`, seguridad de movimiento y helpers visuales (4 casos).                                                |
| `pnpm test:aula`                                                                                                                                                                                                                                                                                                             | Autoguardado de borradores, confirmación de envío y accesibilidad de controles (10 casos).                                                 |
| `pnpm test:files`                                                                                                                                                                                                                                                                                                            | _Magic bytes_, límite 25 MB, bloqueo de descarga de borradores/no vinculados y congelamiento de adjuntos (8 casos).                        |
| `pnpm test:quizzes`                                                                                                                                                                                                                                                                                                          | Autocorrección de los 6 tipos, agregación de intentos, cierre de tiempo, no fuga de claves y permisos (6 casos).                           |
| `pnpm test:gradebook`                                                                                                                                                                                                                                                                                                        | Ponderación por categorías, CSV en español (BOM + `;`) y permisos de exportación (3 casos).                                                |
| `pnpm test:forums`                                                                                                                                                                                                                                                                                                           | Permisos de creación/moderación, foro de anuncios solo lectura y temas cerrados (4 casos).                                                 |
| `pnpm test:notifications`                                                                                                                                                                                                                                                                                                    | Aislamiento por usuario, `unreadCount`, `404` cruzado y deduplicación (3 casos).                                                           |
| `pnpm test:institution`, `test:identity`, `test:organization`, `test:courses`, `test:appearance`, `test:responsibilities`, `test:teachers`, `test:subjects`, `test:academics`, `test:group-members`, `test:teaching`, `test:announcements`, `test:assignments`, `test:students`, `test:course-structure`, `test:submissions` | Suites de integración de API contra bases PostgreSQL temporales aisladas (requieren Docker/PostgreSQL activo y `apps/api/.env.migration`). |
| `pnpm test`                                                                                                                                                                                                                                                                                                                  | Comprobación E2E de disponibilidad (`tests/e2e/readiness.test.mjs`, requiere web y API en ejecución).                                      |

---

## 8. Despliegue

Auluniva está empaquetado para despliegue en contenedores sin acoplarse a un proveedor específico:

- **Imágenes multi-etapa livianas y sin secretos (`.dockerignore`):**
  - `apps/api/Dockerfile`: basado en `node:24-alpine`, con etapa `migrator` (aplica migraciones antes de arrancar la API) y etapa `runner` (~192 MB) con dependencias solo de producción y usuario no root (`node`).
  - `apps/web/Dockerfile`: basado en `node:24-alpine`, Next.js 16 en modo `output: 'standalone'` (~216 MB), usuario no root (`node`) y `API_INTERNAL_URL=http://api:3001`.
- **Orquestación (`compose.prod.yaml`):**
  - `postgres` (`postgres:18.4-alpine`): volumen persistente `postgres_prod_data`, inicialización del rol `auluniva_app` (`001-app-role.sh`) y healthcheck `pg_isready`.
  - `migrate`: depende de `postgres` (`service_healthy`), ejecuta `node apps/api/scripts/migrate.mjs` y finaliza antes de levantar `api`.
  - `api`: depende de `postgres` (`service_healthy`) y `migrate` (`service_completed_successfully`), monta el volumen persistente `files_prod_data` en `FILE_STORAGE_DIR=/data/files`, exige `WEB_ORIGIN` en `https://` cuando `NODE_ENV=production` y expone healthcheck sobre `/api/v1/health/ready`.
  - `web`: depende de `api` (`service_healthy`), enlaza por defecto a `127.0.0.1:3000` listo para situarse detrás de un proxy inverso TLS (Nginx, Caddy, Traefik o balanceador gestionado) y expone healthcheck sobre `/`.
- **Plantillas de entorno sin secretos:** `.env.production.example`, `apps/api/.env.production.example` y `apps/web/.env.production.example`.
- **Verificación local real:** probado con `docker compose -f compose.prod.yaml up --build -d --wait`, ejecución automática de migraciones, healthchecks en verde (`200` en `/api/v1/health/ready`), usuario `node` en ambos contenedores, siembra demo y acceso completo con la cuenta estudiantil.

### Pendientes específicos del proveedor de infraestructura

- **Pendiente:** elección de proveedor/servidor y terminación TLS/HTTPS con certificado válido (`WEB_ORIGIN=https://...`).
- **Pendiente:** driver S3/GCS sobre `FileStorageDriver` (en contenedor opera `LocalDiskStorageDriver` sobre el volumen persistente `files_prod_data`).
- **Pendiente:** respaldos cifrados automatizados de `postgres_prod_data`, monitoreo/alertas, pipeline CI/CD y datos del operador legal en `/terminos` y `/privacidad`.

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

- La separación estricta entre `apps/web`, `apps/api` y PostgreSQL con privilegios mínimos permitió crecer por incrementos verificables (hasta 31 migraciones y 21 módulos de backend) sin romper la seguridad ni la trazabilidad de datos académicos.
- El lenguaje visual _Apertura viva 3.0_ unificó el LMS estudiantil y las pantallas operativas con la identidad de la portada pública, manteniendo lienzo blanco, tipografía fluida, objetos volumétricos por tipo de actividad y compatibilidad móvil a 375 px.
- La verificación combinada (pruebas automatizadas con `node --test` + recorridos reales en navegador con datos demo) detectó y corrigió defectos concretos antes de cada integración.

### Trabajo futuro

1. **Editor enriquecido en foros:** integrar el editor de contenido enriquecido compartido una vez consolidado en `main`.
2. **Despliegue productivo y almacenamiento en la nube:** empaquetado Docker/CI, HTTPS en producción, driver S3 para `FileStorageDriver` y respaldos cifrados verificados.
3. **Seguridad avanzada de cuentas:** MFA para administración/docencia, recuperación y cambio de contraseña por correo y consola consultable de auditoría.
4. **Evolución multi-institución:** reemplazar el resolvedor singleton de `installation_settings` por contexto multi-tenant con aislamiento completo y pruebas de cruce entre instituciones.
