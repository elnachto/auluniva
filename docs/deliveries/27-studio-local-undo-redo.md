# Entrega27: Deshacer y Rehacer por pasos

16 de octubre de2026. Apertura viva2.33. Implementado; revisión visual pendiente.

## Qué cambia

Studio conserva hasta50 pasos de edición en memoria: tema, textos es/en,
composición, superficie e importación de archivos. Deshacer vuelve al anterior;
Rehacer lo recupera. La escritura seguida del mismo campo se agrupa en intervalos
de hasta750ms. Un cambio distinto tras Deshacer descarta la rama futura.

Guardar borrador conserva los pasos; publicar, descartar o consultar/recargar
inician otro historial. Deshacer después de guardar prepara cambios locales: no
modifica el borrador ni el publicado hasta usar sus acciones respectivas.
Volver al borrador guardado/publicado sustituye el nombre ambiguo de Deshacer
cambios locales y sigue restableciendo toda la configuración. Ahora esa acción,
Volver al diseño de Auluniva e importar también se pueden deshacer.

Sin otra persistencia, permisos, migraciones o dependencias. El historial de
Versiones publicadas mantiene su función. La exportación solo lleva los ajustes
presentes. Los pasos no viajan al servidor ni conceden permisos académicos.

## Cómo probarlo

1. Abre http://127.0.0.1:3000/administracion/apariencia e inicia sesión.
2. Cambia el color y una forma. Deshacer debe recuperar la forma y después el color;
   Rehacer debe volver a aplicarlos. Una escritura rápida se agrupa en un paso.
3. Importa un diseño y Probar en el editor. Deshacer debe recuperar los ajustes
   anteriores a importar; Rehacer debe volver a aplicar el archivo.
4. Guarda un borrador y Deshacer: debe volver a haber cambios locales. Rehacer
   debe recuperar el borrador guardado. El publicado no cambia por estas acciones.
5. Prueba Volver al borrador/publicado y Deshacer. Tras Deshacer, un cambio nuevo
   debe desactivar Rehacer. Consultar estado o recargar limpia la pila local.
6. Fuera de campos, prueba Ctrl+Z y Ctrl+Mayús+Z/Ctrl+Y; Meta en macOS. Dentro de
   campos, comprueba su deshacer nativo. Revisa idioma, foco y móvil320.

Puedes limitarte a editar y Volver al borrador/publicado antes de salir para no
modificar datos persistidos. Guardar sí cambia el borrador compartido y Publicar
cambia la institución. Revisa los cambios antes de publicar un tema real.

Comandos desde la raíz:

```powershell
pnpm.cmd test:studio-history
pnpm.cmd test:i18n
pnpm.cmd test:session-navigation
pnpm.cmd --filter @auluniva/appearance test
pnpm.cmd test:studio-preview
pnpm.cmd test
pnpm.cmd typecheck
pnpm.cmd build
```

## Verificación real y límites

**52 casos correctos en esta entrega:** historial8, contrato30, idiomas4,
navegación5, previewHTTP2 y disponibilidad3. Tipos web/API y build completo final
correctos. No se repitieron suites de integración API ni académicas; son alcances
distintos de los76 casos registrados en entrega26.

Ocho casos nuevos cubren pasos compuestos sin alias, escritura por campo/idioma,
importación y ramificación, color inválido recuperable, límite50, guardar/reset,
acciones/tiempo regresivo y política de atajos. Los handlers se compilan y los
catálogos conservan parámetros. La agrupación se calcula con fecha capturada antes
del actualizador React; no se modifica estado externo dentro del actualizador.

La herramienta del navegador falló antes de abrir una página con «failed to write
kernel assets: El sistema no puede encontrar la ruta especificada». Se reinició
su sesión y el mismo error se repitió. No fue posible verificar DOM, capturas,
teclado nativo, foco, lector de pantalla o móvil de esta entrega. Esas comprobaciones
quedan pendientes con el responsable; no se reutiliza una captura anterior como
evidencia. Los casos lógicos no sustituyen la revisión visual.

Desarrollo habitual y PostgreSQL siguieron activos. No se crearon cuentas, bases
temporales o fixtures, ni se cambiaron .env, datos académicos o tema persistido.
La guía instalada de Next16 confirma que dev usa .next/dev y permite build
concurrente; no fue necesario detener la vista previa del responsable.

## Archivos creados o modificados

- [studio-edit-history.ts](../../apps/web/src/lib/studio-edit-history.ts): Define snapshots, agrupación, límites y política de atajos; TypeScript.
- [studio-edit-history.test.mjs](../../apps/web/test/studio-edit-history.test.mjs): Prueba recuperación, ramas, guardado y atajos sin navegador; JavaScript / node:test.
- [appearance-editor.tsx](../../apps/web/src/components/appearance-editor.tsx): Integra pasos locales, controles y teclado con borrador/publicación; TypeScript / React.
- [studio.css](../../apps/web/src/styles/studio.css): Distribuye Deshacer/Rehacer usando tokens y ajuste de ancho; CSS.
- [es.ts](../../apps/web/src/i18n/es.ts): Añade nombres, estados y ayudas en español; TypeScript.
- [en.ts](../../apps/web/src/i18n/en.ts): Añade los mismos mensajes en inglés; TypeScript.
- [package.json web](../../apps/web/package.json): Expone test:studio-history; JSON / pnpm.
- [package.json raíz](../../package.json): Permite ejecutar el nuevo test desde la raíz; JSON / pnpm.
- [STYLE_NAME.md](../../STYLE_NAME.md): Registra Apertura viva2.33 y sus controles compartidos; Markdown.
- [README.md](../../README.md): Apunta al incremento vigente; Markdown.
- [architecture.md](../architecture.md): Distingue historial local y revisiones persistentes; Markdown.
- [appearance.md](../appearance.md): Explica pasos, guardado y atajos; Markdown.
- [studio-roadmap.md](../studio-roadmap.md): Registra avance y revisión pendiente; Markdown.
- [security.md](../security.md): Describe memoria local y autoridad del servidor; Markdown.
- [testing.md](../testing.md): Añade comandos y pruebas manuales del historial; Markdown.
- [development-journal.md](../development-journal.md): Registra implementación, resultados y límite del navegador; Markdown.
- [0029-studio-local-undo-redo.md](../decisions/0029-studio-local-undo-redo.md): Justifica historial, agrupación, persistencia y atajos; Markdown.
- [27-studio-local-undo-redo.md](27-studio-local-undo-redo.md): Reúne pruebas, límites e inventario por archivo; Markdown.

Revisar este incremento antes de iniciar otra ampliación.
