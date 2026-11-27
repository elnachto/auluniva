# Entrega 09: organización más clara, revisión 2.11

10 de octubre de 2026. Corrección de la interfaz existente, sin avanzar a cuentas
docentes ni permisos delegados. La lista aparece primero. Abrir recorre las partes
de una sede o área; la ruta completa permite volver. Añadir fija la ubicación al
lugar abierto; Editar cambia datos; Mover cambia únicamente el destino. Diálogos
nativos con ayuda breve, cierre por Escape y retorno de foco. Sin paquetes,
migraciones nuevas ni cambios en los permisos del servidor.

## Cómo revisarla

1. Abrir http://127.0.0.1:3000/administracion/organizacion y recargar.
2. Pulsar Abrir en una parte existente. Comprobar su nombre y la ruta superior.
3. Pulsar Añadir aquí: «Se guardará dentro de…» debe indicar ese lugar. Cancelar
   o Escape vuelve a la lista sin guardar. No crear datos descartables en tu base.
4. Editar debe ofrecer nombre, tipo y código; Mover debe ofrecer solo Destino.
   Cancelar ambas acciones permite revisar sin modificar registros.
5. Revisar una ventana estrecha y alternar español/inglés antes de abrir el diálogo.
   Nombres y contenidos de la institución conservan su idioma original.

Para probar guardados y movimientos, usar la instalación temporal descrita en
[testing.md](C:/Users/Pc-s/Desktop/Auluniva/docs/testing.md). Desde la raíz:

```powershell
pnpm.cmd test:organization
pnpm.cmd test:i18n
pnpm.cmd --filter @auluniva/web typecheck
```

Con desarrollo en marcha, ejecutar pnpm.cmd test. Esta revisión ejecutó 36 casos
distintos: organización/estructura 29, idiomas 4 y disponibilidad 3 con base
exigida disponible. Compilación API y producción web aprobadas. UI con base
temporal: tres niveles, ruta, creación, edición, movimiento conservando hijos,
rechazo de ciclo, cancelar/Escape, foco inicial y retorno tras guardar; es/en y
anchos 320, 768 y escritorio. No equivale a revisión humana, teléfono físico,
zoom 200 %, otros navegadores ni auditoría completa de accesibilidad/seguridad.

Se cerró la base temporal y se restauró el desarrollo habitual. No se cambiaron
archivos de entorno ni datos reales. Una parte raíz, cero cursos y apariencia
verde versión 1 conservados. Captura de escritorio final: instalación habitual;
capturas móviles: institución temporal. Resultados e incidencias en el diario.

## Archivos: una línea por función y tecnología

Doce modificados y uno nuevo. Los enlaces apuntan a esta copia local.

| Archivo                                                                                                       | Función y tecnología                                                                                   |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [academic-organization.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/academic-organization.tsx) | Organiza lista, ruta y diálogos separados con estado privado y foco — React, TypeScript y HTML dialog. |
| [unit-parent-picker.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/unit-parent-picker.tsx)       | Identifica la institución en el destino y conserva selección paginada — React y TypeScript.            |
| [organization-client.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/lib/organization-client.ts)              | Consulta los antecesores del lugar abierto sin descargar toda la estructura — TypeScript y Fetch.      |
| [workspace.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace.css)                             | Da forma a filas, ruta y diálogo adaptable mediante tokens institucionales — CSS.                      |
| [es.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/es.ts)                                               | Define acciones, contexto y nombres accesibles en español — catálogo tipado TypeScript.                |
| [en.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/en.ts)                                               | Define las mismas acciones, contexto y nombres accesibles en inglés — catálogo tipado TypeScript.      |
| [README.md](C:/Users/Pc-s/Desktop/Auluniva/README.md)                                                         | Actualiza el estado real y las acciones disponibles — Markdown.                                        |
| [STYLE_NAME.md](C:/Users/Pc-s/Desktop/Auluniva/STYLE_NAME.md)                                                 | Registra Apertura viva 2.11 y sus criterios de composición e interacción — Markdown.                   |
| [organization.md](C:/Users/Pc-s/Desktop/Auluniva/docs/organization.md)                                        | Explica el nuevo recorrido y mantiene la delegación como siguiente trabajo pendiente — Markdown.       |
| [testing.md](C:/Users/Pc-s/Desktop/Auluniva/docs/testing.md)                                                  | Actualiza pasos de revisión y prueba aislada para las acciones separadas — Markdown.                   |
| [development-journal.md](C:/Users/Pc-s/Desktop/Auluniva/docs/development-journal.md)                          | Registra cambios, verificaciones ejecutadas, incidencias y límites — Markdown.                         |
| [files.md](C:/Users/Pc-s/Desktop/Auluniva/docs/files.md)                                                      | Actualiza el inventario y enlaza esta revisión — Markdown.                                             |
| [09-organization-clarity.md](C:/Users/Pc-s/Desktop/Auluniva/docs/deliveries/09-organization-clarity.md)       | Reúne entrega, instrucciones de prueba y resumen por archivo — Markdown; nuevo.                        |
