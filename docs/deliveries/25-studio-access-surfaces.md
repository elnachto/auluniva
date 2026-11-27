# Entrega25: material, forma y espacios del acceso

15 de octubre de 2026. Apertura viva2.31. Para revisión.

Studio incorpora **Estilo del acceso**: sólido o cristal para el formulario,
forma original/recta/redondeada, espacio interior y separación entre bloques.
Mantiene la composición, los textos por idioma y la publicación con historial.

## Cómo probarlo

1. Abre [Apariencia](http://127.0.0.1:3000/administracion/apariencia), inicia sesión
   y selecciona **Estilo del acceso**. Recarga si tu pestaña tiene la versión anterior.
2. Elige **Cristal** y alterna **Recta / Redondeada**. Cambia **Espacio interior**
   y **Separación entre bloques**; comprueba el cambio inmediato del lienzo.
   Original hereda el diseño institucional previo. Forma/interior/material afectan
   al formulario; separación afecta a los bloques del acceso.
3. En **Composición**, mueve formulario/bienvenida. Vuelve al estilo: ambas partes
   de la configuración deben conservarse juntas.
4. **Guarda el borrador**, recarga y comprueba sus opciones. Publica cuando quieras
   aplicar el diseño y abre [el acceso](http://127.0.0.1:3000/acceso) en otra pestaña.
5. Prueba **Móvil** y entrada desde una pantalla pequeña. El formulario debe seguir
   siendo legible y operativo.
6. **Restablecer estilo del acceso** prepara los valores originales de esas cuatro
   opciones, conservando orden, textos y títulos. **Deshacer cambios locales** vuelve
   al estado guardado. El historial permite recuperar también el estilo al preparar,
   guardar y publicar una revisión anterior.

Si un título tiene poco contraste en cristal, se bloquea el guardado y el lienzo
mantiene la última configuración válida. Puedes volver al color original del título
o elegir uno oscuro en Tarjeta de entrada → Estilo de este título. No se oscurecen
automáticamente los colores institucionales.

## Alcance y conservación

No requiere dependencias nuevas o migraciones. Configuraciones anteriores conservan
sólido y forma/espacios originales; adaptación en memoria sin reescribir historial.
Los ajustes son propios del acceso. Superficies sigue controlando el tema general
del LMS. El arte y marca, cuentas, datos académicos y permisos se conservan.

Web/API actuales deben desplegarse juntas. Clientes anteriores con validación estricta
no entienden el campo nuevo; enviar el documento completo sin surface prepara el
estilo original. No es una edición parcial de una propiedad.

El cristal es deliberadamente claro: base blanca0.94, tinte suave del tema, desenfoque
cuando se admite y contraste validado contra un fondo conservador. Sin soporte de
desenfoque se conserva blanco; hay reglas para reducción de transparencia y colores
forzados. No se da por comprobada su activación en todos los sistemas. No se añade
movimiento automático ni ajuste libre de opacidad/CSS.

Las publicaciones visuales de prueba se hicieron en una institución temporal,
eliminada al terminar. Tu configuración publicada habitual no recibió esos cambios.
Servicio normal web3000/API3001 y PostgreSQL disponibles al terminar.

## Verificación realizada

**70 casos correctos:** contrato25, API31, idiomas4, navegación5, preview/cabeceras
HTTP2 y disponibilidad3. Tipos web/API y compilación completa correctos. Cuatro
casos compartidos y dos de API añadidos. No se repitieron las suites académicas.

Se verifican opciones/claves exactas, rechazo de CSS y valores ajenos, herencia
histórica sin mutar documentos, contraste de cristal, guardado privado y reinicio,
publicación pública, recuperación con composición y rechazo atómico. Las pruebas
existentes de permisos, CSRF, concurrencia y revocación siguen pasando.

En navegador IAB: base original de tarjeta28px, forma Recta0px en tarjeta/campos,
Redondeada40px/20px mediante teclado, interior amplio, separación compacta,
color #767676 rechazado en cristal conservando la última vista válida y #155344
aceptado. Borrador/recarga/publicación1 conservaron estilo junto a orden login/welcome.
Acceso real mostró cristal y permitió entrar con returnTo de Apariencia.
Restablecer solo superficie conservó el orden; Deshacer recuperó cristal.

Formulario320 sin desbordamiento (305/305), campos225×51.6px e interior24px.
Panel320 también305/305; se restableció el viewport. Opacidad final0.94, desenfoque18px
y radio40px comprobados tras centralizar el límite de contraste. Consola sin errores;
permanece el aviso anterior de logo/LCP. Idioma original English y movimiento activo
se conservaron al cerrar; captura final en español de la instalación temporal.

Al comienzo Docker/PostgreSQL estaban apagados y las pruebas de API se cancelaron
por conexión rechazada. Arrancar Docker encontró un socket temporal bloqueado.
Se verificaron las rutas, conservaron los temporales en una copia con identificador
único y reinició Docker, sin borrar volúmenes/configuraciones globales. Después
PostgreSQL healthy y todas las pruebas finales correctas.

Sin teléfono físico, todos los navegadores, simulación de reducción de transparencia/
colores forzados o auditoría completa de accesibilidad/seguridad. CSS libre, nuevos
materiales y otras páginas requieren la siguiente revisión.

## Archivos creados o modificados

- [packages/appearance/access-surface.js](../../packages/appearance/access-surface.js): Define opciones, valores originales y el vínculo entre opacidad y contraste de cristal; JavaScript ESM.
- [packages/appearance/access-surface.d.ts](../../packages/appearance/access-surface.d.ts): Tipa materiales, formas, espacios y constantes compartidas; TypeScript.
- [packages/appearance/test/access-surface.test.mjs](../../packages/appearance/test/access-surface.test.mjs): Prueba herencia histórica, opciones registradas, copias y contraste contextual; JavaScript / node:test.
- [packages/appearance/access-page.js](../../packages/appearance/access-page.js): Valida la extensión de superficie y aplica el fondo conservador del material; JavaScript.
- [packages/appearance/access-page.d.ts](../../packages/appearance/access-page.d.ts): Añade superficie opcional al documento de acceso; TypeScript.
- [packages/appearance/studio-document.js](../../packages/appearance/studio-document.js): Exporta el contrato y los valores compartidos para web y API; JavaScript ESM.
- [apps/api/test/appearance.test.mjs](../../apps/api/test/appearance.test.mjs): Verifica guardado, reinicio, publicación, recuperación y rechazo atómico del estilo; JavaScript / node:test / PostgreSQL.
- [apps/web/src/components/access-layout.tsx](../../apps/web/src/components/access-layout.tsx): Comparte atributos de estilo y opacidad entre acceso publicado y lienzo; TypeScript / React.
- [apps/web/src/components/access-surface-editor.tsx](../../apps/web/src/components/access-surface-editor.tsx): Ofrece material, forma, interior, separación y restablecimiento local; TypeScript / React.
- [apps/web/src/components/appearance-editor.tsx](../../apps/web/src/components/appearance-editor.tsx): Integra Estilo del acceso en el borrador completo de Studio; TypeScript / React.
- [apps/web/src/components/studio-preview.tsx](../../apps/web/src/components/studio-preview.tsx): Reconoce la nueva familia en la comunicación validada del lienzo; TypeScript / React / postMessage.
- [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts): Añade controles y ayudas accesibles en español; TypeScript.
- [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts): Añade los mismos controles y ayudas en inglés; TypeScript.
- [apps/web/src/styles/studio.css](../../apps/web/src/styles/studio.css): Proyecta materiales, formas y espacios mediante tokens locales y reglas móviles; CSS.
- [STYLE_NAME.md](../../STYLE_NAME.md): Registra Apertura viva2.31 y sus reglas de superficie y lectura; Markdown.
- [README.md](../../README.md): Señala el incremento y la guía vigente; Markdown.
- [docs/architecture.md](../../docs/architecture.md): Describe la extensión de superficie compartida sin migraciones o nuevos permisos; Markdown.
- [docs/appearance.md](../../docs/appearance.md): Explica alcance, contraste y restablecimiento del estilo de acceso; Markdown.
- [docs/studio-roadmap.md](../../docs/studio-roadmap.md): Registra la entrega y mantiene la siguiente etapa pendiente de revisión; Markdown.
- [docs/security.md](../../docs/security.md): Documenta valores permitidos, base clara y contraste del cristal; Markdown.
- [docs/testing.md](../../docs/testing.md): Añade instrucciones y resultados del estilo de acceso; Markdown.
- [docs/development-journal.md](../../docs/development-journal.md): Registra autorización, pruebas, incidencias, limpieza y límites reales; Markdown.
- [docs/decisions/0027-studio-access-surfaces.md](../../docs/decisions/0027-studio-access-surfaces.md): Fija contrato, conservación, tokens y políticas de lectura del material; Markdown.
- [docs/deliveries/25-studio-access-surfaces.md](../../docs/deliveries/25-studio-access-surfaces.md): Reúne pasos de prueba y una línea por archivo con su tecnología; Markdown.
- [Captura final](C:/Users/Pc-s/.codex/outputs/auluniva/studio-surfaces-2-31.jpg): muestra los controles y el acceso personalizado de una institución temporal; JPEG.

[Decisión0027](../decisions/0027-studio-access-surfaces.md) y
[diario de desarrollo](../development-journal.md).

