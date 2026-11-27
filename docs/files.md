# Inventario de archivos de Auluniva

La entrega 09 incorpora seis archivos nuevos y modifica otros veintiuno.
Su resumen completo por archivo está en docs/deliveries/09-organization-structure.md.
La revisión de claridad 2.11 modifica doce archivos y añade uno; su relación
con función y tecnología está en docs/deliveries/09-organization-clarity.md.
El ajuste 2.12 de ruta y controles está en docs/deliveries/09-sector-navigation.md.
La revisión 2.13 de movimiento está en docs/deliveries/09-workspace-motion.md.
La base de Apariencia 10, revisión 2.14, centraliza controles y añade fondo/espaciado;
su relación completa con función y tecnología está en docs/deliveries/10-appearance-foundation.md.

Una línea por archivo creado o preparado, con su responsabilidad y tecnología.
Las carpetas generadas por las herramientas no son código fuente.

| Archivo                                                        | Función y tecnología                                                                                                              |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`                                                 | Centraliza comandos, versiones y licencia SPDX del proyecto — Node.js y pnpm, JSON.                                               |
| `pnpm-workspace.yaml`                                          | Agrupa web y API en un monorepositorio — pnpm, YAML.                                                                              |
| `pnpm-lock.yaml`                                               | Fija las dependencias resueltas para instalaciones reproducibles — pnpm, YAML.                                                    |
| `.npmrc`                                                       | Exige versiones compatibles y selecciona Node 24.21.0 para el proyecto — pnpm.                                                    |
| `.gitignore`                                                   | Excluye secretos locales, dependencias y compilaciones — Git.                                                                     |
| `.gitattributes`                                               | Mantiene finales de línea compatibles, especialmente en el script de PostgreSQL — Git.                                            |
| `.env.example`                                                 | Documenta las variables locales de PostgreSQL — variables de entorno, Docker Compose.                                             |
| `.env`                                                         | Proporciona la configuración local de PostgreSQL, excluida de Git — variables de entorno.                                         |
| `compose.yaml`                                                 | Arranca PostgreSQL 18.4 con volumen persistente y comprobación de salud — Docker Compose, YAML.                                   |
| `infrastructure/postgres/init/001-app-role.sh`                 | Crea el rol limitado que usará la API al inicializar la base — Bash y SQL de PostgreSQL.                                          |
| `apps/api/package.json`                                        | Define backend, migraciones, pruebas y licencia SPDX — NestJS, pg, node-pg-migrate y JSON.                                        |
| `apps/api/tsconfig.json`                                       | Configura compilación estricta y decoradores del backend — TypeScript.                                                            |
| `apps/api/nest-cli.json`                                       | Configura el directorio fuente y el arranque en desarrollo — Nest CLI, JSON.                                                      |
| `apps/api/.env.example`                                        | Documenta conexión, clave del instalador y origen autorizado de la web — variables de entorno.                                    |
| `apps/api/.env`                                                | Configura el rol limitado y la clave local del instalador, excluida de Git — variables de entorno.                                |
| `apps/api/.env.migration.example`                              | Documenta la conexión exclusiva del propietario para migraciones — variables de entorno.                                          |
| `apps/api/.env.migration`                                      | Configura migraciones y pruebas locales, excluida de Git y del proceso API — variables de entorno.                                |
| `apps/api/migrations/1791417600000-institution.js`             | Crea identidad institucional, asociación de instalación y permisos limitados — SQL y node-pg-migrate.                             |
| `apps/api/scripts/migrate.mjs`                                 | Aplica migraciones pendientes con transacción y registro versionado — JavaScript ESM y node-pg-migrate.                           |
| `apps/api/test/installation.test.mjs`                          | Prueba permisos, claves, validación, concurrencia y persistencia en una base temporal — Node.js Test Runner, NestJS y PostgreSQL. |
| `apps/api/src/main.ts`                                         | Arranca la API y habilita prefijo y cierre ordenado — NestJS y TypeScript.                                                        |
| `apps/api/src/app.module.ts`                                   | Conecta configuración y módulos del backend — NestJS y TypeScript.                                                                |
| `apps/api/src/config/environment.ts`                           | Valida conexión, clave, puertos y origen web antes del arranque — TypeScript.                                                     |
| `apps/api/src/infrastructure/database/database.module.ts`      | Expone la conexión de base de datos a otros módulos — NestJS y TypeScript.                                                        |
| `apps/api/src/infrastructure/database/database.service.ts`     | Administra conexiones, consultas parametrizadas y transacciones — pg, PostgreSQL y TypeScript.                                    |
| `apps/api/src/modules/installation/institution.input.ts`       | Valida y normaliza el primer nombre y código institucional — TypeScript y NestJS.                                                 |
| `apps/api/src/modules/installation/installation.controller.ts` | Publica identidad y protege el primer registro con la clave del instalador — NestJS, HTTP y criptografía Node.js.                 |
| `apps/api/src/modules/installation/installation.service.ts`    | Resuelve la institución y la registra atómicamente sin duplicados — NestJS, TypeScript y SQL.                                     |
| `apps/api/src/modules/installation/installation.module.ts`     | Conecta configuración institucional con el acceso a datos — NestJS y TypeScript.                                                  |
| `apps/api/src/modules/health/health.module.ts`                 | Agrupa las comprobaciones de disponibilidad — NestJS y TypeScript.                                                                |
| `apps/api/src/modules/health/health.service.ts`                | Consulta PostgreSQL y compone el estado con fecha — NestJS y TypeScript.                                                          |
| `apps/api/src/modules/health/health.controller.ts`             | Publica endpoints de vida y disponibilidad, sin caché — NestJS, HTTP y TypeScript.                                                |
| `apps/web/package.json`                                        | Define dependencias, fuentes, comandos y licencia SPDX — Next.js, React, Tailwind CSS, Fontsource, JSON.                          |
| `apps/web/AGENTS.md`                                           | Conserva las instrucciones de desarrollo que Next.js genera automáticamente — Next.js y Markdown.                                 |
| `apps/web/tsconfig.json`                                       | Configura la comprobación estricta de la interfaz — TypeScript y Next.js.                                                         |
| `apps/web/next-env.d.ts`                                       | Declara tipos de Next.js; se actualiza automáticamente — TypeScript.                                                              |
| `apps/web/postcss.config.mjs`                                  | Conecta Tailwind con el procesamiento de estilos — PostCSS y JavaScript ESM.                                                      |
| `apps/web/.env.example`                                        | Documenta la dirección privada de la API — variables de entorno de Next.js.                                                       |
| `apps/web/.env.local`                                          | Conecta el servidor web con la API local, excluida de Git — variables de entorno.                                                 |
| `apps/web/next.config.ts`                                      | Valida la dirección de la API y encamina las solicitudes desde la web — Next.js y TypeScript.                                     |
| `apps/web/src/app/layout.tsx`                                  | Define idioma, metadatos, favicon SVG, fuentes locales y salto al contenido — Next.js, Fontsource, React y TypeScript.            |
| `apps/web/src/app/page.tsx`                                    | Presenta el proyecto con relato, volúmenes animados y estado real — Next.js, React y TypeScript.                                  |
| `apps/web/src/lib/api-client.ts`                               | Consulta y valida el estado, con cancelación y tiempo máximo — Fetch API y TypeScript.                                            |
| `apps/web/src/lib/institution-client.ts`                       | Consulta y registra identidad con validación de respuestas y tiempos máximos — Fetch API y TypeScript.                            |
| `apps/web/src/components/installation-status.tsx`              | Muestra estados reales y permite repetir la comprobación con anuncios accesibles — React y TypeScript.                            |
| `apps/web/src/components/customization-accent.tsx`             | Presenta seis transformaciones con pausa local y control global de movimiento — React, TypeScript y SVG.                          |
| `apps/web/src/components/institution-setup.tsx`                | Muestra el formulario inicial, sus errores y la identidad guardada — React y TypeScript.                                          |
| `apps/web/src/styles/tokens.css`                               | Centraliza la paleta académica, tipografías, espacios y radios — variables CSS.                                                   |
| `apps/web/src/app/globals.css`                                 | Define formulario adaptable, seis variaciones animadas y foco visible — CSS y Tailwind CSS.                                       |
| `tests/e2e/readiness.test.mjs`                                 | Verifica API viva y disponibilidad directa y a través de la web — Node.js Test Runner y HTTP.                                     |
| `README.md`                                                    | Explica alcance, requisitos y comandos principales — Markdown.                                                                    |
| `STYLE_NAME.md`                                                | Define Apertura viva: colores, fuentes, composición, movimiento y accesibilidad — Markdown.                                       |
| `AGENTS.md`                                                    | Conserva las reglas de colaboración para futuras sesiones — Markdown.                                                             |
| `docs/architecture.md`                                         | Documenta comunicación, límites y evolución del dominio — Markdown.                                                               |
| `docs/decisions/0001-institution-scope.md`                     | Registra una institución por instalación y su evolución futura — ADR, Markdown.                                                   |
| `docs/decisions/0002-application-boundaries.md`                | Registra responsabilidades de web, API y base de datos — ADR, Markdown.                                                           |
| `docs/decisions/0003-institution-bootstrap-and-migrations.md`  | Registra migraciones, identidad persistente y límites del instalador — ADR, Markdown.                                             |
| `docs/decisions/0004-public-presentation.md`                   | Separa presentación pública y configuración de una instancia — ADR, Markdown.                                                     |
| `docs/roadmap.md`                                              | Distingue el incremento actual de las decisiones siguientes — Markdown.                                                           |
| `docs/development-journal.md`                                  | Registra acuerdos, cambios y resultados reales de verificación — Markdown.                                                        |
| `docs/testing.md`                                              | Explica cómo probar arranque, disponibilidad, caída, recuperación y accesibilidad — Markdown y PowerShell.                        |
| `docs/files.md`                                                | Ofrece este resumen de una línea por archivo con su tecnología — Markdown.                                                        |
| `apps/web/src/components/site-chrome.tsx`                      | Comparte marca, navegación accesible y pie entre las páginas — Next.js, React y TypeScript.                                       |
| `apps/web/src/components/identity-sculpture.tsx`               | Construye aperturas volumétricas decorativas con gradientes locales y variantes — SVG, React y TypeScript.                        |
| `apps/web/src/components/motion-frame.tsx`                     | Controla movimiento global, preferencia reducida y visibilidad — React y TypeScript.                                              |
| `apps/web/src/styles/presentation.css`                         | Compone volúmenes, rutas, formularios y animaciones ligadas al scroll — CSS.                                                      |
| `apps/web/src/app/instalacion/page.tsx`                        | Reúne servicios, registro institucional y primera cuenta administradora — Next.js, React y TypeScript.                            |
| `apps/web/src/app/documentacion/page.tsx`                      | Publica guía navegable de alcance, instalación y colaboración — Next.js, React y TypeScript.                                      |
| `apps/web/src/app/descargar/page.tsx`                          | Explica releases pendientes y ofrece la guía local descargable — Next.js, React y TypeScript.                                     |
| `apps/web/public/auluniva-guia-local.txt`                      | Permite guardar instrucciones locales para leer sin conexión — texto UTF-8.                                                       |

`node_modules`, `apps/api/dist`, `apps/web/.next` y `*.tsbuildinfo` son resultados
generados de instalación o compilación y están excluidos de Git.

## Identidad vectorial aprobada

| Archivo                                        | Función y tecnología                                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `tools/build-brand.py`                         | Regenera la marca y convierte las fuentes locales a contornos reproducibles — Python, fontTools y HarfBuzz. |
| `apps/web/public/marca/auluniva.svg`           | Reúne símbolo cinabrio y nombre grafito en la marca principal — SVG autónomo.                               |
| `apps/web/public/marca/auluniva-blanco.svg`    | Reproduce la marca en blanco sobre fondos oscuros — SVG autónomo.                                           |
| `apps/web/public/marca/auluniva-monocromo.svg` | Permite reproducir la marca completa en una sola tinta — SVG autónomo.                                      |
| `apps/web/public/marca/simbolo.svg`            | Proporciona la apertura y punto para aplicaciones compactas — SVG autónomo.                                 |
| `apps/web/public/marca/nombre.svg`             | Proporciona la firma tipográfica cinabrio sin símbolo — SVG con letras trazadas.                            |
| `apps/web/public/marca/identidad.svg`          | Presenta variantes, concepto, tamaños y paleta en una lámina vectorial — SVG con letras trazadas.           |
| `docs/brand.md`                                | Documenta construcción, aplicaciones, revisión y regeneración de la marca — Markdown.                       |

## Incremento 04: marca aplicada y primer acceso

| Archivo                                                | Función y tecnología                                                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `apps/web/src/components/brand-link.tsx`               | Reutiliza el logo aprobado en un enlace accesible al inicio — Next.js Image/Link, SVG y TypeScript.    |
| `apps/api/migrations/1791648000000-identity.js`        | Crea usuarios, pertenencias, sesiones, contadores y permisos mínimos — SQL y node-pg-migrate.          |
| `apps/api/src/modules/identity/identity.input.ts`      | Valida nombre, correo y contraseña, rechazando campos ajenos — TypeScript y NestJS.                    |
| `apps/api/src/modules/identity/identity.security.ts`   | Deriva contraseñas y valida clave, origen y cookies — criptografía Node.js y TypeScript.               |
| `apps/api/src/modules/identity/identity.service.ts`    | Registra la primera cuenta y gestiona sesiones, alcance e intentos — NestJS, PostgreSQL y TypeScript.  |
| `apps/api/src/modules/identity/identity.controller.ts` | Expone estado, creación, acceso, sesión y cierre sin caché — NestJS, HTTP y TypeScript.                |
| `apps/api/src/modules/identity/identity.module.ts`     | Conecta el recorrido de identidad con base y configuración — NestJS y TypeScript.                      |
| `apps/api/test/identity.test.mjs`                      | Verifica 14 casos de autenticación en PostgreSQL aislado — Node.js Test Runner y NestJS.               |
| `apps/api/test/identity-preview.mjs`                   | Prepara datos ficticios de navegador y limpia su base al cerrar — JavaScript ESM, NestJS y PostgreSQL. |
| `apps/web/src/lib/identity-client.ts`                  | Consulta identidad con cancelación y contratos validados — Fetch API y TypeScript.                     |
| `apps/web/src/components/account-access.tsx`           | Gestiona creación, acceso, resumen autorizado y cierre — React, Next.js y TypeScript.                  |
| `apps/web/src/app/acceso/page.tsx`                     | Presenta el acceso de la primera cuenta — Next.js, React y TypeScript.                                 |
| `apps/web/src/app/administracion/page.tsx`             | Presenta la envoltura del espacio privado sin exponer datos en HTML — Next.js, React y TypeScript.     |
| `docs/decisions/0005-administrator-and-sessions.md`    | Registra almacenamiento, sesiones, alcance y límites del incremento — ADR y Markdown.                  |

## Avisos del proyecto y licencia

| Archivo                                             | Función y tecnología                                                                                  |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `apps/web/src/components/legal-document.tsx`        | Comparte lectura accesible, índice y navegación legal — Next.js, React y TypeScript.                  |
| `apps/web/src/app/terminos/page.tsx`                | Explica alcance y uso de la versión local, pendiente de revisión del operador — Next.js y TypeScript. |
| `apps/web/src/app/privacidad/page.tsx`              | Describe datos, sesión, conservación y límites reales — Next.js y TypeScript.                         |
| `apps/web/src/app/licencia/page.tsx`                | Presenta GPLv3 o posterior, autoría y avisos de terceros — Next.js y TypeScript.                      |
| `LICENSE`                                           | Incluye el texto íntegro de GNU GPLv3 — texto UTF-8, SPDX.                                            |
| `apps/web/public/avisos/gpl-3.0.txt`                | Permite consultar y descargar una copia idéntica de la GPL — texto UTF-8.                             |
| `apps/web/public/avisos/bricolage-grotesque.txt`    | Conserva el aviso y la licencia completa de Bricolage — texto UTF-8, OFL-1.1.                         |
| `apps/web/public/avisos/hanken-grotesk.txt`         | Conserva el aviso y la licencia completa de Hanken — texto UTF-8, OFL-1.1.                            |
| `THIRD_PARTY_NOTICES.md`                            | Documenta avisos iniciales y alcance de la revisión de terceros — Markdown.                           |
| `docs/licensing.md`                                 | Registra concesión, alcance, créditos y pasos de publicación — Markdown.                              |
| `docs/decisions/0006-license-and-public-notices.md` | Registra la elección GPL y las páginas informativas de desarrollo — ADR, Markdown.                    |

## Incremento 05: organización y autorización

| Archivo                                                        | Función y tecnología                                                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/modules/identity/access.policy.ts`               | Declara permisos explícitos y las excepciones públicas — TypeScript y metadatos NestJS.                       |
| `apps/api/src/modules/identity/access.guard.ts`                | Deniega rutas sin política y valida sesión, permiso y origen — NestJS y TypeScript.                           |
| `apps/api/migrations/1791651600000-organization.js`            | Crea unidades, eventos y permisos SQL mínimos — PostgreSQL y node-pg-migrate.                                 |
| `apps/api/src/modules/organization/organization.input.ts`      | Valida campos permitidos, longitud, códigos y cursores — TypeScript y NestJS.                                 |
| `apps/api/src/modules/organization/organization.service.ts`    | Consulta por institución y crea unidad y evento atómicamente — PostgreSQL, NestJS y TypeScript.               |
| `apps/api/src/modules/organization/organization.controller.ts` | Expone crear, listar y consultar con permisos explícitos — HTTP, NestJS y TypeScript.                         |
| `apps/api/src/modules/organization/organization.module.ts`     | Conecta identidad, base y operaciones académicas — NestJS y TypeScript.                                       |
| `apps/api/test/organization.test.mjs`                          | Prueba doce casos de organización, acceso indebido y consistencia — Node.js Test Runner, NestJS y PostgreSQL. |
| `apps/web/src/lib/organization-client.ts`                      | Valida respuestas y gestiona tiempos y pérdida de acceso — Fetch API y TypeScript.                            |
| `apps/web/src/components/academic-organization.tsx`            | Presenta ruta, lista privada y diálogos separados para añadir, editar y mover — React, Next.js y TypeScript.  |
| `apps/web/src/app/administracion/organizacion/page.tsx`        | Presenta la envoltura de organización sin datos privados en HTML — Next.js y TypeScript.                      |
| `docs/security.md`                                             | Define amenazas, matriz de acceso y requisitos antes de notas/publicación — Markdown.                         |
| `docs/decisions/0007-organization-and-deny-by-default.md`      | Registra decisiones, evolución y límites de seguridad — ADR y Markdown.                                       |
| `docs/deliveries/05-organization-and-security.md`              | Reúne esta entrega y una línea por archivo cambiado — Markdown.                                               |

## Marco institucional: revisión de experiencia del incremento 05

| Archivo                                           | Función y tecnología                                                                            |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `apps/web/src/components/institutional-shell.tsx` | Comparte navegación propia, marca, contenido y pie breve del LMS — Next.js, React y TypeScript. |
| `apps/web/src/app/administracion/layout.tsx`      | Aplica el marco institucional a las rutas administrativas — Next.js App Router y TypeScript.    |
| `apps/web/src/styles/workspace.css`               | Define composición de trabajo accesible y adaptable con tokens existentes — CSS.                |
| `docs/decisions/0008-institutional-interface.md`  | Registra separación visual, terminología, límites y evolución de distribución — ADR, Markdown.  |
| `docs/deliveries/05-institutional-interface.md`   | Describe esta revisión, sus pruebas y una línea por archivo cambiado — Markdown.                |

## Incremento 06: edición e idiomas

| Archivo                                                  | Función y tecnología                                                                             |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `apps/api/migrations/1791658800000-organization-edit.js` | Añade versión, fecha de edición, historial y UPDATE por columnas — PostgreSQL y node-pg-migrate. |
| `apps/web/src/i18n/es.ts`                                | Catálogo de textos institucionales en español y claves de referencia — TypeScript.               |
| `apps/web/src/i18n/en.ts`                                | Traducción inglesa con las mismas claves obligatorias — TypeScript.                              |
| `apps/web/src/i18n/catalog.ts`                           | Registra idiomas y negocia preferencia, frases y fechas — TypeScript e Intl.                     |
| `apps/web/src/i18n/server.ts`                            | Resuelve idioma desde cookie/cabeceras en servidor — Next.js y TypeScript.                       |
| `apps/web/src/i18n/locale-provider.tsx`                  | Mantiene idioma de lectura, preferencia y atributos accesibles — React y TypeScript.             |
| `apps/web/src/components/workspace-intro.tsx`            | Traduce introducciones y alcance real de pantallas institucionales — React y TypeScript.         |
| `apps/web/src/lib/ui-error.ts`                           | Conserva errores como claves traducibles conocidas — TypeScript.                                 |
| `apps/web/test/i18n.test.mjs`                            | Verifica negociación, parámetros y fechas sin nueva dependencia — Node.js Test Runner.           |
| `docs/i18n.md`                                           | Guía para añadir idiomas con límites y revisión de traducciones — Markdown.                      |
| `docs/decisions/0009-organization-edit-and-languages.md` | Registra edición auditada, concurrencia e idiomas — ADR, Markdown.                               |
| `docs/deliveries/06-edit-and-languages.md`               | Reúne pruebas, límites y una línea por archivo de la entrega — Markdown.                         |

## Incremento 07: apariencia institucional

| Archivo                                                    | Función y tecnología                                                                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `packages/appearance/package.json`                         | Define el contrato compartido como paquete local sin dependencias — pnpm, JSON y ESM.                    |
| `packages/appearance/index.js`                             | Valida opciones y contraste y proyecta únicamente tokens conocidos — JavaScript e Intl/sRGB.             |
| `packages/appearance/index.d.ts`                           | Tipa configuración, versiones y funciones compartidas — TypeScript.                                      |
| `apps/api/migrations/1791662400000-appearance.js`          | Crea tema institucional, eventos y privilegios SQL limitados — PostgreSQL y node-pg-migrate.             |
| `apps/api/src/modules/appearance/appearance.input.ts`      | Rechaza campos extra, opciones ajenas y contraste insuficiente — NestJS y TypeScript.                    |
| `apps/api/src/modules/appearance/appearance.service.ts`    | Guarda tema por institución con versiones e historial atómico — NestJS, pg y PostgreSQL.                 |
| `apps/api/src/modules/appearance/appearance.controller.ts` | Expone lectura visual pública y gestión autorizada — NestJS, HTTP y TypeScript.                          |
| `apps/api/src/modules/appearance/appearance.module.ts`     | Conecta persistencia, identidad y apariencia — NestJS y TypeScript.                                      |
| `apps/web/src/lib/appearance-client.ts`                    | Lee y guarda mediante API con validación y errores traducibles — Fetch y TypeScript.                     |
| `apps/web/src/lib/appearance-server.ts`                    | Carga tema para SSR y distingue fallback no confirmado — Next.js y TypeScript.                           |
| `apps/web/src/components/appearance-provider.tsx`          | Aplica tokens al LMS y separa tema guardado de vista previa — React y TypeScript.                        |
| `apps/web/src/components/appearance-editor.tsx`            | Ofrece controles, borrador, cancelación y guardado bilingües — React y TypeScript.                       |
| `apps/web/src/app/administracion/apariencia/page.tsx`      | Añade pantalla y metadata de Apariencia — Next.js App Router y TypeScript.                               |
| `packages/appearance/test/appearance.test.mjs`             | Comprueba contraste, entradas ejecutables y combinaciones de tokens — Node.js Test Runner.               |
| `apps/api/test/appearance.test.mjs`                        | Prueba autorización, concurrencia, persistencia y rollback en base aislada — Node.js, HTTP y PostgreSQL. |
| `docs/appearance.md`                                       | Guía de uso, contrato y evolución hacia Studio — Markdown.                                               |
| `docs/decisions/0010-institutional-appearance.md`          | Registra decisiones y límites de apariencia persistente — ADR y Markdown.                                |
| `docs/deliveries/07-institutional-appearance.md`           | Reúne entrega, pruebas y una línea por cada archivo — Markdown.                                          |

## Incremento 08: cursos y vista estudiante

| Archivo                                                                 | Función y tecnología                                                                                          |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `apps/api/migrations/1791666000000-courses.js`                          | Crea cursos y eventos institucionales con privilegios limitados — PostgreSQL y node-pg-migrate.               |
| `apps/api/src/modules/courses/course.input.ts`                          | Valida campos, texto Unicode, código, UUID y cursor — TypeScript y NestJS.                                    |
| `apps/api/src/modules/courses/courses.service.ts`                       | Persiste cursos con alcance institucional y eventos atómicos — NestJS, pg y PostgreSQL.                       |
| `apps/api/src/modules/courses/courses.controller.ts`                    | Expone creación, listado, detalle y preview autorizados — NestJS, HTTP y TypeScript.                          |
| `apps/api/src/modules/courses/courses.module.ts`                        | Conecta Cursos con identidad y persistencia — NestJS y TypeScript.                                            |
| `apps/api/test/courses.test.mjs`                                        | Verifica quince casos de seguridad, datos y persistencia en base temporal — Node.js Test Runner y PostgreSQL. |
| `apps/web/src/lib/course-client.ts`                                     | Consulta y crea cursos con respuestas validadas y errores traducibles — Fetch y TypeScript.                   |
| `apps/web/src/components/course-catalog.tsx`                            | Ofrece formulario, listado paginado y confirmación reales — React y TypeScript.                               |
| `apps/web/src/components/course-content.tsx`                            | Comparte descripción y estado de contenido de lectura — React y TypeScript.                                   |
| `apps/web/src/components/course-detail.tsx`                             | Abre el curso y su vista previa con limpieza al perder acceso — React y TypeScript.                           |
| `apps/web/src/components/administrator-home.tsx`                        | Presenta bienvenida, cuenta y accesos con datos reales — React, TypeScript e Intl.                            |
| `apps/web/src/app/administracion/cursos/page.tsx`                       | Publica la pantalla institucional de Cursos — Next.js App Router y TypeScript.                                |
| `apps/web/src/app/administracion/cursos/[id]/page.tsx`                  | Abre detalle con parámetros validados y metadata genérica — Next.js App Router y TypeScript.                  |
| `apps/web/src/app/administracion/cursos/[id]/vista-estudiante/page.tsx` | Abre la vista previa estudiante del curso — Next.js App Router y TypeScript.                                  |
| `docs/courses.md`                                                       | Explica uso, modelo, vista previa y evolución académica — Markdown.                                           |
| `docs/decisions/0011-courses-and-student-preview.md`                    | Registra cursos independientes y preview con sesión administradora — ADR y Markdown.                          |
| `docs/deliveries/08-courses-and-student-preview.md`                     | Reúne pruebas, límites y una línea por archivo de esta entrega — Markdown.                                    |

## Incremento 09: estructura para delegación posterior

| Archivo                                                        | Función y tecnología                                                                                                          |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/migrations/1791673200000-organization-structure.js`  | Añade padre opcional, FK institucional y prevención de ciclos serializada — PostgreSQL y node-pg-migrate, JavaScript.         |
| `apps/api/test/organization-structure.test.mjs`                | Verifica jerarquías libres, aislamiento, concurrencia y movimientos atómicos en base temporal — node:test, HTTP y PostgreSQL. |
| `apps/web/src/components/unit-parent-picker.tsx`               | Permite elegir ubicaciones por páginas conservando selección y foco — React y TypeScript.                                     |
| `docs/decisions/0012-organization-structure-and-delegation.md` | Registra estructura implementada y diseño de responsabilidades por alcance — ADR, Markdown.                                   |
| `docs/organization.md`                                         | Explica organización actual y próximo recorrido de cargos, categorías y permisos — Markdown.                                  |
| `docs/deliveries/09-organization-structure.md`                 | Reúne pruebas, límites y resumen por archivo de la entrega 09 — Markdown.                                                     |
| `docs/deliveries/09-organization-clarity.md`                   | Registra simplificación del recorrido, pruebas y función/tecnología por archivo — Markdown.                                   |
| `docs/deliveries/09-sector-navigation.md`                      | Registra ruta, controles y verificación de la revisión 2.12 — Markdown.                                                       |
| `apps/web/src/components/workspace-motion.tsx`                 | Gestiona movimiento individual, sistema, visibilidad y control traducido — React, TypeScript, matchMedia y localStorage.      |
| `apps/web/src/styles/workspace-motion.css`                     | Define entradas e interacciones del LMS y sus estados sin movimiento — CSS y keyframes.                                       |
| `docs/deliveries/09-workspace-motion.md`                       | Reúne movimiento 2.13, pruebas y una línea por archivo — Markdown.                                                            |

## Incremento35

Inventario de archivos creados/modificados con función y tecnología en
[entrega35](deliveries/35-assignment-schedules.md). Incluye paquete compartido
scheduling, migración conservadora, servicios, formularios, traducciones, pruebas,
avisos de terceros y parches de dependencias; no contiene credenciales o .env.
