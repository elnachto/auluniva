<p align="center"><img src="apps/web/public/marca/auluniva.svg" width="280" alt="Auluniva"></p>

# Auluniva

**El aula virtual que se siente tuya.** Un LMS abierto para aprender, enseñar y organizar una institución desde una interfaz propia.

![GPL-3.0-or-later](https://img.shields.io/badge/licencia-GPL--3.0--or--later-blue)
![Node 24](https://img.shields.io/badge/Node.js-24-339933)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)
[![CI](https://github.com/elnachto/auluniva/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/elnachto/auluniva/actions/workflows/ci.yml)

![Inicio del estudiante: cursos y próximas entregas](docs/entrega/capturas/02-estudiante-inicio.png)

[Demo · auluniva.org](https://auluniva.org) · [Documento del proyecto (PDF)](docs/entrega/documento-proyecto.pdf) · [Instalación](docs/entrega/manual-instalacion.md) · [Postman](docs/entrega/auluniva.postman_collection.json) · [Swagger local](http://127.0.0.1:3000/api/docs)

La publicación en auluniva.org está **preparada, pendiente de ejecución y verificación**. Swagger se habilita con `SWAGGER_ENABLED`; en producción está desactivado por defecto. Una institución por instalación; interfaz en español e inglés.

## ¿Por qué Auluniva?

El proyecto concentra los recorridos habituales del aula. Moodle también ofrece roles, importación y personalización: estas son decisiones de experiencia y alcance, no funciones exclusivas ni una comparación de rendimiento.

| Aspecto             | Moodle                                                                 | Auluniva, hoy                                                                                                                                |
| ------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Interfaz por rol    | Roles y capacidades configurables por contexto.                        | Inicio y navegación diferenciados para estudiante, docencia y administración; curso organizado por contenido, personas, notas y ajustes.     |
| Corrección          | Entregas y herramientas de calificación con un ecosistema consolidado. | Tabla con búsqueda y filtros; **J/K** recorren entregas y **N** abre la nota, fuera de campos de escritura.                                  |
| Personalización     | Temas y extensiones para adaptar el sitio.                             | Studio edita tokens de color, tipografía, formas y composición, con previsualización y controles de movimiento de Apertura viva 3.0.         |
| Importación masiva  | Carga de usuarios por CSV y opciones de matrícula.                     | Vista previa de estudiantes/docentes, errores por fila e invitaciones en lote; matrícula masiva desde un curso.                              |
| Permisos por curso  | Roles, capacidades y herencia por contexto.                            | Concesiones explícitas por curso y plantillas Titular, Auxiliar y Solo lectura; editar contenido no concede por sí solo revisar o calificar. |
| Madurez y extensión | Amplio catálogo de plugins, estándares e integraciones.                | Proyecto académico con alcance acotado: sin importación de cursos Moodle, SCORM/LTI ni un catálogo equivalente de plugins.                   |

Referencias: [roles](https://docs.moodle.org/en/Roles_and_permissions), [carga de usuarios](https://docs.moodle.org/en/Upload_users), [temas](https://docs.moodle.org/en/Themes) y [plugins de Moodle](https://moodle.org/plugins/). [Comparación de alcance del proyecto](docs/moodle-reference.md).

## Funcionalidades por rol

### Estudiante

- Inicio con cursos matriculados y próximos plazos; calendario en agenda y mes.
- Unidades, materiales de archivo o enlace y anuncios publicados.
- Respuestas a tareas con autoguardado, confirmación final y hasta cinco adjuntos congelados al enviar.
- Cuestionarios con seis tipos de pregunta, tiempo e intentos controlados por servidor; autocorrección y ensayo con revisión docente.
- Mis notas, devoluciones, foros y notificaciones dentro de la aplicación.

![Curso del estudiante con unidades y actividades](docs/entrega/capturas/03-estudiante-curso.png)

### Docente

- Unidades, tareas y anuncios con editor enriquecido y HTML sanitizado en servidor.
- Plazos con zona horaria y margen para atrasos; apertura/cierre manual de recepción.
- Corrección de entregas con filtros, búsqueda, navegación por teclado, devolución y notas versionadas.
- Banco de preguntas, cuestionarios, estadísticas y cola de ensayos.
- Materiales, moderación de foros y libro de calificaciones con ponderaciones y CSV para Excel (`UTF-8 BOM`, separador `;`).

![Libro de calificaciones del docente](docs/entrega/capturas/10-docente-calificaciones.png)

### Administración

- Inicio con indicadores y actividad obtenidos de la API.
- Estructura flexible de sedes/áreas, asignaturas, periodos, cursos y paralelos.
- Invitación de docentes sin crear un área y plantillas de acceso por curso.
- Importación CSV con vista previa, invitaciones en lote y matrícula masiva.
- Studio institucional, gestión de cuentas y concesiones explícitas.

![Inicio administrativo con indicadores de la institución](docs/entrega/capturas/12-admin-inicio.png)

## Arquitectura

```mermaid
flowchart LR
  B["Navegador"] --> W["Next.js · interfaz y proxy"]
  W --> A["API NestJS · permisos y dominio"]
  A --> P[("PostgreSQL")]
  A --> F["Archivos · driver de disco"]
```

La web usa `/api/v1` en el mismo origen. Next.js reenvía a `API_INTERNAL_URL`; en VPS, Caddy puede encaminar `/api/*` directamente a NestJS. PostgreSQL y el almacenamiento permanecen internos.

| Módulos de API                                             | Responsabilidad                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------ |
| `identity`, `installation`, `health`                       | Instalación inicial, sesiones y disponibilidad.              |
| `organization`, `responsibilities`, `teachers`, `teaching` | Organización, responsables, directorio y permisos docentes.  |
| `subjects`, `academics`, `students`, `courses`             | Asignaturas, periodos, grupos, matrículas y cursos.          |
| `course-structure`, `announcements`, `appearance`          | Unidades, anuncios, composición y tema institucional.        |
| `assignments`, `quizzes`, `gradebook`                      | Actividades, entregas, intentos, corrección y ponderaciones. |
| `files`, `forums`, `notifications`, `calendar`             | Materiales, adjuntos, comunicación y próximas fechas.        |

## Stack y decisiones

| Tecnología                      | Motivo en este proyecto                                                 |
| ------------------------------- | ----------------------------------------------------------------------- |
| Next.js 16 + React 19           | Rutas por rol, componentes interactivos y proxy del mismo origen.       |
| NestJS 12 + TypeScript          | Módulos de dominio y políticas explícitas en controladores/servicios.   |
| PostgreSQL 18                   | Transacciones, claves compuestas, versionado y recibos inmutables.      |
| pnpm 10 + Node.js 24            | Monorepo con paquetes compartidos de apariencia y horarios.             |
| Tiptap, lowlight, sanitize-html | Edición estructurada, resaltado y limpieza del HTML en servidor.        |
| Docker Compose                  | Servicios reproducibles, migración previa y volúmenes persistentes.     |
| node:test, ESLint y Prettier    | Pruebas de contratos y permisos, comprobación estática y formato común. |

## Evaluación

- **Matriz de rúbrica y evidencias:** [docs/entrega/rubrica.md](docs/entrega/rubrica.md)
- **Estrategia de ramas y commits (Git Flow):** [CONTRIBUTING.md](CONTRIBUTING.md)
- **Demostración funcional:** en vivo durante la evaluación ([guion de demostración](docs/entrega/guion-demo.md)) o sobre [auluniva.org](https://auluniva.org).

### Levantar todo con Docker Compose

Copia `.env.production.example` a `.env.production`, reemplaza las contraseñas (con `POSTGRES_DB=auluniva_demo`, `NODE_ENV=development` y `WEB_ORIGIN=http://127.0.0.1:3000` para prueba HTTP local) y ejecuta:

```bash
docker compose -f compose.prod.yaml --env-file .env.production up --build -d --wait
docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
```

### Cuenta demo de estudiante

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Estudiante | `ana.quispe@demo.auluniva.test` | `EstudianteDemo2026!` |

Las credenciales administrativas y docentes de evaluación se gestionan de forma separada y no se publican en este archivo.

## Inicio rápido

### Docker: imágenes de producción, prueba HTTP local

Requiere Docker con Compose v2. Clona la URL real de este repositorio y entra en su carpeta. Copia la plantilla:

```powershell
Copy-Item .env.production.example .env.production
```

En Linux:

```bash
cp .env.production.example .env.production
```

Edita `.env.production`: reemplaza las dos contraseñas; usa `POSTGRES_DB=auluniva_demo` para admitir los datos demo. **Solo para la prueba local sin TLS**, fija `NODE_ENV=development`, `WEB_ORIGIN=http://127.0.0.1:3000` y `SWAGGER_ENABLED=true`. Mantén `WEB_BIND_HOST=127.0.0.1`. Las imágenes de web/API siguen siendo las de producción; este ajuste permite la cookie local sin `Secure`.

Comandos iguales en Windows y Linux:

```bash
docker compose -f compose.prod.yaml --env-file .env.production up --build -d --wait
docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
```

Abre [la aplicación local](http://127.0.0.1:3000) y [Swagger](http://127.0.0.1:3000/api/docs). `migrate` debe terminar correctamente antes del arranque de API. El sembrado solo admite bases cuyo nombre empieza por `auluniva_`; en una base nueva crea la institución y las cuentas de prueba.

Para HTTPS real: `NODE_ENV=production`, `WEB_ORIGIN=https://auluniva.org` y proxy TLS, según la [guía VPS/túnel](docs/entrega/despliegue-auluniva-org.md). Para detener conservando datos: `docker compose -f compose.prod.yaml --env-file .env.production down`.

### Desarrollo

Node `>=24.15 <25`, pnpm `10.34.6` y Docker. En PowerShell usa `pnpm.cmd` si la política bloquea `pnpm.ps1`.

Windows:

```powershell
pnpm.cmd install
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/api/.env.migration.example apps/api/.env.migration
Copy-Item apps/web/.env.example apps/web/.env.local
```

Linux:

```bash
pnpm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/api/.env.migration.example apps/api/.env.migration
cp apps/web/.env.example apps/web/.env.local
```

Antes de arrancar, ajusta las contraseñas y el nombre **`auluniva_demo` en los tres archivos**: `.env`, `apps/api/.env` y `apps/api/.env.migration`. El rol API es `auluniva_app`; migraciones usan el propietario. `WEB_ORIGIN` debe coincidir exactamente con la URL web. Las plantillas contienen marcadores CHANGE_ME que deben reemplazarse; nunca uses credenciales demo en una instalación real.

```bash
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed:demo
pnpm dev
```

En Windows, los tres últimos comandos también se pueden ejecutar con `pnpm.cmd`. Web: `http://127.0.0.1:3000`; API: `http://127.0.0.1:3001`. [Instalación detallada](docs/entrega/manual-instalacion.md).

## Cuentas demo

**Exclusivas de una demostración con datos ficticios. Son públicas; no usarlas con información real.** El sembrado es idempotente y no es una herramienta para borrar o restablecer cambios de visitantes.

| Rol        | Correo                          | Contraseña            |
| ---------- | ------------------------------- | --------------------- |
| Estudiante | `ana.quispe@demo.auluniva.test` | `EstudianteDemo2026!` |

Las cuentas de docencia y administración se entregan aparte durante la evaluación. [Detalle del contenido sembrado](docs/sprint/cuentas-demo.md).

### Verificar la demo

```bash
pnpm demo:check
pnpm demo:check https://auluniva.org
```

Comprueba salud de API/PostgreSQL, portada, acceso, sesión de estudiante y cursos matriculados; cierra su sesión al terminar. Devuelve 0 si todo se confirma y 1 ante un fallo. Usa la cuenta estudiantil demo documentada; DEMO_EMAIL y DEMO_PASSWORD permiten indicar otra cuenta de prueba sin guardarla en Git. No se imprimen credenciales. La URL remota requiere HTTPS y no debe incluir una ruta.

## Pruebas

Desde la raíz, con dependencias instaladas:

```bash
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm --filter @auluniva/web exec node --test test/*.test.mjs
pnpm --filter @auluniva/appearance test
pnpm --filter @auluniva/scheduling test
pnpm test:editor
pnpm test:quizzes
pnpm test:files
pnpm test:gradebook
pnpm test:forums
pnpm test:notifications
```

Cubren contratos, traducciones, fechas, autoguardado, XSS, cálculo de notas y permisos. `test:editor` también necesita PostgreSQL para sus casos de persistencia. Algunas suites de módulos usan dobles de base de datos: no equivalen a una prueba completa contra PostgreSQL.

Integración real (PostgreSQL disponible y `apps/api/.env.migration` con propietario autorizado a crear bases temporales):

```bash
pnpm test:identity
pnpm test:courses
pnpm test:assignments
pnpm test:submissions
pnpm test:admin
```

Verifican sesiones, denegaciones por rol/curso, concurrencia y persistencia en bases temporales. Con web/API ya encendidas en desarrollo, `pnpm test` comprueba disponibilidad y proxy; `pnpm test:studio-preview` revisa la presentación embebida. No se afirma que estas pruebas ni Docker hayan pasado en un entorno donde no se ejecutaron. [Registro de la entrega del repositorio](docs/deliveries/44-repositorio.md).

## Seguridad

- Sesiones opacas en cookie `HttpOnly`, `SameSite=Lax`, con expiración y revocación; hash del token en PostgreSQL.
- Autorización por defecto denegada, permisos explícitos por curso y comprobación transaccional en servidor.
- CSRF mediante `Origin === WEB_ORIGIN` y `X-Auluniva-Client: web`; contraseñas con `scrypt` y sal aleatoria.
- HTML sanitizado mediante lista permitida; archivos de hasta 25 MB comprobados por magic bytes y descargados por API con permiso.
- Web y API ejecutadas como usuario `node` en sus imágenes finales. Base de datos y archivos en volúmenes privados.
- En producción: origen HTTPS y cookie `__Host-auluniva_session; Secure; Path=/`, sin `Domain`. Swagger requiere habilitación explícita.

Antes de uso institucional, adaptar operador, términos, privacidad, correo, copias de seguridad y restauración. [Licencia y límites legales](docs/licensing.md).

## Estructura del repositorio

| Carpeta           | Contenido                                                   |
| ----------------- | ----------------------------------------------------------- |
| `apps/web/`       | Interfaz Next.js, rutas por rol y componentes Apertura.     |
| `apps/api/`       | API NestJS, pruebas, migraciones y scripts de datos.        |
| `packages/`       | Contratos y funciones compartidas de apariencia y horarios. |
| `infrastructure/` | Inicialización del rol PostgreSQL de ejecución.             |
| `deploy/`         | Caddy y preparación del VPS.                                |
| `tests/`          | Comprobaciones de disponibilidad y presentación.            |
| `docs/`           | Entrega académica, diseño, decisiones e historial.          |

## Hoja de ruta

Pendiente: recuperación de contraseña por correo, 2FA, driver S3, operación multi-institución y actividades de programación con autocorrección. Tampoco hay migración completa desde Moodle ni envío de notificaciones por correo.

## Documentación

- [Entrega académica](docs/entrega/) y [documento del proyecto](docs/entrega/documento-proyecto.md).
- [Manual de instalación](docs/entrega/manual-instalacion.md) y [publicación en auluniva.org](docs/entrega/despliegue-auluniva-org.md).
- [Colección Postman](docs/entrega/auluniva.postman_collection.json), [uso de API y Swagger](docs/entrega/api.md).
- [Decisiones de arquitectura](docs/decisions/), [sistema visual](docs/design/apertura-viva-3.md) e [historial completo](docs/CHANGELOG.md).

## Créditos y licencia

**Ignacio Joaquín Sanga Olmos** · Ingeniería de Sistemas · Universidad Católica Boliviana **“San Pablo”**. Proyecto de **Tecnologías Web II**, docente **Ing. Miguel Ángel Pacheco Arteaga**.

Código original bajo [GPL-3.0-or-later](LICENSE). Conservar los [avisos de terceros](THIRD_PARTY_NOTICES.md); las dependencias y recursos externos mantienen sus licencias.

## English summary

Auluniva is an open-source learning management system built with Next.js, NestJS and PostgreSQL.
It provides separate student, teacher and administration workflows, in Spanish and English.
Assignments include autosaved drafts, final submission receipts and keyboard-assisted grading.
Quizzes, course materials, weighted grades, forums, calendars and in-app notifications are implemented.
Each installation serves one institution with explicit server-side course permissions.
Docker deployment, API documentation and demo data are included; publication at auluniva.org is prepared but not yet verified.
The source code is licensed under GPL-3.0-or-later.- `apps/`

- `web/`: interfaz Next.js y componentes Apertura.
- `api/`: API NestJS, pruebas, migraciones y datos demo.
- `packages/`: apariencia y horarios compartidos.
- `infrastructure/`: inicialización del rol PostgreSQL.
- `deploy/`: Caddy y preparación del VPS.
- `tests/`: comprobaciones de disponibilidad y entrega.
- `docs/`: documentación académica, diseño, decisiones e historial.

## Hoja de ruta

Pendiente: recuperación de contraseña por correo, 2FA, driver S3, operación multi-institución y actividades de programación con autocorrección. Tampoco hay migración completa desde Moodle ni envío de notificaciones por correo.

## Documentación

- [Entrega académica](docs/entrega/) y [documento del proyecto](docs/entrega/documento-proyecto.md).
- [Manual de instalación](docs/entrega/manual-instalacion.md) y [publicación en auluniva.org](docs/entrega/despliegue-auluniva-org.md).
- [Colección Postman](docs/entrega/auluniva.postman_collection.json), [uso de API y Swagger](docs/entrega/api.md).
- [Decisiones de arquitectura](docs/decisions/), [sistema visual](docs/design/apertura-viva-3.md) e [historial completo](docs/CHANGELOG.md).

## Créditos y licencia

**Ignacio Joaquín Sanga Olmos** · Ingeniería de Sistemas · Universidad Católica Boliviana **“San Pablo”**. Proyecto de **Tecnologías Web II**, docente **Ing. Miguel Ángel Pacheco Arteaga**.

Código original bajo [GPL-3.0-or-later](LICENSE). Conservar los [avisos de terceros](THIRD_PARTY_NOTICES.md); las dependencias y recursos externos mantienen sus licencias.

## English summary

Auluniva is an open-source learning management system built with Next.js, NestJS and PostgreSQL.
It provides separate student, teacher and administration workflows, in Spanish and English.
Assignments include autosaved drafts, final submission receipts and keyboard-assisted grading.
Quizzes, course materials, weighted grades, forums, calendars and in-app notifications are implemented.
Each installation serves one institution with explicit server-side course permissions.
Docker deployment, API documentation and demo data are included; publication at auluniva.org is prepared but not yet verified.
The source code is licensed under GPL-3.0-or-later.
