# Base de Apariencia — Apertura viva 2.14

10 de octubre de 2026. Un botón Preferencias agrupa idioma y movimiento;
ruta de sectores sin cápsulas; controles/patrones comunes alimentados por tokens.
Apariencia permite cambiar color, títulos, formas, fondo y espaciado con vista
previa y guardado reales. Se conserva el tema anterior al actualizar el esquema.

## Cómo probar

La vista habitual está ejecutándose en http://127.0.0.1:3000/administracion/apariencia.
La octava migración ya está aplicada en este equipo. Si se reinicia el equipo:
iniciar Docker Desktop y PostgreSQL, después pnpm.cmd dev desde la raíz.

1. Abrir Preferencias arriba: Español/English sin menú desplegable y control de
   movimiento dentro del panel. Cambiar idioma/movimiento, cerrar con botón o
   Escape; el foco regresa. Recargar conserva la preferencia del navegador.
2. En Apariencia elegir fondo y espaciado, además de color/fuente/formas. Comparar
   el marco y la muestra: son los mismos tokens y controles del LMS. Tab entra
   en las opciones; flechas seleccionan. El texto de las instituciones no se traduce.
3. Cancelar recupera el tema vigente; salir descarta el borrador. Para probar
   persistencia, Guardar y recargar; recorrer Inicio, Cursos y Organización.
   Guardar afecta esta instalación. Anotar valores previos si se desea restablecerlos;
   aún no hay restauración de versiones desde la interfaz.
4. Abrir Sedes y áreas → seguridad: Ejemplo y seguridad forman una ruta sencilla.
   Pulsar Ejemplo vuelve al nivel principal. Formularios de Añadir/Editar/Mover
   comparten controles y diálogo, conservando la autorización del servidor.
5. Revisar en móvil y con teclado. En sistema con movimiento reducido debe
   prevalecer, mostrarlo en Preferencias y deshabilitar el control; esa configuración
   no se cambió/emuló en esta entrega, por lo que requiere revisión adicional.

Pruebas desde la raíz:

```powershell
pnpm.cmd typecheck
pnpm.cmd test:appearance
pnpm.cmd test:i18n
$env:EXPECTED_DATABASE_STATUS = 'available'
pnpm.cmd test
Remove-Item Env:\EXPECTED_DATABASE_STATUS
```

Para una instalación nueva o checkout que no haya actualizado: pnpm.cmd db:migrate
antes de iniciar. Nunca borrar el volumen de PostgreSQL para aplicar estos campos.

## Comprobado y pendiente

25 pruebas distintas aprobadas: contrato 5, API/PostgreSQL 13, idiomas 4 y
disponibilidad 3 con PostgreSQL exigido disponible. Tipos de web/API y compilaciones
API y producción Next aprobados. Las pruebas de Apariencia comprueban migración
sobre un tema de esquema 1, campos permitidos, origen/sesión, contraste, persistencia,
concurrencia, rollback de auditoría, aislamiento institucional y privilegios SQL.
Cliente anterior que omite fondo/espaciado conserva los valores vigentes.

Navegador con institución temporal separada: acceso, radios con flechas, opciones
seleccionadas, vista previa, guardar/recargar, cancelar, descartar al salir, conservar
borrador al cambiar idioma/movimiento, Escape y retorno del foco. Fondo marfil,
densidad compacta, título Hanken y forma suave llegan al catálogo de cursos.
Curso temporal creado, detalle y vista estudiante revisados. Área temporal con
nombre largo creada y abierta: ruta transparente y sin desbordamiento a 320 px.
Editor, Cursos y vista estudiante: ancho documento 305 px en viewport 320 px.
Preferencias móvil: diálogo 304 px, cierre/foco correctos y fondo modal; interfaz
estática sin movimiento cuando se elige off. Recarga conserva off e idioma.

La base temporal se eliminó con su herramienta habitual; cero bases de prueba
restantes. Desarrollo normal restaurado: una sede/área, cero cursos, ocho
migraciones. Tema real #e02200/expressive/rounded, revisión 2, conserva fecha y
opciones anteriores; último evento anterior sigue en esquema 1/revisión 2.
Fila actual agrega mist/comfortable y esquema 2. No se guardó un tema nuevo en
la instalación habitual para las pruebas. Lectura real de Apariencia y ruta
Ejemplo → seguridad confirmadas; sin errores en la consola de la pestaña nueva.

Pendientes: movimiento reducido del sistema ejecutado/emulado, almacenamiento
bloqueado, sincronización entre pestañas, pausa en segundo plano, teléfono físico,
zoom 200 %, otros navegadores y auditoría de lector de pantalla/alto contraste.
No dar por comprobados esos casos por tener código. CSS libre, bloques, editor de
código, publicación independiente, identidad institucional subida y delegación
siguen pendientes. No se inicia otra etapa sin revisar esta con el responsable.

## Archivos: función y tecnología

Treinta archivos: siete nuevos y veintitrés modificados. Carpetas generadas de
compilación no forman parte del inventario de código fuente. La captura de revisión
está fuera del repositorio.

| Archivo                                                                                                                             | Función y tecnología                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [index.js](C:/Users/Pc-s/Desktop/Auluniva/packages/appearance/index.js)                                                             | Valida el contrato 2 y proyecta fondo/densidad junto al tema existente — JavaScript ESM.                     |
| [index.d.ts](C:/Users/Pc-s/Desktop/Auluniva/packages/appearance/index.d.ts)                                                         | Define las cinco opciones y el esquema compartido — declaraciones TypeScript.                                |
| [appearance.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/packages/appearance/test/appearance.test.mjs)                                  | Comprueba opciones, proyección segura y contraste de fondos — Node.js test.                                  |
| [appearance.input.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/appearance/appearance.input.ts)                           | Valida campos nuevos y permite omisión compatible sin reset — NestJS y TypeScript.                           |
| [appearance.service.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/appearance/appearance.service.ts)                       | Guarda los cinco ajustes bajo sesión, revisión y auditoría atómica — NestJS, TypeScript y PostgreSQL.        |
| [1791676800000-appearance-foundation.js](C:/Users/Pc-s/Desktop/Auluniva/apps/api/migrations/1791676800000-appearance-foundation.js) | Amplía el esquema y privilegios preservando tema/historial — JavaScript, node-pg-migrate y SQL; nuevo.       |
| [appearance.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/apps/api/test/appearance.test.mjs)                                             | Verifica migración previa, persistencia, cliente anterior y límites existentes — Node.js, HTTP y PostgreSQL. |
| [choice-field.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/ui/choice-field.tsx)                                      | Comparte elecciones visibles con teclado nativo — React, TypeScript y radios HTML; nuevo.                    |
| [location-path.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/ui/location-path.tsx)                                    | Comparte rutas de nombres accionables y nivel actual — React, TypeScript y HTML; nuevo.                      |
| [workspace-preferences.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/workspace-preferences.tsx)                       | Agrupa idioma/movimiento personales en un modal accesible — React, TypeScript y dialog HTML; nuevo.          |
| [institutional-shell.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/institutional-shell.tsx)                           | Simplifica la cabecera e integra Preferencias — Next.js, React y TypeScript.                                 |
| [academic-organization.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/academic-organization.tsx)                       | Usa ruta y estilos de diálogo compartidos conservando los recorridos — React y TypeScript.                   |
| [appearance-editor.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/appearance-editor.tsx)                               | Añade fondo/densidad, opciones visibles y muestra de controles reales — React y TypeScript.                  |
| [es.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/es.ts)                                                                     | Traduce preferencias y ajustes nuevos al español — catálogo TypeScript.                                      |
| [en.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/en.ts)                                                                     | Traduce los mismos controles y nombres accesibles al inglés — catálogo TypeScript.                           |
| [globals.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/app/globals.css)                                                          | Carga la capa común del LMS — CSS y Next.js.                                                                 |
| [workspace-controls.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace-controls.css)                                 | Centraliza botones, campos, opciones, diálogos, ruta y densidad — CSS y tokens; nuevo.                       |
| [workspace.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace.css)                                                   | Retira reglas sustituidas de controles/ruta y conserva composición — CSS.                                    |
| [workspace-motion.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace-motion.css)                                     | Aplica entradas al diálogo común y respuesta a opciones — CSS y keyframes.                                   |
| [README.md](C:/Users/Pc-s/Desktop/Auluniva/README.md)                                                                               | Describe el estado actual y la prioridad de Apariencia — Markdown.                                           |
| [architecture.md](C:/Users/Pc-s/Desktop/Auluniva/docs/architecture.md)                                                              | Explica las capas visuales y evolución compatible del contrato — Markdown.                                   |
| [appearance.md](C:/Users/Pc-s/Desktop/Auluniva/docs/appearance.md)                                                                  | Documenta uso, persistencia, componentes y límites de Studio — Markdown.                                     |
| [security.md](C:/Users/Pc-s/Desktop/Auluniva/docs/security.md)                                                                      | Actualiza los campos expuestos y autorizados del tema — Markdown.                                            |
| [STYLE_NAME.md](C:/Users/Pc-s/Desktop/Auluniva/STYLE_NAME.md)                                                                       | Evoluciona Apertura viva 2.14 con controles, preferencias y densidad — Markdown.                             |
| [files.md](C:/Users/Pc-s/Desktop/Auluniva/docs/files.md)                                                                            | Enlaza el inventario de esta entrega — Markdown.                                                             |
| [testing.md](C:/Users/Pc-s/Desktop/Auluniva/docs/testing.md)                                                                        | Añade pasos de tema/preferencias y actualiza acceso al movimiento — Markdown.                                |
| [roadmap.md](C:/Users/Pc-s/Desktop/Auluniva/docs/roadmap.md)                                                                        | Registra la nueva prioridad sin dar por terminada la delegación — Markdown.                                  |
| [0013-appearance-foundation.md](C:/Users/Pc-s/Desktop/Auluniva/docs/decisions/0013-appearance-foundation.md)                        | Registra contrato, controles nativos, compatibilidad y decisiones — Markdown ADR; nuevo.                     |
| [development-journal.md](C:/Users/Pc-s/Desktop/Auluniva/docs/development-journal.md)                                                | Registra pruebas ejecutadas, estado local y pendientes reales — Markdown.                                    |
| [10-appearance-foundation.md](C:/Users/Pc-s/Desktop/Auluniva/docs/deliveries/10-appearance-foundation.md)                           | Entrega pasos, resultados y una línea por archivo — Markdown; nuevo.                                         |
