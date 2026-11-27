# Refinamiento 30f · Una clase con personalidad de Auluniva

19 de octubre de 2026. Apertura viva 2.44.

## Qué cambia

La propuesta 30e resultaba austera. Esta revisión une introducción cinabrio y
fotografía en una apertura expresiva, refuerza títulos y acciones, y da mejor
jerarquía a práctica y tarea. Se conservan blanco, grafito, las fuentes de Auluniva
y el contenido. Sin iniciales decorativas, baldosas de iconos, pasteles de relleno,
bucles de movimiento o métricas ficticias. Los bordes de las opciones delimitan
controles seleccionables; no convierten los párrafos en tarjetas.

Comenzar la lectura lleva al texto. La navegación y el índice señalan ubicación
con aria-current al desplazarse; esto no marca actividades completadas. El
recorrido de muestra se modifica solo al revisar la lectura o responder la práctica.
Imágenes con respuesta breve al uso, entradas y diálogo bajo Preferencias y
movimiento reducido. El borrador y las demás interacciones siguen solo en memoria.

Es un refinamiento de la maqueta independiente: no publica un tema Studio ni
cambia la clase real, datos, permisos, sesiones o base de datos del LMS.

## Cómo probar

1. Recarga http://127.0.0.1:4180/clase-estudiante.html y vuelve arriba. Revisa la
   apertura, pulsa Comenzar la lectura y amplía la fotografía; Escape debe cerrar
   el diálogo y devolver el foco a su botón.
2. Marca la lectura, abre Actividades y prueba respuestas, reinicio y borrador.
   La selección debe resultar clara y el borrador indicar que no se envió.
3. Desplázate entre contenido, actividades y materiales: la navegación debe
   indicar tu ubicación, sin confundirla con completar la unidad.
4. Prueba English desde Preferencias y una ventana móvil. El título no debería
   cortar palabras normales a320px. Revisa las opciones y el formulario de tarea.
5. Desactiva animaciones en Preferencias. Recarga al terminar: la muestra vuelve
   a su estado inicial, sin conservar lo escrito o marcado.

El servidor queda activo. Si se cierra, ejecuta `node tools/preview-members.mjs`
desde C:\Users\Pc-s\Desktop\Auluniva y mantén esa consola abierta. Misma dependencia
de las fuentes locales ya instaladas, sin requerir PostgreSQL.

## Verificado

- Cuatro pruebas i18n aprobadas, typecheck global y sintaxis del JavaScript correctos.
- HTML es/en sin marcadores pendientes, IDs únicos y referencias existentes.
- Navegador: lectura, práctica sin opción/incorrecta/correcta, reinicio y borrador;
  foco de regreso al cerrar imagen con Escape y preparar/cerrar respuesta.
- Inglés conserva literalmente el borrador escrito, traduce fecha y guía; movimiento
  off sin animación de entrada. Recarga limpia lectura, respuestas y confirmaciones.
- Sin desbordamiento horizontal a320/390/768/1024/1440 en inglés; actividades móviles
  en español inspeccionadas a390. Título inglés corregido tras detectar un corte
  de palabra a320; diálogo de respuesta inglés a320 sin overflow y Escape correcto.
- Navegación activa según ubicación y sin errores/warnings de consola.
- Contrastes de colores base calculados: blanco/cinabrio5.11:1, grafito/blanco15.33:1,
  secundario/blanco6.27:1. No equivalen a una auditoría integral de accesibilidad.
- Capturas guardadas e inspeccionadas; viewport normal restaurado, es/on y diálogos
  cerrados. Sin teléfono físico, lector, zoom200%, forced-colors o nueva emulación
  de reduced-motion. No pruebas de backend o integración con Studio en esta maqueta.

La limitación de apertura anotada en30e es histórica. En esta revisión se pudo
usar la pestaña que abrió el responsable, sin eludir el bloqueo anterior.

## Archivos creados o modificados

- `docs/mockups/clase-estudiante.html` — HTML: apertura de lectura con fotografía y enlace al contenido.
- `docs/mockups/clase-estudiante.css` — CSS: composición, jerarquía, controles, adaptación móvil y movimiento opcional.
- `docs/mockups/clase-estudiante.mjs` — JavaScript: ubicación activa y énfasis del recorrido temporal.
- `apps/web/src/i18n/es.ts` — TypeScript: acción Comenzar la lectura en español.
- `apps/web/src/i18n/en.ts` — TypeScript: acción equivalente en inglés.
- `STYLE_NAME.md` — Markdown: criterios de la revisión2.44, conservando prohibiciones de diseño base.
- `README.md` — Markdown: estado y guía del refinamiento de la maqueta.
- `docs/decisions/0033-visual-baseline-and-design-exploration.md` — Markdown: alcance de composición y navegación sin nueva persistencia.
- `docs/development-journal.md` — Markdown: comprobaciones, correcciones y límites reales.
- `docs/deliveries/30f-student-class-refinement.md` — Markdown: esta guía de prueba e inventario.
- `C:/Users/Pc-s/.codex/outputs/auluniva/clase-estudiante-30f.jpg` — JPEG: captura de apertura de la maqueta revisada.
- `C:/Users/Pc-s/.codex/outputs/auluniva/clase-actividades-30f.jpg` — JPEG: captura de práctica y tarea revisadas.

Revisar esta propuesta antes de integrarla en el aula real.
