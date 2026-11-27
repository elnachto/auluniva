# Movimiento del LMS — Apertura viva 2.13

10 de octubre de 2026. Entradas de páginas/paneles, filas y diálogos; respuesta de
botones, tarjetas e iconos. La ilustración decorativa de Inicio flota suavemente;
datos y formularios no tienen ciclos continuos. Control individual de movimiento
en el encabezado, elección recordada en este navegador y prioridad del movimiento
reducido del sistema. No se amplían permisos ni se implementa Studio en este ajuste.

## Cómo probar

1. Abrir http://127.0.0.1:3000/administracion. Recorrer Cursos, Sedes y áreas y
   Apariencia: entradas breves y contenido utilizable desde el principio.
2. En escritorio, observar las hojas de Inicio y pasar sobre accesos/tarjetas.
   Con teclado, revisar foco visible. En Organización, Abrir y Añadir aquí;
   Escape cierra el diálogo y devuelve foco, sin guardar.
3. Pulsar Movimiento activo. Sin movimiento elimina animaciones y transiciones;
   recargar conserva la elección. Volver a activarlo. El tema institucional no cambia.
4. Escribir un borrador de curso sin guardarlo; alternar movimiento e idioma.
   Los campos se conservan. Revisar también una ventana de 320 px.
5. En un entorno de prueba con movimiento reducido del sistema, comprobar que
   prevalece: control deshabilitado y ninguna animación. Esa configuración del
   sistema no se cambió ni emuló durante esta revisión; queda pendiente ejecutarla.

Desde la raíz: pnpm.cmd --filter @auluniva/web typecheck y pnpm.cmd test:i18n.
Con desarrollo en marcha: pnpm.cmd test. Pasos completos en docs/testing.md.

## Comprobado

Tipos web y compilación de producción aprobados. Siete pruebas distintas aprobadas:
idiomas 4 y disponibilidad 3 con PostgreSQL exigido disponible. No se repiten las
pruebas del backend de organización: este cambio no modifica persistencia ni API.

Interfaz real sin guardados: Inicio, catálogo vacío, Organización, Apariencia,
control on/off, recarga manteniendo off, borrador conservado al cambiar control e
idioma, diálogo con foco en Nombre y retorno tras Escape. Lecturas del navegador
confirman keyframes de entrada, filas, muestra y diálogo; ilustración de Inicio
con ciclo de 10 s. Off produce animation-name none y transition-duration 0s.
Móvil 320 px sin desbordamiento observado (documento 305 px; control 162 px).

Base temporal separada: Acceso, crear curso, tarjeta, detalle y vista estudiante;
entradas y lectura conservadas. Base temporal eliminada normalmente y desarrollo
habitual restaurado. Consulta final: cero bases temporales, una parte, cero cursos,
apariencia verde #003d31/expressive/rounded versión 1 conservada. Vista previa normal
abierta en una pestaña nueva tras los reinicios. Sin paquetes ni migraciones nuevas.

No se ejecutaron cambio/emulación de movimiento reducido, almacenamiento bloqueado,
sincronización entre pestañas, pausa en segundo plano, teléfono físico, zoom 200 %,
otros navegadores ni auditoría completa de accesibilidad. Los mecanismos están
implementados; estos casos siguen pendientes de prueba. La captura estática no
representa por sí sola la animación. Resultados e incidencias en el diario.

Siguiente incremento funcional después de revisar: cuentas y responsabilidades
con acciones explícitas y alcance por sector, según docs/organization.md y ADR 0012.
Este ajuste de movimiento no da por completada la delegación.

## Archivos: función y tecnología

Quince archivos: tres nuevos y doce modificados.

| Archivo                                                                                                       | Función y tecnología                                                                                                          |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [workspace-motion.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/workspace-motion.tsx)           | Gestiona elección individual, sistema, visibilidad y control traducido — React, TypeScript, matchMedia y localStorage; nuevo. |
| [workspace-motion.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace-motion.css)               | Define entradas, respuestas y estados estáticos del LMS con variables — CSS y keyframes; nuevo.                               |
| [institutional-shell.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/institutional-shell.tsx)     | Integra el control y anima cada ruta conservando el marco — Next.js, React y TypeScript.                                      |
| [academic-organization.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/academic-organization.tsx) | Reinicia la entrada del panel al cambiar de sector — React y TypeScript.                                                      |
| [globals.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/app/globals.css)                                    | Carga la hoja de movimiento con alcance institucional — CSS.                                                                  |
| [es.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/es.ts)                                               | Añade estado, ayuda y nombre accesible del control en español — catálogo tipado TypeScript.                                   |
| [en.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/en.ts)                                               | Añade los mismos mensajes del control en inglés — catálogo tipado TypeScript.                                                 |
| [page.tsx de Privacidad](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/app/privacidad/page.tsx)                 | Describe la cookie de idioma y preferencia de movimiento sin datos de cuenta — Next.js, React y TypeScript.                   |
| [STYLE_NAME.md](C:/Users/Pc-s/Desktop/Auluniva/STYLE_NAME.md)                                                 | Registra Apertura viva 2.13, tiempos, límites y controles — Markdown.                                                         |
| [README.md](C:/Users/Pc-s/Desktop/Auluniva/README.md)                                                         | Describe el movimiento disponible y su control — Markdown.                                                                    |
| [architecture.md](C:/Users/Pc-s/Desktop/Auluniva/docs/architecture.md)                                        | Separa la preferencia individual del tema institucional y autorización — Markdown.                                            |
| [testing.md](C:/Users/Pc-s/Desktop/Auluniva/docs/testing.md)                                                  | Añade el recorrido de revisión y casos pendientes — Markdown.                                                                 |
| [development-journal.md](C:/Users/Pc-s/Desktop/Auluniva/docs/development-journal.md)                          | Registra resultados, limpieza y límites reales — Markdown.                                                                    |
| [files.md](C:/Users/Pc-s/Desktop/Auluniva/docs/files.md)                                                      | Incorpora componentes, hoja y entrega al inventario — Markdown.                                                               |
| [09-workspace-motion.md](C:/Users/Pc-s/Desktop/Auluniva/docs/deliveries/09-workspace-motion.md)               | Reúne instrucciones, comprobaciones y una línea por archivo — Markdown; nuevo.                                                |
