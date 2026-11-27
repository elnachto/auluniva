# Entrega21: Auluniva Studio, primera base

Fecha: 13 de octubre de 2026 · Apertura viva2.27 · para revisión.

Studio ya permite editar el estilo en una vista real del acceso, guardar un borrador
sin aplicarlo, publicarlo y recuperar configuraciones publicadas como nuevas
versiones. Selección de Color, Tipografía y Superficies desde panel/lienzo;
escritorio y móvil. Mantiene los cinco ajustes existentes y los permisos previos.

No se han añadido CSS libre, glass/gooey, fuentes, bloques nuevos, arrastre,
propiedades individuales, entregas, notas o asistencia. El lienzo es una vista
de la presentación con formulario inerte, no una simulación de un curso.
Otra pestaña recibe el estilo publicado al recargar. El borrador es compartido
por la institución. La migración conserva una revisión del estilo vigente,
sin reconstruir todo el historial anterior.

## Probar

1. Abre http://127.0.0.1:3000/administracion/apariencia; entra si se solicita.
2. Cambia color o fuente. El lienzo cambia, el marco conserva el estilo publicado.
3. Guarda borrador y recarga: se conserva. El acceso en otra pestaña sigue igual.
4. Publica y recarga el acceso: recibe el estilo. Publicar cambia toda la instalación.
5. Publica otro estilo; abre Versiones publicadas y Recuperar una anterior.
   Guarda/Publica: crea otra versión sin borrar historia.
6. Prueba Móvil, selección de elementos, idioma y pausa desde Preferencias.
   Deshacer descarta lo local; Descartar borrador pide confirmación y conserva
   el publicado. Consultar estado pierde lo local.
7. Con dos editores abiertos, guarda en uno y después en el otro: el segundo debe
   mostrar conflicto y conservar lo escrito hasta consultar el estado.

Para una prueba sin aplicar cambios, edita/Deshacer o Guarda/Descarta borrador.
En otra instalación, detener desarrollo, aplicar pnpm.cmd db:migrate y pnpm.cmd dev.
En esta se aplicó migración19, con comparación que confirma el tema conservado.

    pnpm.cmd test:appearance
    pnpm.cmd test:studio-preview
    pnpm.cmd test:i18n
    pnpm.cmd test:session-navigation

El test del lienzo requiere la web en3000. Las pruebas API usan bases temporales
propias y no escriben en tu institución.

## Verificación realizada

58 casos correctos: contrato8 + APIapariencia22 + identidad14 + idiomas4 +
navegación5 + encuadre/lienzo2 + disponibilidad3. Tipos y build completo correctos.
API incluye concurrencia, borrador privado, reinicio, publicación duplicada/obsoleta,
recuperación como nueva versión, rollback, historial paginado y revocación mientras
espera. HTTP conserva DENY/none fuera de la ruta pública de preview.

IAB/base temporal: acceso real, edición sin publicar, guardado/recarga, publicación,
recuperación, descarte, conflicto entre dos editores, selección/foco, confirmación/
Escape, es/en y pausa. Vista móvil390 y app320 sin desbordamiento (305/305).
Fixture cerrada y base eliminada; ninguna temporal pendiente. Desarrollo normal
restaurado, base available. No cambios a tu tema, cuenta o datos académicos.

No comprobación exhaustiva con lector de pantalla/teléfono físico/todos navegadores
ni auditoría completa de seguridad. Permanece aviso previo de Next sobre logoLCP.
El iframe confiable de la app no es aislamiento para CSS/JS arbitrario futuro.
Los controles del panel conservan tamaño normal; el lienzo puede mostrarse a escala.

Detalles técnicos y límites en [ADR0024](../decisions/0024-studio-drafts-and-publication.md).
La siguiente ampliación se decide después de revisar esta entrega.

## Una línea por archivo

- [apps/api/migrations/1791849600000-studio-drafts.js](C:/Users/Pc-s/Desktop/Auluniva/apps/api/migrations/1791849600000-studio-drafts.js) — Crea borradores, revisiones publicadas y eventos; conserva el estilo vigente; JavaScript / PostgreSQL.
- [apps/api/src/modules/appearance/appearance.service.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/appearance/appearance.service.ts) — Guarda, descarta y publica con versiones, contexto y auditoría atómicos; TypeScript / NestJS / PostgreSQL.
- [apps/api/src/modules/appearance/appearance.input.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/appearance/appearance.input.ts) — Valida borradores, versiones y cursor de historial sin CSS ni campos ajenos; TypeScript / NestJS.
- [apps/api/src/modules/appearance/appearance.controller.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/appearance/appearance.controller.ts) — Expone operaciones privadas de Studio con permisos explícitos; TypeScript / NestJS.
- [apps/api/test/appearance.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/apps/api/test/appearance.test.mjs) — Prueba persistencia, concurrencia, publicación, recuperación y límites de seguridad; JavaScript / node:test / PostgreSQL.
- [apps/web/next.config.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/next.config.ts) — Permite encuadrar solo el lienzo público desde el mismo origen; TypeScript / Next.js.
- [apps/web/src/components/appearance-editor.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/appearance-editor.tsx) — Coordina propiedades, borrador, publicación, confirmaciones y recuperación; TypeScript / React.
- [apps/web/src/components/appearance-fields.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/appearance-fields.tsx) — Agrupa los cinco controles vigentes por familia visual; TypeScript / React.
- [apps/web/src/components/studio-preview.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/studio-preview.tsx) — Muestra el acceso compartido, selecciona familias y valida mensajes del lienzo; TypeScript / React / postMessage.
- [apps/web/src/components/login-card.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/login-card.tsx) — Comparte la presentación del formulario entre acceso real y vista inerte; TypeScript / React.
- [apps/web/src/components/account-access.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/account-access.tsx) — Reutiliza LoginCard conservando entrada, errores y destino autorizado; TypeScript / React / Next.js.
- [apps/web/src/components/workspace-intro.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/workspace-intro.tsx) — Admite la cabecera de Studio con el arte aprobado; TypeScript / React.
- [apps/web/src/components/workspace-motion.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/workspace-motion.tsx) — Sincroniza la preferencia de movimiento entre marco y lienzo en esta pestaña; TypeScript / React / DOM.
- [apps/web/src/app/globals.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/app/globals.css) — Carga la composición de Studio después de los controles compartidos; CSS.
- [apps/web/src/app/administracion/apariencia/page.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/app/administracion/apariencia/page.tsx) — Presenta Studio en la ruta de Apariencia existente; TypeScript / Next.js.
- [apps/web/src/app/vista-previa/apariencia/page.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/app/vista-previa/apariencia/page.tsx) — Sirve únicamente la presentación pública de acceso para el lienzo; TypeScript / Next.js.
- [apps/web/src/lib/studio-client.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/lib/studio-client.ts) — Valida respuestas y gestiona versiones, errores y caducidad por HTTP; TypeScript / Fetch.
- [apps/web/src/i18n/es.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/es.ts) — Añade los textos y nombres accesibles de Studio en español; TypeScript.
- [apps/web/src/i18n/en.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/en.ts) — Añade los textos y nombres accesibles de Studio en inglés; TypeScript.
- [apps/web/src/styles/studio.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/studio.css) — Compone panel, lienzo, selección y móvil mediante tokens compartidos; CSS.
- [tests/e2e/studio-preview.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/tests/e2e/studio-preview.test.mjs) — Comprueba límites del encuadre y ausencia de envío de credenciales; JavaScript / node:test / HTTP.
- [package.json](C:/Users/Pc-s/Desktop/Auluniva/package.json) — Añade el comando de comprobación del lienzo; JSON / pnpm.
- [STYLE_NAME.md](C:/Users/Pc-s/Desktop/Auluniva/STYLE_NAME.md) — Registra Apertura viva 2.27 y sus reglas de Studio; Markdown.
- [README.md](C:/Users/Pc-s/Desktop/Auluniva/README.md) — Indica la entrada, migración y pruebas del incremento21; Markdown.
- [docs/architecture.md](C:/Users/Pc-s/Desktop/Auluniva/docs/architecture.md) — Describe separación del borrador, publicación y vista pública; Markdown.
- [docs/appearance.md](C:/Users/Pc-s/Desktop/Auluniva/docs/appearance.md) — Actualiza la guía vigente de personalización; Markdown.
- [docs/studio-roadmap.md](C:/Users/Pc-s/Desktop/Auluniva/docs/studio-roadmap.md) — Registra la primera entrega y mantiene las ampliaciones como pendientes; Markdown.
- [docs/testing.md](C:/Users/Pc-s/Desktop/Auluniva/docs/testing.md) — Añade pasos manuales y comprobaciones reproducibles; Markdown.
- [docs/development-journal.md](C:/Users/Pc-s/Desktop/Auluniva/docs/development-journal.md) — Registra autorización, resultados, ajustes y limitaciones de la entrega; Markdown.
- [docs/decisions/0024-studio-drafts-and-publication.md](C:/Users/Pc-s/Desktop/Auluniva/docs/decisions/0024-studio-drafts-and-publication.md) — Documenta permisos, persistencia, historial y alcance del lienzo; Markdown.
- [docs/security.md](C:/Users/Pc-s/Desktop/Auluniva/docs/security.md) — Describe protección de borradores y la excepción pública de encuadre; Markdown.
- [docs/deliveries/21-studio-foundation.md](C:/Users/Pc-s/Desktop/Auluniva/docs/deliveries/21-studio-foundation.md) — Reúne alcance, pruebas, limitaciones y una línea por archivo; Markdown.
- [studio-2-27.jpg](C:/Users/Pc-s/.codex/outputs/auluniva/studio-2-27.jpg) — Evidencia visual de la instalación temporal revisada; JPEG.

