# Incremento 06: edición e idiomas

La administración permite editar nombre, tipo y código de sedes/áreas con
Guardar cambios/Cancelar. El servidor exige permiso, institución, sesión y versión;
dos ediciones de una misma versión no se sobrescriben. Edición e historial se
confirman juntos. El historial se guarda en PostgreSQL, sin visor todavía.

Acceso, inicio y organización se traducen a español/inglés con selector de idioma,
preferencia de lectura y fechas localizadas. Nombres/tipos institucionales conservan
su texto original. La web pública, instalación y avisos legales siguen en español.
La base para añadir traducciones está documentada en docs/i18n.md.

## Probar

1. Abrir http://127.0.0.1:3000/administracion/organizacion de nuevo si la pestaña
   quedó en error durante el reinicio.
2. Cambiar Idioma a English, recargar y volver a Español. Recorrer Inicio/acceso.
3. Pulsar Editar, modificar un borrador y cambiar idioma: debe conservarse.
   Cancelar debe dejar intacto el registro y devolver foco a Editar.
4. Guardar solo una corrección deseada; recargar y comprobar su persistencia.
5. Para conflicto, abrir la misma sede/área en dos pestañas y editar antes de
   guardar. La segunda versión vieja debe rechazarse y pedir cancelar/consultar.

Pruebas desde raíz: pnpm.cmd test:organization, test:identity, test:institution,
test:i18n y test. Las tres primeras usan bases temporales. La nueva migración ya
está aplicada en esta copia; en otra, detener dev, ejecutar db:migrate y reiniciar.
No borrar volúmenes o datos.

## Resultado y límites

46 pruebas aprobadas: 17 organización, 14 identidad, 8 institución, 4 idiomas,
3 disponibilidad. Compilaciones API/web y comprobación de tipos aprobadas.
HTTP confirma SSR y títulos en ambos idiomas en las tres rutas institucionales.
No se cambió ningún nombre/código/tipo de la instalación real para probar edición.

Control automático del navegador rechazado: la pestaña quedó en una página interna
de error con protocolo no admitido al detener desarrollo para compilar. No se
elude el bloqueo ni se entrega captura antigua como prueba de esta revisión.
Pendientes: guardado/cancelación e idioma desde UI, foco, móvil, zoom 200 % y
preferencia tras navegación desde el navegador. Desarrollo normal queda activo.

Sin relaciones, archivo, cursos, otras cuentas, calificaciones o visor de historial.
No hay otros idiomas/RTL probados ni traducción automática de contenido. Historial
no inmutable frente al dueño SQL o acceso directo con las credenciales de API.

## Archivos creados o modificados

| Archivo                                                          | Función y tecnología                                                                               |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                                                      | Exige catálogos y respeto del idioma del contenido en próximos cambios — Markdown.                 |
| `README.md`                                                      | Explica edición, idiomas y alcance actual — Markdown.                                              |
| `STYLE_NAME.md`                                                  | Define selector y edición dentro de Apertura viva 2.6 — Markdown.                                  |
| `package.json`                                                   | Añade comando de pruebas de idiomas — pnpm y JSON.                                                 |
| `apps/web/package.json`                                          | Declara ESM y pruebas nativas de idiomas — Node.js, pnpm y JSON.                                   |
| `apps/web/tsconfig.json`                                         | Permite imports TypeScript explícitos compatibles con Node y Next — TypeScript, JSON.              |
| `apps/api/migrations/1791658800000-organization-edit.js` (nuevo) | Añade versión, fechas, historial y privilegios de edición — PostgreSQL y node-pg-migrate.          |
| `apps/api/src/modules/identity/access.policy.ts`                 | Concede organization:update de forma explícita — NestJS y TypeScript.                              |
| `apps/api/src/modules/organization/organization.controller.ts`   | Expone edición PATCH con permiso propio — NestJS, HTTP y TypeScript.                               |
| `apps/api/src/modules/organization/organization.input.ts`        | Valida campos de edición y versión, rechazando extras — TypeScript y NestJS.                       |
| `apps/api/src/modules/organization/organization.service.ts`      | Actualiza por institución con bloqueo, versión y evento atómico — PostgreSQL, NestJS y TypeScript. |
| `apps/api/test/organization.test.mjs`                            | Amplía cobertura de acceso, edición, concurrencia e historial — Node.js Test Runner y PostgreSQL.  |
| `apps/api/test/installation.test.mjs`                            | Comprueba cuatro migraciones y repetibilidad del esquema — Node.js Test Runner y PostgreSQL.       |
| `apps/web/src/i18n/es.ts` (nuevo)                                | Catálogo de claves y traducción española — TypeScript.                                             |
| `apps/web/src/i18n/en.ts` (nuevo)                                | Traducción inglesa completa de las mismas claves — TypeScript.                                     |
| `apps/web/src/i18n/catalog.ts` (nuevo)                           | Negocia idioma y formatea mensajes/fechas — TypeScript e Intl.                                     |
| `apps/web/src/i18n/server.ts` (nuevo)                            | Lee preferencia y cabeceras de idioma del servidor — Next.js y TypeScript.                         |
| `apps/web/src/i18n/locale-provider.tsx` (nuevo)                  | Mantiene idioma sin remontar formularios y actualiza atributos accesibles — React y TypeScript.    |
| `apps/web/src/components/workspace-intro.tsx` (nuevo)            | Localiza títulos, introducciones y alcance del LMS — React y TypeScript.                           |
| `apps/web/src/components/institutional-shell.tsx`                | Añade selector y traduce navegación, título, marca accesible y pie — React, Next.js y TypeScript.  |
| `apps/web/src/components/account-access.tsx`                     | Traduce acceso/cuenta y mensajes conservando autenticación — React y TypeScript.                   |
| `apps/web/src/components/academic-organization.tsx`              | Presenta edición, borrador, conflicto, fechas y mensajes bilingües — React y TypeScript.           |
| `apps/web/src/lib/ui-error.ts` (nuevo)                           | Conserva claves de errores seguros y traducibles — TypeScript.                                     |
| `apps/web/src/lib/identity-client.ts`                            | Usa claves traducibles para errores de acceso y respuestas inválidas — Fetch API y TypeScript.     |
| `apps/web/src/lib/organization-client.ts`                        | Valida versiones/fechas y envía PATCH con control de conflicto — Fetch API y TypeScript.           |
| `apps/web/src/app/administracion/layout.tsx`                     | Inicializa contexto de idioma desde la solicitud — Next.js App Router y TypeScript.                |
| `apps/web/src/app/administracion/page.tsx`                       | Presenta inicio y metadata localizados — Next.js y TypeScript.                                     |
| `apps/web/src/app/administracion/organizacion/page.tsx`          | Presenta organización y metadata localizadas — Next.js y TypeScript.                               |
| `apps/web/src/app/acceso/page.tsx`                               | Presenta acceso con idioma inicial y metadata localizados — Next.js y TypeScript.                  |
| `apps/web/src/styles/workspace.css`                              | Define selector accesible y acciones de edición con espacio — CSS.                                 |
| `apps/web/test/i18n.test.mjs` (nuevo)                            | Verifica negociación, valores inválidos, parámetros y fechas — Node.js Test Runner.                |
| `docs/i18n.md` (nuevo)                                           | Explica ampliación de idiomas y límites pendientes — Markdown.                                     |
| `docs/decisions/0009-organization-edit-and-languages.md` (nuevo) | Documenta decisiones, seguridad, concurrencia e idiomas — ADR, Markdown.                           |
| `docs/deliveries/06-edit-and-languages.md` (nuevo)               | Reúne entrega, pruebas y una línea por archivo — Markdown.                                         |
| `docs/architecture.md`                                           | Describe edición versionada, permisos e idiomas — Markdown.                                        |
| `docs/roadmap.md`                                                | Registra incremento 06 y revisión antes de nuevas funciones — Markdown.                            |
| `docs/testing.md`                                                | Añade recorridos para revisar edición e idiomas — Markdown.                                        |
| `docs/security.md`                                               | Actualiza matriz, privilegios, auditoría y límites de confianza — Markdown.                        |
| `docs/files.md`                                                  | Registra los doce archivos nuevos y su tecnología — Markdown.                                      |
| `docs/development-journal.md`                                    | Registra resultados ejecutados y bloqueo de revisión visual — Markdown.                            |
