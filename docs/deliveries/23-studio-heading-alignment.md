# Entrega 23: alineación individual de títulos

14 de octubre de 2026. Apertura viva 2.29. Ajuste pequeño sobre los elementos del acceso ya existentes.

Puedes alinear el título de **Bienvenida** y el de **Tarjeta de entrada** al inicio, centro o final de su espacio. Cada uno conserva su elección. Solo cambia el título: sus descripciones, arte y campos siguen con su presentación habitual.

## Cómo probarlo

1. Abre [Apariencia](http://127.0.0.1:3000/administracion/apariencia) e inicia sesión si hace falta.
2. Selecciona **Bienvenida**, abre **Estilo de este título** y elige **Centro** en **Alineación del título**. El lienzo debe cambiar inmediatamente.
3. Selecciona **Tarjeta de entrada** y elige **Final**. Comprueba que la bienvenida siga centrada.
4. Guarda el borrador y recarga Studio: ambas elecciones deben conservarse.
5. Para aplicarlas, publica y abre [el acceso](http://127.0.0.1:3000/acceso) en otra pestaña.
6. Prueba **Restablecer este elemento**: ese título vuelve al inicio y el otro conserva su alineación. El cambio queda local hasta guardar/publicar; **Deshacer cambios locales** permite volver al estado guardado.

Puedes usar Tab y las flechas en el control. Inicio/Final usan la dirección de escritura; esta entrega todavía no añade idiomas RTL. La alineación es común a las variantes en español e inglés del mismo título.

## Conservación y límites

No requiere instalar dependencias o ejecutar migraciones. Los documentos anteriores sin alineación conservan su aspecto original. No se reescribe el historial; su adaptación ocurre en memoria. Web y API actuales entienden el nuevo campo opcional; una versión antigua con validación estricta no entiende los documentos nuevos. El envío completo de un documento sin alineación equivale a Inicio.

Permisos, contraste, borrador y publicación mantienen las políticas existentes. No es un control para mover bloques ni alinear todo el formulario. La institución habitual no recibió las publicaciones de prueba.

## Pruebas ejecutadas

**51 casos correctos:** contrato compartido 15, API de apariencia 27, idiomas 4, preview/cabeceras HTTP 2 y disponibilidad 3. Tipos web/API y compilación de API correctos. No se repitió la compilación completa de Next ni las demás suites académicas para este ajuste.

Prueba en navegador IAB con base temporal: cambio inmediato a center/end, independencia entre títulos, guardado y recarga, publicación y mismo estilo en el acceso real. El título de la tarjeta ocupa todo su ancho útil. Flecha derecha cambia Centro a Final. Restablecer bienvenida vuelve a start y conserva end en tarjeta; Deshacer recupera lo publicado. Etiquetas es/en y viewport 320px sin desbordamiento horizontal (clientWidth/scrollWidth 305/305). Consola de errores vacía; permanece el aviso anterior del logo/LCP de Next.

Se restauraron viewport y preferencias anteriores. Pestañas temporales cerradas y base temporal eliminada; servicio habitual restaurado y PostgreSQL disponible. Sin teléfono físico, todos los navegadores o auditoría exhaustiva de accesibilidad/RTL.

## Archivos creados o modificados

- [packages/appearance/access-page.js](../../packages/appearance/access-page.js): Valida la alineación y adapta documentos anteriores al inicio; JavaScript.
- [packages/appearance/access-page.d.ts](../../packages/appearance/access-page.d.ts): Tipa los tres valores opcionales de alineación; TypeScript.
- [packages/appearance/test/access-page.test.mjs](../../packages/appearance/test/access-page.test.mjs): Verifica compatibilidad histórica, independencia y valores rechazados; JavaScript / node:test.
- [apps/api/test/appearance.test.mjs](../../apps/api/test/appearance.test.mjs): Comprueba persistencia/publicación de alineación y rechazo de valores ajenos; JavaScript / PostgreSQL / node:test.
- [apps/web/src/components/access-copy.tsx](../../apps/web/src/components/access-copy.tsx): Aplica la alineación al título en acceso y lienzo mediante el render compartido; TypeScript / React.
- [apps/web/src/components/access-element-editor.tsx](../../apps/web/src/components/access-element-editor.tsx): Añade el control de alineación con teclado en el panel de estilos; TypeScript / React.
- [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts): Añade etiquetas accesibles de alineación en español; TypeScript.
- [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts): Añade las mismas etiquetas en inglés; TypeScript.
- [apps/web/src/styles/studio.css](../../apps/web/src/styles/studio.css): Permite que el título de la tarjeta se alinee sobre su ancho disponible; CSS.
- [STYLE_NAME.md](../../STYLE_NAME.md): Registra Apertura viva 2.29 y el alcance visual del ajuste; Markdown.
- [README.md](../../README.md): Señala el incremento y su guía vigente; Markdown.
- [docs/appearance.md](../../docs/appearance.md): Explica dónde encontrar el ajuste y cómo se conserva; Markdown.
- [docs/decisions/0025-studio-access-elements.md](../../docs/decisions/0025-studio-access-elements.md): Documenta omisión histórica, valores lógicos y límites de compatibilidad; Markdown.
- [docs/development-journal.md](../../docs/development-journal.md): Registra pruebas, limpieza temporal y límites reales; Markdown.
- [docs/deliveries/23-studio-heading-alignment.md](../../docs/deliveries/23-studio-heading-alignment.md): Reúne instrucciones de prueba y una línea por archivo; Markdown.
- [Captura de prueba](C:/Users/Pc-s/.codex/outputs/auluniva/studio-alignment-2-29.jpg): muestra el control y los dos títulos con alineación diferente en una institución temporal; JPEG.

Revisar con el responsable antes de continuar con otro incremento.

