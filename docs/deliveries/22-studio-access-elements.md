# Entrega22: edición de elementos del acceso

14 de octubre de 2026. Apertura viva2.28. Tema global de versión2 y documento de acceso de versión1.

## Qué puedes probar

Abre [Studio](http://127.0.0.1:3000/administracion/apariencia) e inicia sesión con tu cuenta administradora. Si el acceso ha caducado, se conserva el destino para volver después de entrar.

1. Selecciona la bienvenida o la tarjeta de entrada en el panel o desde el lienzo. Cambia el título y la descripción: el resultado aparece inmediatamente a la derecha. La nota adicional corresponde a la bienvenida.
2. En el idioma del texto, prueba español e inglés. Cada uno conserva su propio contenido; dejar un campo vacío recupera el texto original de ese idioma. No se traduce automáticamente lo que escribas.
3. Abre las opciones del título y cambia tamaño, fuente y color. Cada título tiene sus opciones; los colores generales siguen disponibles en su sección. Un color sin suficiente contraste muestra el problema y deshabilita el guardado, conservando la última vista válida.
4. Pulsa **Guardar borrador** y recarga Studio. El borrador conserva tus cambios. En otra pestaña, el acceso público mantiene la última versión publicada.
5. Pulsa **Publicar**, revisa la confirmación y abre [el acceso](http://127.0.0.1:3000/acceso) en otra pestaña. Comprueba el mismo título, texto, fuente y color. La publicación del acceso es visible antes de iniciar sesión.
6. Prueba la vista móvil. Comprueba que los títulos largos se ajusten y que puedas editar desde el panel con teclado.
7. **Restablecer este elemento** recupera los textos y estilo originales de ese elemento, en ambos idiomas, conservando el otro. Es un cambio local hasta guardarlo y publicarlo.
8. El historial permite recuperar una revisión, revisarla en el lienzo y publicarla como una nueva versión. Una revisión anterior a esta entrega vuelve a los textos heredados. Recuperar no elimina el historial.

Publicar afecta a tu instalación: usa cambios que quieras conservar o recupera después una revisión anterior. Cambiar el idioma del contenido en Studio no cambia el idioma de toda la interfaz.

## Qué incluye y qué queda pendiente

Incluye dos elementos reales del acceso, textos bilingües y opciones individuales de sus títulos. Conserva el tema, los borradores, la publicación, el historial y sus permisos. La institución real conserva su configuración anterior tras la migración20.

La edición libre de bloques, distribución de páginas, CSS, fuentes externas, logos institucionales y otras páginas se construirá en incrementos posteriores tras revisar esta entrega. No hay un editor HTML: los textos se muestran literalmente. Tampoco cambia los campos o la lógica de autenticación.

## Verificación realizada

Resultado final: **68 casos correctos**, comprobaciones de tipos web/API y compilación completa correctas.

| Conjunto                                     | Casos |
| -------------------------------------------- | ----: |
| Contrato de apariencia y documento de acceso |    13 |
| API de apariencia con PostgreSQL temporal    |    27 |
| Identidad                                    |    14 |
| Idiomas                                      |     4 |
| Navegación de sesión                         |     5 |
| Vista previa y cabeceras HTTP                |     2 |
| Disponibilidad                               |     3 |

Se verificaron persistencia privada y publicación, compatibilidad con clientes y borradores anteriores, rechazo de claves/estilos/colores inválidos, contraste por fondo, recuperación de revisiones y texto HTML literal. Las pruebas existentes de conflictos, auditoría y revocación durante la espera del bloqueo también pasaron. No se repitieron las otras suites académicas.

En el navegador IAB se probaron selección desde el lienzo, ambos idiomas, tamaño/fuente/color independientes, guardado y publicación, acceso público, restablecer un elemento sin modificar el otro, historial, pausa y móvil. A 320px, el documento midió 305px de ancho y 305px de desplazamiento: sin desbordamiento horizontal. Escape devolvió el foco a Publicar. La consola de errores estuvo vacía; permanece un aviso anterior de Next sobre el logo y LCP.

La captura corresponde a una **institución temporal de revisión**, eliminada al terminar. No se publicó ese contenido en tu instalación.

No se realizó una auditoría exhaustiva de accesibilidad, seguridad o rendimiento, ni pruebas con teléfono físico, todos los navegadores o simulación del movimiento reducido del sistema.

## Instalación y conservación

No hay dependencias nuevas. La migración20 añade una columna nullable y su permiso SQL limitado; no reescribe filas existentes. Se aplicó a la instalación habitual: **1 migración nueva, 20 en total**. Antes y después se compararon todas las columnas originales del tema, los borradores completos y las revisiones completas; permanecieron iguales.

Docker necesitó recuperar su directorio temporal de sockets mediante una copia fechada conservada. No se borraron volúmenes ni se cambió la configuración global. La base temporal se eliminó y el desarrollo habitual quedó en web3000/API3001, con PostgreSQL disponible. No se modificaron .env, contraseñas reales ni datos académicos.

## Archivos creados o modificados

- [packages/appearance/contrast.js](../../packages/appearance/contrast.js): Centraliza el cálculo de contraste compartido; JavaScript ESM.
- [packages/appearance/access-page.js](../../packages/appearance/access-page.js): Define y valida textos y estilos de los dos elementos del acceso; JavaScript ESM.
- [packages/appearance/access-page.d.ts](../../packages/appearance/access-page.d.ts): Tipa textos por idioma y propiedades de cada título; TypeScript.
- [packages/appearance/studio-document.js](../../packages/appearance/studio-document.js): Une el tema y la configuración de acceso sin perder campos; JavaScript ESM.
- [packages/appearance/studio-document.d.ts](../../packages/appearance/studio-document.d.ts): Expone el documento de Studio y sus tipos; TypeScript.
- [packages/appearance/index.js](../../packages/appearance/index.js): Conserva el contrato de tema de versión2 y valida la extensión opcional de acceso; JavaScript ESM.
- [packages/appearance/index.d.ts](../../packages/appearance/index.d.ts): Añade la configuración de acceso opcional a las respuestas de apariencia; TypeScript.
- [packages/appearance/package.json](../../packages/appearance/package.json): Exporta el contrato compartido de Studio; JSON.
- [packages/appearance/test/access-page.test.mjs](../../packages/appearance/test/access-page.test.mjs): Prueba herencia, idiomas, límites, estilos y contraste contextual; JavaScript / node:test.
- [apps/api/migrations/1791936000000-studio-access-elements.js](../../apps/api/migrations/1791936000000-studio-access-elements.js): Añade configuración de acceso nullable sin reescribir publicaciones o borradores; JavaScript / PostgreSQL.
- [apps/api/src/modules/appearance/appearance.input.ts](../../apps/api/src/modules/appearance/appearance.input.ts): Valida la extensión recibida al guardar un borrador; TypeScript / NestJS.
- [apps/api/src/modules/appearance/appearance.service.ts](../../apps/api/src/modules/appearance/appearance.service.ts): Conserva, publica y recupera elementos con la transacción y permisos existentes; TypeScript / NestJS / PostgreSQL.
- [apps/api/test/appearance.test.mjs](../../apps/api/test/appearance.test.mjs): Verifica migración sobre borrador anterior, persistencia y compatibilidad de elementos; JavaScript / node:test / PostgreSQL.
- [apps/web/src/components/access-copy.tsx](../../apps/web/src/components/access-copy.tsx): Resuelve textos originales o institucionales y estilos por elemento; TypeScript / React.
- [apps/web/src/components/access-welcome.tsx](../../apps/web/src/components/access-welcome.tsx): Aplica la bienvenida publicada o la recibida en el lienzo; TypeScript / React.
- [apps/web/src/components/login-card.tsx](../../apps/web/src/components/login-card.tsx): Aplica textos y estilo al título sin cambiar los campos de autenticación; TypeScript / React.
- [apps/web/src/components/account-access.tsx](../../apps/web/src/components/account-access.tsx): Conserva la presentación personalizada también durante la consulta de acceso; TypeScript / React / Next.js.
- [apps/web/src/lib/studio-client.ts](../../apps/web/src/lib/studio-client.ts): Envía y valida el documento completo del borrador; TypeScript / Fetch.
- [apps/web/src/components/access-element-editor.tsx](../../apps/web/src/components/access-element-editor.tsx): Edita texto por idioma y tamaño, fuente y color del título seleccionado; TypeScript / React.
- [apps/web/src/components/appearance-editor.tsx](../../apps/web/src/components/appearance-editor.tsx): Integra selección, última vista válida, guardado y recuperación del documento; TypeScript / React.
- [apps/web/src/components/studio-preview.tsx](../../apps/web/src/components/studio-preview.tsx): Selecciona elementos reales y muestra el idioma elegido sin ejecutar HTML; TypeScript / React / postMessage.
- [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts): Añade los controles y mensajes accesibles en español; TypeScript.
- [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts): Añade los controles y mensajes accesibles en inglés; TypeScript.
- [apps/web/src/styles/studio.css](../../apps/web/src/styles/studio.css): Compone campos plegables, estilos de títulos y textos adaptables; CSS.
- [tests/e2e/studio-preview.test.mjs](../../tests/e2e/studio-preview.test.mjs): Comprueba la vista pública sin asumir que sus títulos sean los originales; JavaScript / node:test / HTTP.
- [STYLE_NAME.md](../../STYLE_NAME.md): Registra Apertura viva2.28 y la edición de elementos concretos; Markdown.
- [README.md](../../README.md): Explica entrada, migración y revisión del incremento22; Markdown.
- [docs/architecture.md](../../docs/architecture.md): Describe el documento de acceso independiente del tema y su evolución; Markdown.
- [docs/appearance.md](../../docs/appearance.md): Actualiza el alcance de edición, publicación y recuperación; Markdown.
- [docs/studio-roadmap.md](../../docs/studio-roadmap.md): Registra esta entrega y mantiene composición/CSS como pasos posteriores; Markdown.
- [docs/testing.md](../../docs/testing.md): Añade recorridos para texto, estilo, herencia y contraste; Markdown.
- [docs/development-journal.md](../../docs/development-journal.md): Registra autorización, pruebas, incidencias y límites reales; Markdown.
- [docs/decisions/0025-studio-access-elements.md](../../docs/decisions/0025-studio-access-elements.md): Documenta registro, compatibilidad y políticas de publicación de acceso; Markdown.
- [docs/deliveries/22-studio-access-elements.md](../../docs/deliveries/22-studio-access-elements.md): Reúne instrucciones, resultados y una línea por archivo; Markdown.
- [docs/security.md](../../docs/security.md): Explica contenido público, texto literal y autoridad conservada; Markdown.
- [docs/i18n.md](../../docs/i18n.md): Distingue traducciones de interfaz y textos institucionales por idioma; Markdown.
- [Captura de revisión](C:/Users/Pc-s/.codex/outputs/auluniva/access-elements-2-28.jpg): muestra el editor y el acceso personalizado de una institución temporal; JPEG.

## Referencias

[Decisión0025](../decisions/0025-studio-access-elements.md), [arquitectura](../architecture.md), [seguridad](../security.md), [idiomas](../i18n.md) y [pruebas](../testing.md).
