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
**Auluniva** es un Sistema de Gestión de Aprendizaje (LMS) de código abierto desarrollado como monorepo con **Next.js 16** (interfaz web), **NestJS 12** (API REST) y **PostgreSQL 18.4** (persistencia relacional). El sistema combina una presentación institucional adaptable (Auluniva Studio y el lenguaje visual *Apertura viva 3.0*) con flujos reales de gestión académica, aula estudiantil, tareas con entregas y devoluciones, cuestionarios, materiales, libro de calificaciones, foros, calendario y notificaciones en la aplicación.

En el estado actual, cada instalación opera con **una institución activa** (`installation_settings`), manteniendo `institution_id` y claves foráneas compuestas en el esquema `auluniva` como base preparada para una futura evolución multi-institución (aún pendiente).

### 1.2 Objetivo general
Diseñar, implementar y verificar un LMS institucional seguro, accesible y personalizable que permita gestionar estructura académica, cursos, actividades evaluables y comunicación del aula bajo autorización explícita en servidor.

### 1.3 Objetivos específicos
1. Separar responsabilidades entre la interfaz web (`apps/web`), la lógica y autorización del backend (`apps/api`), los contratos compartidos (`packages/appearance`, `packages/scheduling`) y la base de datos PostgreSQL.
2. Implementar control de acceso por defecto denegado (*deny-by-default*) con sesiones opacas persistidas, contraseñas con `scrypt`, permisos por objeto y revalidación transaccional.
3. Proveer a estudiantes y docentes un ciclo completo de aprendizaje: unidades, materiales (archivos y enlaces), tareas con borradores/recibos/adjuntos congelados, cuestionarios de 6 tipos de pregunta, libro de calificaciones ponderado con exportación CSV, foros moderados, calendario y notificaciones.
4. Garantizar una experiencia coherente en escritorio y móvil (375 px), bilingüe (`es`/`en`), con soporte de movimiento reducido y pruebas automatizadas por módulo.

---

## 2. Requisitos (formato ISO/IEC/IEEE 29148)

### 2.1 Requisitos funcionales (RF)

| ID | Módulo | Especificación del requisito |
| --- | --- | --- |
| **RF-01** | Instalación | El sistema deberá permitir registrar una única institución (nombre y código) y la primera cuenta administradora mediante un `SETUP_TOKEN` válido en servidor, cerrando el registro tras completarse. |
| **RF-02** | Identidad y sesiones | El sistema deberá autenticar usuarios mediante correo y contraseña, emitir sesiones opacas de 8 horas en cookie `HttpOnly` y permitir el cierre de sesión con revocación en PostgreSQL. |
| **RF-03** | Organización | El sistema deberá permitir a usuarios autorizados crear, listar, editar y mover unidades organizativas (sedes y áreas) en una estructura jerárquica libre, impidiendo ciclos y conflictos de versión. |
| **RF-04** | Responsables y docentes | El sistema deberá permitir invitar responsables por área y docentes mediante enlaces de activación de un solo uso (72 h), con concesiones explícitas por alcance o curso y revocación inmediata. |
| **RF-05** | Catálogo y planificación | El sistema deberá permitir gestionar asignaturas, periodos académicos, grupos docentes e integrantes, con matrícula revisada hacia cursos sin duplicación. |
| **RF-06** | Estudiantes y matrículas | El sistema deberá permitir invitar cuentas estudiantiles, matricularlas o suspender su matrícula por curso, y restringir `/aula` a cursos con matrícula activa y contenidos publicados. |
| **RF-07** | Aula modular y unidades | El sistema deberá permitir configurar secciones visibles del curso y administrar unidades de aprendizaje (`draft`, `published`, `archived`) con orden versionado. |
| **RF-08** | Tareas y horarios | El sistema deberá permitir crear y editar tareas vinculadas o no a una unidad, con cierre manual (`accepting_responses`) y plazos opcionales con fecha, hora, zona horaria explícita y margen de atraso. |
| **RF-09** | Entregas, adjuntos y recibos | El sistema deberá permitir al estudiante guardar borradores privados con autoguardado, adjuntar hasta 5 archivos (≤ 25 MB cada uno, verificados por *magic bytes*) y enviar definitivamente generando un recibo inmutable con adjuntos congelados. |
| **RF-10** | Revisión, devolución y notas | El sistema deberá permitir a docentes autorizados revisar entregas recibidas, descargar solo adjuntos de entregas enviadas (`submitted`), publicar una devolución escrita y registrar calificaciones (0–100) versionadas con motivo. |
| **RF-11** | Cuestionarios | El sistema deberá ofrecer un banco de preguntas y cuestionarios con 6 tipos (`single_choice`, `multiple_choice`, `true_false`, `short_text`, `numeric`, `essay`), pantalla previa de inicio (sin crear intento en `GET`), temporizador y límite de intentos en servidor, autocorrección, cola de ensayos y estadísticas. |
| **RF-12** | Archivos y materiales | El sistema deberá permitir subir archivos (hasta 25 MB, validación por *magic bytes*, descarga autorizada únicamente por API) y publicar materiales de archivo o enlace externo en las unidades del curso. |
| **RF-13** | Libro de calificaciones | El sistema deberá consolidar notas de tareas y cuestionarios por categorías ponderadas, mostrar la vista "Mis notas" al estudiante con promedio y exportar CSV compatible con Excel en español (BOM UTF-8 y `;`). |
| **RF-14** | Calendario | El sistema deberá consolidar próximos plazos de tareas y cuestionarios en vistas de agenda y mes, filtrables por curso, para estudiantes y personal autorizado. |
| **RF-15** | Foros por curso | El sistema deberá ofrecer foros de debate y foros de anuncios (solo lectura para estudiantes), temas, respuestas anidadas en hilo y moderación docente (fijar, cerrar y ocultar temas o respuestas). |
| **RF-16** | Notificaciones en la app | El sistema deberá mostrar una campana de notificaciones en el encabezado con contador de no leídas, eventos (`assignment_new`, `grade_published`, `feedback_received`, `forum_reply`, `deadline_24h`), marcado individual y marcado global como leído. |
| **RF-17** | Auluniva Studio | El sistema deberá permitir editar en borrador, previsualizar, deshacer/rehacer localmente, exportar/importar JSON validado y publicar el tema institucional (color, tipografía, formas, superficie y elementos de acceso) con historial de revisiones. |
| **RF-18** | Internacionalización | El sistema deberá ofrecer la interfaz del LMS en español (`es`) e inglés (`en`) con cambio en vivo y formateo localizado de fechas mediante `Intl.DateTimeFormat`. |

### 2.2 Requisitos no funcionales (RNF)

| ID | Categoría | Especificación del requisito |
| --- | --- | --- |
| **RNF-01** | Seguridad (autorización) | Toda ruta privada de la API deberá rechazar peticiones sin política explícita (*deny-by-default*) y revalidar sesión y permisos por objeto en PostgreSQL antes de leer o escribir. |
| **RNF-02** | Seguridad (credenciales y CSRF) | Las contraseñas deberán almacenarse con `scrypt` y sal aleatoria; los tokens de sesión solo por hash SHA-256; las mutaciones privadas deberán verificar `Origin === WEB_ORIGIN` y cabecera `X-Auluniva-Client`. |
| **RNF-03** | Seguridad (archivos) | Ningún archivo subido deberá servirse directamente desde disco público; toda carga validará tamaño ≤ 25 MB y *magic bytes*, y toda descarga comprobará permisos en cada petición. |
| **RNF-04** | Integridad de datos | Las operaciones de escritura y sus eventos de auditoría deberán confirmarse en la misma transacción PostgreSQL, utilizando un rol de ejecución (`auluniva_app`) con privilegios mínimos distinto al propietario de migraciones (`auluniva_owner`). |
| **RNF-05** | Usabilidad y diseño adaptable | Las pantallas del estudiante y de gestión propia deberán operar sin desbordamiento horizontal desde `375 px` (móvil) hasta escritorio (`1280 px+`) y mantener popovers/diálogos dentro del viewport. |
| **RNF-06** | Accesibilidad y movimiento | Los colores institucionales publicados deberán cumplir contraste mínimo `4,5:1` contra blanco; todas las animaciones deberán respetar `prefers-reduced-motion: reduce`, ofrecer pausa manual y nunca ocultar contenido esperando animación. |
| **RNF-07** | Rendimiento y tiempos | Las consultas de la API deberán mantener límites de tiempo configurados (`statement_timeout` 1.500 ms, `query_timeout` 2.000 ms) y cabeceras `Cache-Control: no-store` en respuestas privadas. |
| **RNF-08** | Mantenibilidad | El código deberá compilar en TypeScript estricto (`pnpm typecheck`) sin advertencias de linter (`pnpm lint`) y contar con pruebas automatizadas por módulo usando `node --test`. |
| **RNF-09** | Portabilidad | El entorno de desarrollo deberá ejecutarse de forma reproducible en Windows y Linux mediante Node.js 24 LTS, pnpm 10 y PostgreSQL 18.4 en Docker Compose. |
| **RNF-10** | Privacidad y trazabilidad | Los mensajes de error de la API no deberán exponer trazas SQL, hashes ni credenciales; los textos de usuario se renderizarán de forma segura sin HTML arbitrario ejecutable. |

---

## 3. Arquitectura

Auluniva se organiza como un monorepo `pnpm` con dos aplicaciones (`apps/web` y `apps/api`) y dos paquetes compartidos puros (`packages/appearance` y `packages/scheduling`). El navegador nunca se conecta directamente a PostgreSQL ni a la API por origen cruzado: todas las peticiones viajan por `/api/v1/*` a través del proxy interno de Next.js hacia NestJS (`API_INTERNAL_URL`).

```mermaid
flowchart TB
  Browser["Navegador Web (Escritorio / Móvil 375 px)"]
  subgraph Web["apps/web (Next.js 16 · App Router)"]
    Public["Portada pública y legales (/ , /documentacion, /licencia)"]
    LMS["LMS Institucional (/acceso, /aula, /administracion)"]
    Proxy["Proxy /api/v1 -> API_INTERNAL_URL"]
  end
  subgraph Shared["Paquetes compartidos (ESM + tipos)"]
    PkgApp["@auluniva/appearance (Tema, contraste, Studio)"]
    PkgSch["@auluniva/scheduling (Plazos y zonas horarias)"]
  end
  subgraph Api["apps/api (NestJS 12 · ESM)"]
    Guard["AccessPolicyGuard (Deny-by-default + CSRF)"]
    Mods["21 Módulos de dominio (Identity, Courses, Assignments, Quizzes, Files, Gradebook, Forums, Notifications, Calendar, Studio...)"]
    Storage["FileStorageDriver (Disco local / interfaz lista para S3)"]
  end
  DB[("PostgreSQL 18.4 (Docker · esquema auluniva)")]

  Browser --> Public
  Browser --> LMS
  LMS --> Proxy
  LMS -.-> PkgApp
  LMS -.-> PkgSch
  Proxy --> Guard
  Guard --> Mods
  Mods -.-> PkgApp
  Mods -.-> PkgSch
  Mods --> DB
  Mods --> Storage
```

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

| Módulo | Rutas principales | Control de acceso |
| --- | --- | --- |
| **Health** | `GET /health/live`, `GET /health/ready` | Pública explícita |
| **Installation** | `GET /installation/institution`, `POST /installation/institution` | Pública / `SETUP_TOKEN` (una sola vez) |
| **Identity** | `GET /identity/setup`, `POST /identity/administrator`, `POST /identity/login`, `GET /identity/session`, `POST /identity/logout` | Pública / `SETUP_TOKEN` / `session:read` |
| **Organization** | `GET /organization/units`, `GET /organization/units/:id`, `POST /organization/units`, `PATCH /organization/units/:id` | `organization:read`, `create`, `update`, `reparent` |
| **Responsibilities** | `GET/POST /responsibilities`, `PATCH /responsibilities/:id`, `POST /responsibilities/:id/invitation`, `POST /responsibilities/activate` | Administración / activación por token |
| **Teachers & Teaching** | `GET/POST/PATCH /teachers`, `GET/POST/PATCH /teaching/accounts`, `GET/POST/PATCH /teaching/grants`, `POST /teaching/activate` | `teacher:*`, `teaching:*` / token |
| **Subjects & Academics** | `GET/POST/PATCH /subjects`, `GET/POST/PATCH /academics/periods`, `GET/POST/PATCH /academics/groups`, `GET/POST/PATCH /academics/groups/:groupId/members` | `subject:*`, `period:*`, `offering:*`, `group:*` |
| **Students** | `GET/POST/PATCH /students/accounts`, `GET/POST/PATCH /students/enrollments`, `POST /students/activate` | `student:read`, `student:manage` / token |
| **Courses & Structure** | `GET/POST/PATCH /courses`, `GET /courses/overview`, `GET /courses/:id/student-preview`, `GET/PATCH /courses/:courseId/structure`, `GET/POST/PATCH /courses/:courseId/units`, `POST .../move` | `course:read`, `create`, `update`, `preview`, `structure` |
| **Announcements** | `GET/POST/PATCH /courses/:courseId/announcements` | `course:read`, `announcement:manage` |
| **Assignments & Submissions** | `GET/POST/PATCH /courses/:courseId/assignments`, `GET .../my-response`, `POST .../my-response/draft`, `POST .../my-response/send`, `GET .../received-responses`, `GET .../review-roster`, `POST .../feedback`, `POST .../grade` | `course:read`, `assignment:manage`, `submission:write`, `review`, `feedback`, `grade` |
| **Files & Materials** | `POST /courses/:courseId/files`, `GET /courses/:courseId/files/:fileId/download`, `GET/POST/PATCH/DELETE /courses/:courseId/materials`, `GET/PUT .../submissions/:submissionId/attachments` | `course:read`, `course:structure`, dueño o `submission:review` (solo `submitted`) |
| **Quizzes** | `GET/POST/PATCH/DELETE /courses/:courseId/quiz-bank`, `GET/POST/PATCH /courses/:courseId/quizzes`, `PUT .../items`, `POST .../attempts`, `PATCH .../answers/:qId`, `POST .../submit`, `GET .../statistics`, `GET .../essays`, `POST .../essays/:qId/grade` | `course:read`, `quiz:manage`, `quiz:grade` |
| **Gradebook** | `GET /courses/:courseId/gradebook`, `GET .../gradebook/me`, `GET .../gradebook/csv`, `PUT .../gradebook/categories` | `course:read`, `submission:review` / `quiz:grade` |
| **Calendar** | `GET /calendar/events` | `course:read` (filtrado por rol/cursos) |
| **Forums** | `GET/POST /courses/:courseId/forums`, `GET/POST .../:forumId/topics`, `GET .../:topicId`, `POST .../:topicId/posts`, `PATCH .../:topicId`, `PATCH .../posts/:postId` | `course:read`, moderación `course:structure`/`announcement:manage` |
| **Notifications** | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` | `course:read` (estrictamente acotado al usuario en sesión) |
| **Appearance / Studio** | `GET /appearance`, `GET /appearance/manage`, `GET /appearance/studio`, `GET /appearance/revisions`, `PATCH /appearance/draft`, `POST /appearance/draft/discard`, `POST /appearance/draft/publish` | Pública (tema publicado) / `appearance:read`, `appearance:update` |

---

## 6. Seguridad

### Controles implementados y verificados
- **Política por defecto denegada:** `AccessPolicyGuard` rechaza cualquier ruta sin permiso o anotación `@PublicRoute()`.
- **Autenticación y sesiones:** contraseñas con `scrypt` y sal aleatoria; sesiones opacas de 8 horas guardadas solo como hash SHA-256 en PostgreSQL; cookie `HttpOnly`, `SameSite=Lax` (con `Secure` y prefijo `__Host-` en producción); cuotas persistentes de intentos fallidos por correo e IP.
- **Protección CSRF y cabeceras:** mutaciones privadas validan `Origin === WEB_ORIGIN` y `X-Auluniva-Client`; middleware de API fija `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: no-referrer`.
- **Autorización por objeto y concurrencia:** cada operación crítica revalida sesión, cuenta activa y concesión tras el bloqueo transaccional en PostgreSQL (`withCourseAccess` / bloqueos asesores), evitando escaladas, IDOR y carreras entre revocación y escritura.
- **Archivos y adjuntos:** tope de 25 MB, validación de tipo real por *magic bytes*, descarga únicamente vía API con permiso en cada petición; los adjuntos de entrega (`purpose = 'submission'`) solo los descarga su dueño o un revisor con `submission:review` cuando la entrega está en estado `submitted` (borradores y archivos sin vincular devuelven `403`).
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

| Comando | Qué verifica |
| --- | --- |
| `pnpm typecheck` | Compilación estricta de tipos en `apps/api`, `apps/web` y paquetes. |
| `pnpm lint` | Reglas ESLint con `--max-warnings 0`. |
| `pnpm test:base` | `session-store`, catálogos `i18n-features` y validación de `course-code` (10 casos). |
| `pnpm test:i18n` | Negociación de idioma, parámetros y formateo de fechas `es`/`en` (4 casos). |
| `pnpm test:apertura` | Tokens derivados de `apertura-3.css`, seguridad de movimiento y helpers visuales (4 casos). |
| `pnpm test:aula` | Autoguardado de borradores, confirmación de envío y accesibilidad de controles (10 casos). |
| `pnpm test:files` | *Magic bytes*, límite 25 MB, bloqueo de descarga de borradores/no vinculados y congelamiento de adjuntos (8 casos). |
| `pnpm test:quizzes` | Autocorrección de los 6 tipos, agregación de intentos, cierre de tiempo, no fuga de claves y permisos (6 casos). |
| `pnpm test:gradebook` | Ponderación por categorías, CSV en español (BOM + `;`) y permisos de exportación (3 casos). |
| `pnpm test:forums` | Permisos de creación/moderación, foro de anuncios solo lectura y temas cerrados (4 casos). |
| `pnpm test:notifications` | Aislamiento por usuario, `unreadCount`, `404` cruzado y deduplicación (3 casos). |
| `pnpm test:institution`, `test:identity`, `test:organization`, `test:courses`, `test:appearance`, `test:responsibilities`, `test:teachers`, `test:subjects`, `test:academics`, `test:group-members`, `test:teaching`, `test:announcements`, `test:assignments`, `test:students`, `test:course-structure`, `test:submissions` | Suites de integración de API contra bases PostgreSQL temporales aisladas (requieren Docker/PostgreSQL activo y `apps/api/.env.migration`). |
| `pnpm test` | Comprobación E2E de disponibilidad (`tests/e2e/readiness.test.mjs`, requiere web y API en ejecución). |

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
1. **Inicio personal (`/aula`):** muestra el saludo, el mazo de próximas entregas (*Lo que viene*, hasta 4 tarjetas con enlace al calendario) y las tarjetas de cursos matriculados.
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
- El lenguaje visual *Apertura viva 3.0* unificó el LMS estudiantil y las pantallas operativas con la identidad de la portada pública, manteniendo lienzo blanco, tipografía fluida, objetos volumétricos por tipo de actividad y compatibilidad móvil a 375 px.
- La verificación combinada (pruebas automatizadas con `node --test` + recorridos reales en navegador con datos demo) detectó y corrigió defectos concretos antes de cada integración.

### Trabajo futuro
1. **Editor enriquecido en foros:** integrar el editor de contenido enriquecido compartido una vez consolidado en `main`.
2. **Despliegue productivo y almacenamiento en la nube:** empaquetado Docker/CI, HTTPS en producción, driver S3 para `FileStorageDriver` y respaldos cifrados verificados.
3. **Seguridad avanzada de cuentas:** MFA para administración/docencia, recuperación y cambio de contraseña por correo y consola consultable de auditoría.
4. **Evolución multi-institución:** reemplazar el resolvedor singleton de `installation_settings` por contexto multi-tenant con aislamiento completo y pruebas de cruce entre instituciones.
