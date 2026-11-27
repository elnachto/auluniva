# QA Final · Revisión integral de `main` (Ronda 5)

Fecha: 2026-11-27  
Rama de revisión: `ronda5/qa` (base `f44f1dd`)  
Entorno verificado: `http://127.0.0.1:3200` (web) + `http://127.0.0.1:3201` (API) con datos demo (`pnpm db:seed:demo`, 3 cursos: `SIS-112`, `SIS-211`, `SIS-122`).  
Resoluciones verificadas: **1280 × 900 px** (escritorio) y **375 × 812 px** (móvil).  
Roles probados: **Estudiante** (`ana.quispe@demo.auluniva.test`), **Docente** (`docente@demo.auluniva.test`), **Administración** (`admin@demo.auluniva.test`).

---

## 1. Correcciones aplicadas directamente en esta rama (zonas propias)

### FIX-01 · Cuestionarios: intento `in_progress` expirado seguía mostrando «Continuar intento»
- **Archivo:** `apps/api/src/modules/quizzes/quizzes.service.ts` (`listQuizzes` y `getQuiz`).
- **Problema:** cuando un estudiante tenía un intento `in_progress` cuyo `deadline_at` ya había vencido, `GET /courses/:courseId/quizzes/:quizId` devolvía igualmente `inProgressId`. La pantalla previa de inicio mostraba **Continuar intento** y, al pulsarlo, `POST /attempts` expiraba el intento y respondía `409 Alcanzaste el máximo de intentos permitidos.`.
- **Corrección:** `listQuizzes` y `getQuiz` ahora consultan `deadline_at` y solo exponen `inProgressId` cuando `a.state === 'in_progress' && !isAttemptLate(now, a.deadline_at)`.

---

## 2. Hallazgos en otras zonas (pendientes para el equipo correspondiente)

### QA-01 · Error HTTP `403` al cargar `/administracion/cursos` como docente
- **Prioridad:** Alta (P1)
- **Pantalla:** `/administracion/cursos` (rol Docente)
- **Pasos para reproducir:**
  1. Iniciar sesión con `docente@demo.auluniva.test`.
  2. Navegar a `/administracion/cursos`.
  3. Observar la pestaña de red del navegador.
- **Qué pasa:** la vista realiza `GET /api/v1/academics/references?kind=periods&q=` y recibe `403 Forbidden`, porque el usuario docente no posee `offering:manage`.
- **Qué debería pasar:** no solicitar `academics/references` cuando la sesión no incluye el permiso requerido, ocultando o degradando el filtro de periodos sin generar errores `403`.

### QA-02 · Fechas con segundos y sufijo `GMT-4` en Inicio del docente
- **Prioridad:** Media (P2)
- **Pantalla:** `/administracion` (rol Docente — `personal-home.tsx`)
- **Pasos para reproducir:**
  1. Iniciar sesión con `docente@demo.auluniva.test`.
  2. Revisar el bloque de próximos plazos en `/administracion`.
- **Qué pasa:** las fechas/horas de vencimiento se muestran con segundos y sufijo de zona cruda (ej. `19:59:00 GMT-4`).
- **Qué debería pasar:** formatear con `apps/web/src/lib/format-date.ts` (`formatDateTime`), sin segundos, sin `GMT-4` y sin ISO crudo.

### QA-03 · Fondo gris heredado (`#f3f3f3`) en todo `/administracion/*`
- **Prioridad:** Media (P2 — estilo heredado)
- **Pantallas afectadas:** `/administracion`, `/administracion/cursos`, `/administracion/cursos/[id]`, `/administracion/docentes`, `/administracion/estudiantes`, `/administracion/asignaturas`, `/administracion/planificacion`, `/administracion/organizacion`, `/administracion/apariencia`, además del marco exterior que envuelve `/cuestionarios`, `/calificaciones`, `/materiales`, `/foros` y `/calendario` en `/administracion`.
- **Pasos para reproducir:**
  1. Iniciar sesión como docente o administrador y abrir cualquier ruta bajo `/administracion`.
  2. Inspeccionar el `background-color` computado de `.institutional-shell`.
- **Qué pasa:** `.institutional-shell` (cuando no lleva `--student`) aplica `rgb(243, 243, 243)` (`#f3f3f3`), generando contenedores blancos sobre fondo gris.
- **Qué debería pasar:** unificar el lienzo a blanco puro (`#ffffff`) también en `/administracion/*`, manteniendo la separación por espacio, tipografía y divisores según Apertura Viva 3.0.

### QA-04 · Enlace «Docentes» ausente en la navegación lateral
- **Prioridad:** Media (P2 — en curso por el otro Claude)
- **Pantalla:** Barra lateral de `institutional-shell.tsx` (rol Administración)
- **Pasos para reproducir:**
  1. Iniciar sesión con `admin@demo.auluniva.test`.
  2. Revisar los enlaces del menú lateral izquierdo.
- **Qué pasa:** `/administracion/docentes` funciona correctamente por URL directa, pero no existe enlace **Docentes** en la barra lateral.
- **Qué debería pasar:** mostrar el enlace **Docentes** (`/administracion/docentes`) cuando el usuario tiene `teaching:read`.

### QA-05 · Atajos rápidos `J` / `K` / `N` sin selección inicial al abrir *Entregas recibidas*
- **Prioridad:** Baja (P3)
- **Pantalla:** `/administracion/cursos/[id]` → pestaña *Tareas* → diálogo *Entregas recibidas* (rol Docente)
- **Pasos para reproducir:**
  1. Iniciar sesión como docente y abrir un curso.
  2. Ir a la pestaña *Tareas* y pulsar **Entregas recibidas** en una tarea con entregas enviadas.
  3. Pulsar `J`, `K` o `N` inmediatamente tras abrir el diálogo.
- **Qué pasa:** el diálogo abre con el listado de 6 filas visible, pero sin una entrega preseleccionada; los atajos `J`/`K`/`N` no navegan ni enfocan la nota hasta hacer clic manualmente en una fila.
- **Qué debería pasar:** seleccionar la primera entrega enviada al abrir (o permitir que `J` seleccione la primera fila) y enfocar el editor de calificación al pulsar `N`.

---

## 3. Verificación de estilo visual (ausencia de patrones antiguos)

- **Tarjetas héroe repetidas (`.workspace-hero` / `.hero-card` / `.aperture-artwork`):** `0` encontradas en todas las rutas probadas (acceso, estudiante, docente y administración).
- **Eyebrows en mayúsculas (<= 13 px con `text-transform: uppercase`):** `0` encontradas en las pantallas probadas.
- **Iconos en baldosa:** `0` encontrados en las pantallas probadas.
- **Desbordamiento horizontal (`scrollWidth > clientWidth`):** `0 px` de desbordamiento a **1280 px** y **375 px** en todas las pantallas probadas de los 3 roles.
- **Fechas con segundos o `GMT`:** solo presentes en `/administracion` del docente (**QA-02**); limpias en todas las demás pantallas.
- **Fondo gris (`#f3f3f3`):** presente en el shell de `/administracion/*` (**QA-03**); limpio (`#ffffff`) en `/acceso` y todo `/aula/*`.

---

## 4. Matriz de flujos verificados en verde

| Área / Flujo | 1280 px | 375 px | Resultado |
| --- | --- | --- | --- |
| Acceso (`/acceso`) | OK | OK | Título en dos tonos + `VolumeObject`, login real funcional |
| Inicio estudiante (`/aula`) | OK | OK | Saludo, `StackDeck` (≤ 4 tarjetas), enlace calendario, cursos |
| Recorrido curso estudiante (`/aula/cursos/[id]`) | OK | OK | Unidades, materiales descargables/enlaces, tareas, cuestionarios, foros, mis notas |
| Entrega con adjuntos + recibo congelado | OK | OK | `FileUploadDropzone` en borrador, adjunto congelado descargable en recibo |
| Cuestionario (intro previa + 6 tipos + mapa compacto) | OK | OK | `GET` no crea intento; corregido `FIX-01` para intentos expirados |
| Libro de notas y CSV Excel en español | OK | OK | Ponderaciones, `GET /gradebook/csv` 200 con BOM UTF-8 (`EF BB BF`) y `;` |
| Materiales y archivos (`/administracion/cursos/[id]/materiales`) | OK | OK | Subida por drag & drop, publicación y descarga autorizada |
| Foros y moderación (`/foros` y pestaña estudiante) | OK | OK | Anuncios solo lectura, hilos anidados, fijar/cerrar/ocultar |
| Notificaciones (campana en encabezado) | OK | OK | Popover dentro del viewport en 375/640/1280 px, cierre con Escape y clic fuera |
| Calendario (`/aula/calendario` y `/administracion/calendario`) | OK | OK | Agenda y vista mes, sin ISO ni `GMT-4` |
| Editor enriquecido (TipTap en *Nueva tarea*) | OK | OK | Barra con 9 controles funcionales |
| Administración: Docentes, CSV estudiantes, Matrícula masiva, Planificación, Organización, Studio | OK | OK | Sin desbordamiento ni errores de consola (salvo `QA-01`..`QA-04` anotados arriba) |

---

## 5. Barrido final de presentación (Ronda 9)

Fecha: 2026-11-27 · Rama: `ronda9/detalles` (base `8306a13`).

- **Estado de hallazgos previos (`QA-01` a `QA-05`):** todos resueltos y verificados en vivo:
  - `QA-01`: `0` respuestas `403` en `/administracion/cursos` como docente.
  - `QA-02`: `0` fechas con segundos o `GMT` en `/administracion` y todo el LMS.
  - `QA-03`: `.institutional-shell` en `#ffffff` (`rgb(255, 255, 255)`) en los tres roles.
  - `QA-04`: enlace **Docentes** presente en la barra lateral de administración.
  - `QA-05`: selección inicial y atajos `J`/`K`/`N` activos al abrir *Entregas recibidas*; filas compactas, fechas en una línea (`24 nov · 01:03`), `—` cuando no hay nota y `::backdrop` desenfocado sin texto legible detrás del diálogo.
- **Barrido automatizado (37 combinaciones ruta × viewport a 1280 px y 375 px):**
  - Portada pública (`/`, `/acceso`), Estudiante (`/aula`, `/aula/calendario`, `/aula/cursos/[id]`), Docente (`/administracion`, `/administracion/cursos`, *Entregas recibidas*, `/calificaciones`, `/materiales`, `/cuestionarios`, `/foros`) y Administración (`/administracion`, `/cursos`, `/docentes`, `/estudiantes`, `/asignaturas`, `/planificacion`, `/organizacion`).
  - **Resultado:** `37/37` en verde (`0` desbordamientos horizontales, `0` alertas `[role="alert"]`, `0` errores API `>= 400`, `0` celdas rotas ni botones recortados, y todos los estados vacíos de las zonas propias renderizan `EmptyState` con `VolumeObject`).
  - **Pendientes fuera de zonas propias:** ninguno bloqueante detectado en este barrido.
