# Entrega26: importar y exportar diseños

16 de octubre de2026. Apertura viva2.32. Implementación lista para revisión.

## Qué puedes hacer

En Administración → Apariencia, Importar y exportar permite descargar los ajustes
actuales del editor como auluniva-studio.json y reutilizarlos en otra instalación.
Incluye color, fuente, formas, fondo, espaciado y los textos/composición/superficie
del acceso en es/en. Los textos institucionales se conservan literalmente.

Elegir archivo primero valida y presenta el nombre y color. Probar en el editor
reemplaza el diseño local y actualiza el lienzo. Guardar borrador lo conserva y
Publicar lo aplica por separado. Si tienes cambios locales, puedes exportarlos
antes de reemplazarlos; Cancelar los conserva. Deshacer vuelve a la base guardada
del destino, no a las ediciones locales reemplazadas.

No exporta cuentas, cursos, permisos, sesiones, historial ni versiones de
concurrencia. No es un backup ni un editor de CSS. Sin nuevas dependencias,
migraciones o rutas de API. Formato1, JSON hasta128KiB y contraste validado.

## Cómo probarlo

1. Abre http://127.0.0.1:3000/administracion/apariencia e inicia sesión si hace falta.
2. Cambia un color o un texto sin guardar. Abre Importar y exportar y Exportar
   diseño: el archivo debe incluir ese cambio y los dos idiomas.
3. Elige el archivo. Antes de Probar en el editor, comprueba que el lienzo todavía
   conserva su diseño anterior. Cancela y vuelve a elegirlo para probar de nuevo.
4. Aplica el archivo y revisa el lienzo. Guardar borrador conserva la importación
   al recargar; el acceso publicado solo cambia después de Publicar.
5. Para probar sin cambiar la publicación, limita la prueba a cambios locales y
   Deshacer. Guardar modifica el borrador compartido; Publicar afecta a tu institución.
6. Prueba un JSON con versión desconocida, un campo settings.css o más128KiB:
   debe rechazarse sin reemplazar el editor. Comprueba teclado, idioma y móvil.

Desde la raíz, con PostgreSQL y desarrollo en ejecución:

```powershell
pnpm.cmd test:appearance
pnpm.cmd test:i18n
pnpm.cmd test:session-navigation
pnpm.cmd test:studio-preview
pnpm.cmd test
```

## Verificación realizada

**76 casos correctos:** contrato30, API32, idiomas4, navegación5, previewHTTP2 y
disponibilidad3. Cinco casos nuevos de contrato y uno de API. Comprobación de tipos
web/API y compilación completa correctas; build final posterior al ajuste de foco
y límite de tamaño. No se repitieron todas las suites académicas.

Contrato: exportación por proyección, copias independientes, textos/idiomas,
composición/superficie, campos ajenos, versión, BOM, bytes UTF-8, documentos previos
y todos los textos al máximo incluso con caracteres escapados por JSON. API:
importación → borrador privado → publicación pública; continúan pasando las
pruebas de política, CSRF, concurrencia, auditoría y revocación existentes.

Navegador IAB en base aislada: archivo incompatible y demasiado grande rechazados;
selección válida sin aplicar; aviso ante cambios locales; Cancelar conserva color;
aplicar actualiza lienzo; descarga real abierta y validada con el parser compartido;
guardar/recargar/publicar; acceso real con orden login/welcome, cristal y forma recta.
Inglés y título inglés importado comprobados. Cancelar mediante Enter devuelve foco
a Elegir archivo. Viewport320: ancho305/scroll305 sin desbordar, panel241 y nombre145.
Viewport e idioma español restaurados; sin nuevas animaciones. Consola errores0.

Durante el cierre los procesos de revisión dejaron de estar disponibles. Se
verificó la base temporal restante por nombre y contenido exclusivo de esta prueba
y se eliminó; temporales0 confirmado. Docker necesitó recuperar un socket temporal
bloqueado; directorios run conservados con sufijo UUID, sin borrar volúmenes ni
alterar configuración global. Desarrollo habitual API3001/web3000 y PostgreSQL
healthy restaurados; pruebas HTTP finales correctas. No cambios en .env,
contraseñas reales, datos académicos o apariencia persistida habitual.

La prueba visual usó127.0.0.1:21999; sesión temporal cerrada desde interfaz. Para
futuras revisiones, preferir --web-origin=http://localhost:21999 y separar cookies
del host habitual. No teléfono físico, todos los navegadores, lector de pantalla
completo, firma de archivos, migración de formatos futuros o CSS avanzado.

## Archivos creados o modificados

- [studio-transfer.js](../../packages/appearance/studio-transfer.js): Serializa/valida el formato versionado, límite y proyección de diseño; JavaScript ESM.
- [studio-transfer.d.ts](../../packages/appearance/studio-transfer.d.ts): Tipa transferencia y errores de archivo; TypeScript.
- [studio-transfer.test.mjs](../../packages/appearance/test/studio-transfer.test.mjs): Prueba límites, compatibilidad, rechazo y conservación del diseño; JavaScript / node:test.
- [package.json](../../packages/appearance/package.json): Expone el contrato de transferencia compartido; JSON / pnpm.
- [studio-transfer.tsx](../../apps/web/src/components/studio-transfer.tsx): Gestiona lectura local, revisión, descarga y foco accesible; TypeScript / React.
- [appearance-editor.tsx](../../apps/web/src/components/appearance-editor.tsx): Integra importación local con el lienzo y borrador existentes; TypeScript / React.
- [es.ts](../../apps/web/src/i18n/es.ts): Añade instrucciones, acciones y errores en español; TypeScript.
- [en.ts](../../apps/web/src/i18n/en.ts): Añade las mismas claves y parámetros en inglés; TypeScript.
- [studio.css](../../apps/web/src/styles/studio.css): Estiliza la revisión de archivo con tokens y nombre adaptable; CSS.
- [appearance.test.mjs](../../apps/api/test/appearance.test.mjs): Comprueba persistencia y publicación de ajustes transferidos; JavaScript / node:test / PostgreSQL.
- [identity-preview.mjs](../../apps/api/test/identity-preview.mjs): Permite elegir un origen local para revisión aislada; JavaScript / Node.js.
- [STYLE_NAME.md](../../STYLE_NAME.md): Registra Apertura viva2.32 y las reglas del panel plegable; Markdown.
- [README.md](../../README.md): Apunta a la entrega vigente; Markdown.
- [architecture.md](../architecture.md): Documenta transferencia sin contexto de autoridad ni nuevas rutas; Markdown.
- [appearance.md](../appearance.md): Explica exportación, importación y Deshacer; Markdown.
- [studio-roadmap.md](../studio-roadmap.md): Registra el incremento y su alcance; Markdown.
- [security.md](../security.md): Describe límites, proyección, validación local y autoridad del servidor; Markdown.
- [testing.md](../testing.md): Añade pasos y comandos para comprobar el intercambio; Markdown.
- [development-journal.md](../development-journal.md): Registra implementación, pruebas, incidencias y limpieza; Markdown.
- [0028-studio-design-transfer.md](../decisions/0028-studio-design-transfer.md): Justifica formato, compatibilidad, permisos y evolución; Markdown.
- [26-studio-design-transfer.md](26-studio-design-transfer.md): Reúne entrega, pruebas e inventario; Markdown.

Recursos de revisión fuera del repositorio:

- C:/Users/Pc-s/.codex/outputs/auluniva/studio-transfer-valid-26.json: Diseño válido reutilizable de la revisión; JSON.
- C:/Users/Pc-s/.codex/outputs/auluniva/studio-transfer-invalid-26.json: Archivo con campo ajeno para comprobar el rechazo; JSON.
- C:/Users/Pc-s/.codex/outputs/auluniva/studio-transfer-large-26.json: Archivo que supera128KiB para comprobar el límite; datos de prueba.
- C:/Users/Pc-s/Downloads/auluniva-studio.json: Descarga real del editor, verificada tras exportar; JSON.
- C:/Users/Pc-s/.codex/outputs/auluniva/studio-transfer-2-32.jpg: Captura inspeccionada del panel y lienzo; JPEG.

Revisar este incremento antes de comenzar otra ampliación.
