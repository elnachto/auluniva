# Entrega 05: organización y seguridad

Fecha: 10 de octubre de 2026. Lista exacta de archivos creados/modificados en esta entrega.
No se inicia otro incremento antes de revisar sus pruebas con el responsable.

## Cómo probar

1. Abrir http://127.0.0.1:3000/administracion/organizacion con la cuenta administradora.
2. Guardar un campus o unidad REAL con nombre, tipo propio y código único. No hay edición/borrado todavía.
3. Recargar y comprobar persistencia; repetir el código debe rechazarse sin duplicar.
4. Cerrar sesión desde Administración y volver: no deben aparecer unidades ni formulario. Entrar nuevamente.
5. En otra terminal: pnpm.cmd test:organization. Las doce pruebas usan una base temporal.

Migración aplicada a la instalación habitual; dev normal sigue activo. Typecheck/build y
37 pruebas aprobadas: 12 organización, 14 identidad, 8 institución, 3 disponibilidad.
Audit de producción sin vulnerabilidades conocidas; no certifica el producto.
Modelo, límites y requisitos antes de notas/publicación en ../security.md.

## Archivos

| Archivo                                                                     | Función y tecnología                                                                                          |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/modules/identity/access.policy.ts` (nuevo)                    | Declara permisos explícitos y las excepciones públicas — TypeScript y metadatos NestJS.                       |
| `apps/api/src/modules/identity/access.guard.ts` (nuevo)                     | Deniega rutas sin política y valida sesión, permiso y origen — NestJS y TypeScript.                           |
| `apps/api/src/modules/identity/identity.module.ts` (modificado)             | Registra la guardia global y exporta identidad para organización — NestJS y TypeScript.                       |
| `apps/api/src/modules/identity/identity.controller.ts` (modificado)         | Declara políticas de cada ruta y usa el contexto autorizado — NestJS, HTTP y TypeScript.                      |
| `apps/api/src/modules/identity/identity.service.ts` (modificado)            | Permite revalidar sesión en la conexión de una transacción — PostgreSQL, NestJS y TypeScript.                 |
| `apps/api/src/modules/health/health.controller.ts` (modificado)             | Marca explícitamente las comprobaciones públicas — NestJS y TypeScript.                                       |
| `apps/api/src/modules/installation/installation.controller.ts` (modificado) | Declara las excepciones de lectura y bootstrap con clave — NestJS y TypeScript.                               |
| `apps/api/src/app.module.ts` (modificado)                                   | Conecta organización y añade cabeceras de seguridad a la API — NestJS, HTTP y TypeScript.                     |
| `apps/api/migrations/1791651600000-organization.js` (nuevo)                 | Crea unidades, eventos y permisos SQL mínimos — PostgreSQL y node-pg-migrate.                                 |
| `apps/api/src/modules/organization/organization.input.ts` (nuevo)           | Valida campos permitidos, longitud, códigos y cursores — TypeScript y NestJS.                                 |
| `apps/api/src/modules/organization/organization.service.ts` (nuevo)         | Consulta por institución y crea unidad y evento atómicamente — PostgreSQL, NestJS y TypeScript.               |
| `apps/api/src/modules/organization/organization.controller.ts` (nuevo)      | Expone crear, listar y consultar con permisos explícitos — HTTP, NestJS y TypeScript.                         |
| `apps/api/src/modules/organization/organization.module.ts` (nuevo)          | Conecta identidad, base y operaciones académicas — NestJS y TypeScript.                                       |
| `apps/api/test/organization.test.mjs` (nuevo)                               | Prueba doce casos de organización, acceso indebido y consistencia — Node.js Test Runner, NestJS y PostgreSQL. |
| `apps/api/test/installation.test.mjs` (modificado)                          | Actualiza la comprobación de las tres migraciones — Node.js Test Runner y PostgreSQL.                         |
| `apps/api/test/identity-preview.mjs` (modificado)                           | Separa cookies de revisión con --localhost y limpia su base — JavaScript ESM y NestJS.                        |
| `package.json` (modificado)                                                 | Añade el comando de pruebas de organización — JSON y pnpm.                                                    |
| `apps/api/package.json` (modificado)                                        | Registra la suite aislada del módulo — JSON, pnpm y Node.js Test Runner.                                      |
| `apps/web/src/lib/organization-client.ts` (nuevo)                           | Valida respuestas y gestiona tiempos y pérdida de acceso — Fetch API y TypeScript.                            |
| `apps/web/src/components/academic-organization.tsx` (nuevo)                 | Presenta formulario, lista privada, mensajes y paginación — React, Next.js y TypeScript.                      |
| `apps/web/src/app/administracion/organizacion/page.tsx` (nuevo)             | Presenta la envoltura de organización sin datos privados en HTML — Next.js y TypeScript.                      |
| `apps/web/src/components/account-access.tsx` (modificado)                   | Enlaza el resumen con la organización disponible — React, Next.js y TypeScript.                               |
| `apps/web/src/styles/presentation.css` (modificado)                         | Adapta formulario y unidades a Apertura viva y móvil — CSS y tokens.                                          |
| `apps/web/next.config.ts` (modificado)                                      | Añade cabeceras de seguridad y CSP parcial — Next.js y TypeScript.                                            |
| `apps/web/src/app/page.tsx` (modificado)                                    | Actualiza las funciones disponibles y los objetivos — Next.js y TypeScript.                                   |
| `apps/web/src/app/documentacion/page.tsx` (modificado)                      | Explica organización y sus pruebas aisladas — Next.js y TypeScript.                                           |
| `apps/web/src/app/terminos/page.tsx` (modificado)                           | Actualiza el alcance funcional real — Next.js y TypeScript.                                                   |
| `apps/web/src/app/privacidad/page.tsx` (modificado)                         | Describe datos de unidades y eventos guardados — Next.js y TypeScript.                                        |
| `apps/web/public/auluniva-guia-local.txt` (modificado)                      | Actualiza la guía descargable y sus límites — texto UTF-8.                                                    |
| `README.md` (modificado)                                                    | Resume el incremento, rutas, pruebas y límites — Markdown.                                                    |
| `STYLE_NAME.md` (modificado)                                                | Registra la composición de organización académica — Markdown.                                                 |
| `docs/architecture.md` (modificado)                                         | Documenta módulo, alcance, transacción y guardia — Markdown.                                                  |
| `docs/roadmap.md` (modificado)                                              | Registra el incremento y la revisión humana pendiente — Markdown.                                             |
| `docs/testing.md` (modificado)                                              | Explica prueba manual y revisión aislada sin reemplazar cookies — Markdown.                                   |
| `docs/security.md` (nuevo)                                                  | Define amenazas, matriz de acceso y requisitos antes de notas/publicación — Markdown.                         |
| `docs/decisions/0007-organization-and-deny-by-default.md` (nuevo)           | Registra decisiones, evolución y límites de seguridad — ADR y Markdown.                                       |
| `docs/development-journal.md` (modificado)                                  | Registra pruebas ejecutadas, migración y limitaciones — Markdown.                                             |
| `docs/files.md` (modificado)                                                | Actualiza el inventario de archivos y tecnologías — Markdown.                                                 |
| `docs/deliveries/05-organization-and-security.md` (nuevo)                   | Reúne esta entrega y una línea por archivo cambiado — Markdown.                                               |
