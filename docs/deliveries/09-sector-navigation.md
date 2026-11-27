# Ruta y controles de sectores, revisión 2.12

10 de octubre de 2026. Ajuste solicitado después de aprobar provisionalmente la
pantalla de organización. Abrir ya no lleva flecha. La ruta muestra botones de
antecesores y ubicación actual resaltada, con nombres completos y lista ordenada
accesible. Volver tampoco lleva flecha. El selector nativo de destino incorpora
más espacio y volumen, conservando sus opciones, paginación y teclado.

## Probar

1. Recargar http://127.0.0.1:3000/administracion/organizacion.
2. Abrir una sede o área: el botón dice solo Abrir. La ruta resalta el lugar actual;
   pulsar el nombre de la institución vuelve a sus sedes y áreas.
3. Pulsar Mover, comprobar Destino y Cancelar sin guardar. Revisar a 320 px y
   en escritorio; alternar es/en. Los nombres propios no se traducen.

Tipos web y cuatro pruebas de idiomas aprobados. Revisión de la instalación
habitual sin escrituras: ida/vuelta entre institución y sector, selector nativo
de Mover, Cancelar, es/en y ancho móvil 320 px (documento 305 px; ruta 209 px).
Viewport e idioma español restaurados. No se repitieron pruebas de persistencia:
este ajuste no modifica cliente HTTP, API ni permisos. No hay dependencias nuevas.
Captura de escritorio fuera del código: C:/Users/Pc-s/.codex/outputs/auluniva/
09-ruta-sectores-escritorio.jpg. No constituye auditoría completa de accesibilidad.

Apariencia sigue ofreciendo color, fuente de títulos y formas persistentes. El
LMS consume esos tokens; no se implementan todavía Studio, CSS libre ni edición
de bloques. Organización y permisos siguen siendo la prioridad acordada.

## Archivos

| Archivo                                                                                                       | Función y tecnología                                                                                |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [academic-organization.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/academic-organization.tsx) | Separa antecesores y ubicación actual y retira flechas de acciones — React, TypeScript, HTML y SVG. |
| [workspace.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace.css)                             | Diseña ruta redondeada y selector de destino mediante tokens institucionales — CSS.                 |
| [STYLE_NAME.md](C:/Users/Pc-s/Desktop/Auluniva/STYLE_NAME.md)                                                 | Registra composición y controles de Apertura viva 2.12 — Markdown.                                  |
| [development-journal.md](C:/Users/Pc-s/Desktop/Auluniva/docs/development-journal.md)                          | Registra alcance, resultados reales y pendientes — Markdown.                                        |
| [files.md](C:/Users/Pc-s/Desktop/Auluniva/docs/files.md)                                                      | Enlaza esta entrega en el inventario — Markdown.                                                    |
| [09-sector-navigation.md](C:/Users/Pc-s/Desktop/Auluniva/docs/deliveries/09-sector-navigation.md)             | Reúne instrucciones de prueba y función/tecnología de los seis archivos — Markdown; nuevo.          |
