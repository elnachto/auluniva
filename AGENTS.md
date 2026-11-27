# Trabajo en Auluniva

- Conversar en español. El responsable autoriza que el asistente cree los archivos.
- Trabajar por incrementos pequeños y reales; no avanzar al siguiente después de entregar uno sin revisar las pruebas con el responsable.
- Cada entrega debe incluir instrucciones para probarla y una línea por archivo creado o modificado, con su función y tecnología.
- Leer README.md, docs/architecture.md, docs/decisions y docs/development-journal.md para continuar.
- Leer STYLE_NAME.md antes de modificar la interfaz: conservar y evolucionar el estilo «Apertura viva», incluidos sus controles de movimiento.
- El material original adopta GPL-3.0-or-later según docs/licensing.md y LICENSE. Conservar avisos de terceros; no inventar registros, responsables legales ni cumplimiento. Términos y privacidad requieren adaptar operador y despliegue antes de apertura pública.
- Mantener una institución por instalación; documentar la evolución a varias sin implementar multitenancy completo todavía.
- No imponer una jerarquía académica rígida. Preparar alcance institucional al introducir persistencia del dominio.
- Priorizar accesibilidad, diseño coherente y personalización mediante tokens.
- El LMS usa catálogos tipados de idiomas (es/en), según docs/i18n.md. Todo nuevo
  texto institucional debe añadirse a ambos catálogos, incluidos mensajes y nombres
  accesibles. No concatenar frases traducidas ni fijar el idioma de las fechas.
  No traducir automáticamente nombres o contenidos escritos por las instituciones.
- Usar la identidad «Apertura» aprobada, según docs/brand.md y los SVG de apps/web/public/marca. No usar monogramas ni logos provisionales. La marca del proyecto no sustituye la identidad futura de cada institución.
- No usar etiquetas pequeñas en mayúsculas encima de títulos (eyebrows), ni rayas decorativas al lado del texto o en los bordes de tarjetas. Preferir formas redondeadas y acogedoras. La personalización debe tener una presencia visual e interactiva clara.
- Para comunicar personalización en la portada, usar un acento de texto con formas y tipografías que se transforman fluidamente; no una maqueta de aula ni un selector de presets. Este elemento es decorativo, no un configurador institucional.
- Los elementos que cambian automáticamente deben permitir pausar y respetar movimiento reducido.
- No añadir puntitos decorativos fijos o parpadeantes en encabezados, ni la frase «Tu espacio académico». Esto no altera el punto que forma parte del SVG de marca aprobado.
- Registrar decisiones, resultados de pruebas y limitaciones reales. No dar por comprobado lo que no se ejecutó.
- No borrar volúmenes de PostgreSQL ni cambiar configuraciones globales para resolver problemas locales.
