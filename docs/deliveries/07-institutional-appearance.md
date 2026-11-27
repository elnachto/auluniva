# Incremento 07: apariencia institucional

Color principal, fuente de títulos y formas, con vista previa sobre la pantalla
real y guardar/cancelar. Tema persistente por institución para acceso y administración.
La web pública y la marca aprobada conservan su identidad. Base pequeña y reutilizable
para Studio; no editor de layouts, logos, módulos ni CSS libre todavía.

## Probar

1. Abrir http://127.0.0.1:3000/administracion/apariencia con tu cuenta.
2. Probar #245a49, Hanken y formas suaves; ver Vista previa · Sin guardar.
3. Cambiar a English y volver: conservar borrador. #ffffff debe impedir Guardar.
4. Cancelar recupera tema actual; salir también descarta la vista previa.
5. Elegir tus opciones, Guardar, recargar y abrir /acceso en otra pestaña para
   comprobar el tema. Guardar real desde navegador queda a tu elección y revisión.
6. Volver al estilo de Auluniva prepara un borrador: Guardar confirma el retorno.

Desde la raíz: pnpm.cmd test:appearance, test:identity, test:organization,
test:institution, test:i18n y test. Quinta migración ya aplicada a esta copia;
en otra, aplicar db:migrate antes de reiniciar. No borrar datos ni volúmenes.

## Verificado y pendiente

61 pruebas aprobadas: contrato 4, apariencia/API 11, identidad 14, organización 17,
instalación 8, idiomas 4 y disponibilidad 3. Tipos y compilaciones API/web aprobados.
Escrituras y reinicio de API se prueban con bases temporales separadas.
En navegador real: borrador de los tres campos, ambos idiomas, color inválido,
cancelación/foco, descarte al salir y ancho 320 px sin desbordamiento. No se guarda
un tema elegido por el asistente en la institución real, ni se altera su cuenta
u organización. Idioma y tamaño de revisión restablecidos a español y normal.
Guardado UI, zoom 200 %, otros navegadores y valoración humana pendientes.

El color cumple el umbral calculado de contraste con blanco; no equivale a una
auditoría completa de accesibilidad. Historial sin visor ni inmutabilidad frente
al propietario SQL o acceso directo con credenciales de API. Tema de otras pestañas
se actualiza al recargar. Captura actual en
C:/Users/Pc-s/.codex/outputs/auluniva/07-apariencia-2026-10-10.png.
Este archivo externo registra la interfaz revisada — captura PNG del navegador.
No se continúa con otro incremento antes de revisión.

## Archivos creados o modificados

| Archivo                                                            | Función y tecnología                                                                                     |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `packages/appearance/package.json` (nuevo)                         | Define el contrato compartido como paquete local sin dependencias — pnpm, JSON y ESM.                    |
| `packages/appearance/index.js` (nuevo)                             | Valida opciones y contraste y proyecta únicamente tokens conocidos — JavaScript e Intl/sRGB.             |
| `packages/appearance/index.d.ts` (nuevo)                           | Tipa configuración, versiones y funciones compartidas — TypeScript.                                      |
| `apps/api/migrations/1791662400000-appearance.js` (nuevo)          | Crea tema institucional, eventos y privilegios SQL limitados — PostgreSQL y node-pg-migrate.             |
| `apps/api/src/modules/appearance/appearance.input.ts` (nuevo)      | Rechaza campos extra, opciones ajenas y contraste insuficiente — NestJS y TypeScript.                    |
| `apps/api/src/modules/appearance/appearance.service.ts` (nuevo)    | Guarda tema por institución con versiones e historial atómico — NestJS, pg y PostgreSQL.                 |
| `apps/api/src/modules/appearance/appearance.controller.ts` (nuevo) | Expone lectura visual pública y gestión autorizada — NestJS, HTTP y TypeScript.                          |
| `apps/api/src/modules/appearance/appearance.module.ts` (nuevo)     | Conecta persistencia, identidad y apariencia — NestJS y TypeScript.                                      |
| `apps/web/src/lib/appearance-client.ts` (nuevo)                    | Lee y guarda mediante API con validación y errores traducibles — Fetch y TypeScript.                     |
| `apps/web/src/lib/appearance-server.ts` (nuevo)                    | Carga tema para SSR y distingue fallback no confirmado — Next.js y TypeScript.                           |
| `apps/web/src/components/appearance-provider.tsx` (nuevo)          | Aplica tokens al LMS y separa tema guardado de vista previa — React y TypeScript.                        |
| `apps/web/src/components/appearance-editor.tsx` (nuevo)            | Ofrece controles, borrador, cancelación y guardado bilingües — React y TypeScript.                       |
| `apps/web/src/app/administracion/apariencia/page.tsx` (nuevo)      | Añade pantalla y metadata de Apariencia — Next.js App Router y TypeScript.                               |
| `packages/appearance/test/appearance.test.mjs` (nuevo)             | Comprueba contraste, entradas ejecutables y combinaciones de tokens — Node.js Test Runner.               |
| `apps/api/test/appearance.test.mjs` (nuevo)                        | Prueba autorización, concurrencia, persistencia y rollback en base aislada — Node.js, HTTP y PostgreSQL. |
| `docs/appearance.md` (nuevo)                                       | Guía de uso, contrato y evolución hacia Studio — Markdown.                                               |
| `docs/decisions/0010-institutional-appearance.md` (nuevo)          | Registra decisiones y límites de apariencia persistente — ADR y Markdown.                                |
| `docs/deliveries/07-institutional-appearance.md` (nuevo)           | Reúne entrega, pruebas y una línea por cada archivo — Markdown.                                          |
| `pnpm-workspace.yaml`                                              | Incluye el paquete compartido en el espacio de trabajo — pnpm y YAML.                                    |
| `pnpm-lock.yaml`                                                   | Registra referencias locales de ambas aplicaciones al contrato — pnpm y YAML.                            |
| `package.json`                                                     | Añade comando completo de pruebas de apariencia — pnpm y JSON.                                           |
| `apps/api/package.json`                                            | Declara contrato compartido y pruebas de apariencia — pnpm y JSON.                                       |
| `apps/web/package.json`                                            | Declara contrato compartido para el cliente y SSR — pnpm y JSON.                                         |
| `apps/api/src/app.module.ts`                                       | Registra el módulo real de apariencia — NestJS y TypeScript.                                             |
| `apps/api/src/modules/identity/access.policy.ts`                   | Añade dos permisos explícitos sin habilitar notas — NestJS y TypeScript.                                 |
| `apps/web/src/app/administracion/layout.tsx`                       | Carga tema e idioma iniciales para el LMS — Next.js y TypeScript.                                        |
| `apps/web/src/app/acceso/page.tsx`                                 | Aplica el tema institucional también al acceso — Next.js y TypeScript.                                   |
| `apps/web/src/components/workspace-intro.tsx`                      | Admite introducción bilingüe de Apariencia — React y TypeScript.                                         |
| `apps/web/src/components/institutional-shell.tsx`                  | Añade navegación Apariencia y aviso de fallback — React y TypeScript.                                    |
| `apps/web/src/i18n/es.ts`                                          | Añade textos, estados y ayudas de apariencia en español — TypeScript.                                    |
| `apps/web/src/i18n/en.ts`                                          | Añade traducciones inglesas de las mismas claves — TypeScript.                                           |
| `apps/web/src/styles/workspace.css`                                | Define controles, muestra tipográfica y alcance de tokens adaptable — CSS.                               |
| `apps/api/test/installation.test.mjs`                              | Comprueba cinco migraciones repetibles — Node.js Test Runner y PostgreSQL.                               |
| `README.md`                                                        | Explica apariencia disponible, rutas y límites — Markdown.                                               |
| `STYLE_NAME.md`                                                    | Evoluciona Apertura viva a 2.7 con personalización institucional — Markdown.                             |
| `docs/architecture.md`                                             | Documenta módulo, contrato compartido, SSR y versiones — Markdown.                                       |
| `docs/security.md`                                                 | Amplía matriz y límites de configuración e historial — Markdown.                                         |
| `docs/roadmap.md`                                                  | Registra entrega 07 y revisión humana pendiente — Markdown.                                              |
| `docs/testing.md`                                                  | Detalla pruebas manuales y automáticas de apariencia — Markdown.                                         |
| `docs/files.md`                                                    | Registra los nuevos archivos con función y tecnología — Markdown.                                        |
| `docs/development-journal.md`                                      | Registra resultados ejecutados y límites de esta entrega — Markdown.                                     |
