# Entrega24: composición del acceso por bloques

14 de octubre de 2026. Apertura viva 2.30. Para revisar antes de continuar.

Studio permite cambiar la estructura del acceso real, además de sus títulos y colores:
una o dos columnas, bienvenida/formulario en el orden elegido, partes de bienvenida
visibles y hasta cuatro bloques propios de texto. Los cambios aparecen en el lienzo,
se guardan en borrador y se publican con historial.

## Cómo probarlo

1. Abre [Apariencia](http://127.0.0.1:3000/administracion/apariencia) e inicia sesión.
   Recarga si la pestaña sigue mostrando una versión anterior.
2. Selecciona **Composición**. Alterna **Dos columnas / Una columna**. Mueve
   **Tarjeta de entrada** antes de **Bienvenida** usando **Antes**, o arrastra su
   nombre hacia la posición del otro bloque en el panel. El mismo orden se usa en móvil.
3. Abre **Dentro de la bienvenida**. Mueve una parte con **Antes / Después**, oculta
   el arte o la nota y añade un bloque de texto. Al añadir, el cursor entra al texto.
   Al eliminar, vuelve a Añadir. Hasta cuatro textos adicionales.
4. Escoge **Texto en** para escribir es/en de forma independiente. Vacío no muestra
   ese texto adicional en el idioma elegido; no copia el otro. El orden y la
   visibilidad se comparten entre idiomas. Edita los textos originales en Bienvenida.
5. Prueba **Móvil** y **Simplificar en móvil**: activado oculta arte/nota en pantallas
   pequeñas; apagado permite mostrarlos si sus casillas Visible están activas.
6. **Guarda el borrador** y recarga: deben conservarse todos los cambios. El acceso
   público seguirá con la versión publicada. **Publica** cuando quieras aplicarlos;
   comprueba [el acceso real](http://127.0.0.1:3000/acceso) en otra pestaña.
7. **Restablecer composición** prepara distribución, orden y visibilidad originales,
   y elimina los bloques adicionales del documento local. Conserva los textos y
   estilos originales que editaste. Puedes deshacerlo o guardar/publicar.
8. Desde **Versiones publicadas**, recupera una versión anterior: revisa, guarda y
   publica. Se crea otra revisión y se recupera también la composición.

El formulario y ambos títulos siempre permanecen presentes. Los campos de correo,
contraseña, errores y autenticación mantienen su función. Arrastrar es una ayuda
en escritorio; los botones ofrecen la misma operación por teclado y en móvil.
El arrastre sucede en el panel, no libremente sobre el lienzo.

## Conservación y límites

Sin dependencias nuevas o migraciones. Los documentos anteriores conservan su diseño
original y se adaptan en memoria; no se reescribe su historial. Web/API actuales
se despliegan juntas: un cliente anterior que envía un documento completo sin
composición prepara la distribución original. No se promete lectura de campos
nuevos con versiones antiguas de validación estricta.

Las publicaciones de revisión se hicieron en una base temporal, eliminada al terminar.
No se publicó este diseño en tu instalación habitual. El acceso local sigue en
puerto3000, API3001 y PostgreSQL disponible.

Este es un editor de composición **del acceso** con bloques registrados. CSS libre,
imágenes subidas, otros tipos de bloque y composición de las demás páginas quedan
para siguientes entregas tras la revisión. No concede permisos académicos ni cambia
la jerarquía organizativa.

## Verificación realizada

**64 casos correctos:** contrato21, API29, idiomas4, navegación5, preview/cabeceras
HTTP2 y disponibilidad3. Tipos web/API y compilación completa correctos.

Las pruebas cubren adaptación de documentos anteriores, identidades únicas, límites,
rechazo de estructura/valores ajenos, texto literal, idiomas independientes,
persistencia tras reinicio, publicación privada/pública y recuperación de snapshots.
Las pruebas existentes de permisos, CSRF, concurrencia, auditoría y revalidación de
sesión siguen pasando. No se repitieron las demás suites académicas.

En IAB se verificaron botones/Enter y foco al mover, arrastre real en escritorio,
cambio de distribución, ocultar partes, texto en ambos idiomas, literal HTML sin
crear un elemento ejecutable, guardado/recarga y publicación1. El acceso real mostró
la misma estructura y permitió iniciar sesión con returnTo de Apariencia. El bloque
inicial tuvo h1 y el siguiente h2. Añadir/eliminar texto conservó el foco esperado.
Reset/publicación2 y recuperación1/publicación3 restauraron composición y contenido.

Vista de móvil390 sin desbordamiento (375/375) y panel320 sin desbordamiento
(305/305). Arte/nota se mostraron u ocultaron según el control móvil. Diálogo de
publicación visible a320px. Pausa del marco llegó al lienzo como data-motion off.
Se restauraron viewport, idioma anterior y movimiento. Consola de errores vacía;
permanece el aviso anterior del logo/LCP de Next.

La primera ejecución de API encontró una aserción que elegía un evento de auditoría
por fecha. Se cambió a identificar el evento por su versión y exigir unicidad;
la suite completa pasó. La primera disponibilidad se lanzó durante la compilación
de arranque de API; dio conexión rechazada. Tras confirmar que la API había arrancado,
los tres casos pasaron. No se alteró el producto para ocultar estos fallos.

No se probaron teléfono físico, arrastre táctil, todos los navegadores, RTL completo
ni lector de pantalla/auditoría de seguridad exhaustivos.

## Archivos creados o modificados

- [packages/appearance/access-composition.js](../../packages/appearance/access-composition.js): Registra y valida bloques, distribución, orden y textos adicionales; JavaScript.
- [packages/appearance/access-composition.d.ts](../../packages/appearance/access-composition.d.ts): Define los tipos de composición y sus elementos; TypeScript.
- [packages/appearance/test/access-composition.test.mjs](../../packages/appearance/test/access-composition.test.mjs): Prueba compatibilidad, límites, identidades y contenido literal; JavaScript / node:test.
- [packages/appearance/access-page.js](../../packages/appearance/access-page.js): Integra composición opcional y normaliza documentos anteriores en memoria; JavaScript.
- [packages/appearance/access-page.d.ts](../../packages/appearance/access-page.d.ts): Extiende el documento con composición sin cambiar su esquema; TypeScript.
- [packages/appearance/studio-document.js](../../packages/appearance/studio-document.js): Exporta el registro compartido para web y API; JavaScript ESM.
- [apps/api/test/appearance.test.mjs](../../apps/api/test/appearance.test.mjs): Verifica publicación y recuperación completas, rechazo atómico y auditoría por versión; JavaScript / node:test / PostgreSQL.
- [apps/web/src/components/access-copy.tsx](../../apps/web/src/components/access-copy.tsx): Resuelve composición y jerarquía de títulos para acceso y lienzo; TypeScript / React.
- [apps/web/src/components/access-layout.tsx](../../apps/web/src/components/access-layout.tsx): Aplica la distribución y el mismo orden DOM a los dos bloques principales; TypeScript / React.
- [apps/web/src/components/access-welcome.tsx](../../apps/web/src/components/access-welcome.tsx): Renderiza partes y textos adicionales en el orden elegido; TypeScript / React.
- [apps/web/src/components/login-card.tsx](../../apps/web/src/components/login-card.tsx): Adapta el título y la descripción opcional manteniendo el formulario real; TypeScript / React.
- [apps/web/src/components/account-access.tsx](../../apps/web/src/components/account-access.tsx): Conserva jerarquía y visibilidad de descripción también durante la consulta inicial; TypeScript / React.
- [apps/web/src/app/acceso/page.tsx](../../apps/web/src/app/acceso/page.tsx): Usa el contenedor compartido en la página de acceso publicada; TypeScript / Next.js.
- [apps/web/src/components/access-composition-editor.tsx](../../apps/web/src/components/access-composition-editor.tsx): Edita distribución, bloques y textos bilingües con foco al añadir/eliminar; TypeScript / React.
- [apps/web/src/components/ui/reorder-list.tsx](../../apps/web/src/components/ui/reorder-list.tsx): Centraliza movimiento por botones, anuncios, foco y arrastre complementario; TypeScript / React / HTML Drag and Drop.
- [apps/web/src/components/appearance-editor.tsx](../../apps/web/src/components/appearance-editor.tsx): Incorpora Composición al borrador y los controles de Studio; TypeScript / React.
- [apps/web/src/components/studio-preview.tsx](../../apps/web/src/components/studio-preview.tsx): Muestra la composición real y permite seleccionarla desde el lienzo; TypeScript / React / postMessage.
- [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts): Añade controles y mensajes accesibles completos en español; TypeScript.
- [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts): Añade los mismos controles y mensajes en inglés; TypeScript.
- [apps/web/src/styles/studio.css](../../apps/web/src/styles/studio.css): Compone panel, bloques, distribuciones y reglas móviles con tokens; CSS.
- [STYLE_NAME.md](../../STYLE_NAME.md): Registra Apertura viva 2.30 y sus reglas de composición; Markdown.
- [README.md](../../README.md): Señala el estado y la guía vigentes; Markdown.
- [docs/architecture.md](../../docs/architecture.md): Explica el registro y render compartidos sin ampliar autoridad; Markdown.
- [docs/appearance.md](../../docs/appearance.md): Describe el alcance y el restablecimiento de la composición; Markdown.
- [docs/studio-roadmap.md](../../docs/studio-roadmap.md): Registra la entrega y conserva las siguientes etapas para revisión; Markdown.
- [docs/security.md](../../docs/security.md): Documenta validación, contenido público y formulario obligatorio; Markdown.
- [docs/i18n.md](../../docs/i18n.md): Documenta idiomas vacíos y plantilla en el idioma de contenido; Markdown.
- [docs/testing.md](../../docs/testing.md): Añade recorridos y resultados de verificación de composición; Markdown.
- [docs/development-journal.md](../../docs/development-journal.md): Registra autorización, incidencias, limpieza, resultados y límites; Markdown.
- [docs/decisions/0026-studio-access-composition.md](../../docs/decisions/0026-studio-access-composition.md): Fija contrato, compatibilidad, autoridad y evolución de bloques; Markdown.
- [docs/deliveries/24-studio-access-composition.md](../../docs/deliveries/24-studio-access-composition.md): Reúne guía de pruebas e inventario de archivos con tecnología; Markdown.
- [Captura del editor](C:/Users/Pc-s/.codex/outputs/auluniva/studio-composition-2-30.jpg): muestra la composición publicada en una institución temporal de revisión; JPEG.

[Decisión0026](../decisions/0026-studio-access-composition.md) y
[diario de desarrollo](../development-journal.md).

