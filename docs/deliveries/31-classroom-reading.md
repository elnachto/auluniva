# Incremento31 · La clase en el aula real

19 de octubre de2026. Apertura viva2.45, dirección Apertura editorial.

## Qué cambia

La vista de lectura real comparte la dirección del mockup: título abierto,
presentación y unidades con color institucional, textos sin tarjetas individuales
y tareas en grafito. En escritorio, las secciones están a la derecha del contenido;
en móvil se sitúan encima. Misma experiencia en /aula/cursos/[id] y Ver como
estudiante de administración, con su aviso de vista previa conservado.

Explorar abre las unidades si están habilitadas, o la primera sección visible
distinta de presentación, y dirige el foco al panel. Con solo presentación, no
ofrece una acción sin destino. Nombres, orden, visibilidad y Lista/Tarjetas siguen
respondiendo a Personalizar aula. El texto de introducción de unidades se adapta
a la lectura; la gestión mantiene sus acciones y composición anteriores.

La integración usa componentes y tokens existentes. No es un nuevo tema Studio;
no cambia permisos, datos de tu institución o publicación. Las unidades continúan
siendo texto literal: imágenes editables, entregas y calificaciones siguen
pendientes. No se importaron fotografías, prácticas o contenidos del mockup al LMS.

## Cómo probar

1. Abre http://127.0.0.1:3000/administracion/cursos con tu cuenta habitual.
   Entra en un curso y pulsa Ver como estudiante. Si no tienes cursos, crea uno
   de prueba que quieras conservar y añade una unidad publicada y una tarea.
2. En Acerca del curso pulsa Explorar. Debe abrir una sección habilitada y llevar
   el foco al panel. Abre las tareas de una unidad y la lista general de Tareas.
3. Cambia de secciones con clic y teclado. En la columna lateral usa arriba/abajo;
   en disposición horizontal, izquierda/derecha. Inicio/Fin seleccionan extremos.
4. Desde Personalizar aula, cambia nombre/orden/visibilidad y Lista/Tarjetas.
   Guarda solo los cambios que quieras conservar. La vista estudiante debe
   respetarlos, sin mostrar secciones ocultas o inventar un destino de Explorar.
5. Si tienes una cuenta estudiante activada y matriculada, entra en /aula/cursos
   desde otra sesión. Debe tener el mismo diseño y solo contenido publicado,
   sin controles de edición. Una tarea en una unidad no publicada no debe aparecer.
6. Prueba English y móvil. Se traducen interfaz y fechas, pero los nombres y
   contenidos que hayas escrito deben permanecer literales. Desactiva movimiento
   en Preferencias para revisar la alternativa estática.

Servicios habituales3000/3001 y PostgreSQL disponibles al terminar. Si se cierran,
ejecuta `pnpm.cmd dev` desde C:\Users\Pc-s\Desktop\Auluniva con Docker disponible.
Las cuentas y cursos temporales usados en la captura no existen en tu instalación.

## Verificación ejecutada

- Quince pruebas aprobadas: i18n4, navegación de sesión5, fechas de tareas3 y
  disponibilidad3 con PostgreSQL available. Tipos globales y build web final correctos.
- Navegador con base aislada: estudiante matriculado consulta unidades/anuncios/
  tareas; borrador de unidad/tarea y tarea publicada en unidad privada ausentes
  de los recorridos revisados. No se modifica el backend o su política de permisos.
- Acceso Explorar abre el panel y le entrega foco; apertura/cierre de tareas de
  unidad. Pestañas verticales con abajo y horizontales con derecha/Inicio probadas;
  resto de navegación conserva la implementación compartida.
- Inglés conserva títulos y contenido literal; introducción traducida. Movimiento
  off produce animationName none. Vista administrativa rotulada, sin edición.
- Configuración guardada por UI: Ruta de aprendizaje, anuncios ocultos y Listas
  reflejados en la lectura. Solo presentación habilitada: un tab y ningún Explorar.
  El curso temporal se dejó con todas las secciones antes de capturarlo.
- Sin overflow horizontal a320/390/768/1024/1440 en inglés. Lectura en español a390
  inspeccionada con tarea abierta, rejilla móvil de navegación y IDs únicos. Se
  corrigió contraste de Volver a consultar en el bloque oscuro durante la revisión.
- Sin errores de consola observados. Avisos de desarrollo por Fast Refresh y
  loading/eager del logo preexistente, no resueltos dentro de este incremento.
- Sin teléfono físico, lector exhaustivo, zoom200%, nueva emulación reduced-motion,
  forced-colors, paginación extensa o cambio manual a todos los temas institucionales.
  No auditoría de seguridad completa ni nuevas suites API sin cambios de backend.

Captura guardada e inspeccionada:
C:/Users/Pc-s/.codex/outputs/auluniva/aula-real-31.jpg.
Fixture cerrada por su proceso, base temporal eliminada y consulta posterior0
bases temporales. Web21999 cerrada tras verificar su proceso/padre; viewport
restaurado y pestaña temporal cerrada. Web3000 restaurada; API3001 iniciada al no
estar escuchando al comienzo. Sin cambios .env, Docker, volúmenes o datos reales.

## Archivos creados o modificados

- `apps/web/src/components/course-detail.tsx` — React/TypeScript: cabecera de lectura sin icono decorativo.
- `apps/web/src/components/course-workspace.tsx` — React/TypeScript: distingue lectura real del lienzo de composición.
- `apps/web/src/components/course-content.tsx` — React/TypeScript: navegación adaptable y acceso directo con foco al panel.
- `apps/web/src/components/course-units.tsx` — React/TypeScript: introducción adecuada para estudiantes, conservando operaciones.
- `apps/web/src/components/ui/workspace-tabs.tsx` — React/TypeScript: orientación opcional y flechas acordes, horizontal por defecto.
- `apps/web/src/styles/classroom-reading.css` — CSS: composición de lectura centralizada que consume tokens institucionales.
- `apps/web/src/app/globals.css` — CSS: carga la hoja compartida de lectura del aula.
- `apps/web/src/i18n/es.ts` — TypeScript: acción e introducción de lectura en español.
- `apps/web/src/i18n/en.ts` — TypeScript: equivalentes ingleses con el mismo contrato.
- `STYLE_NAME.md` — Markdown: criterios de integración de Apertura viva2.45.
- `README.md` — Markdown: estado del aula integrada y guía de revisión.
- `docs/architecture.md` — Markdown: composición de lectura sin nueva API o esquema.
- `docs/roadmap.md` — Markdown: estado vigente y validación futura del semestre UCB.
- `docs/decisions/0034-classroom-reading-integration.md` — Markdown: alcance, navegación, personalización y límites.
- `docs/development-journal.md` — Markdown: comprobaciones y limpieza de los recursos temporales.
- `docs/deliveries/31-classroom-reading.md` — Markdown: esta guía e inventario por archivo.
- `C:/Users/Pc-s/.codex/outputs/auluniva/aula-real-31.jpg` — JPEG: evidencia de la lectura integrada con datos aislados.

Revisar este incremento antes de comenzar entregas u otro módulo.
