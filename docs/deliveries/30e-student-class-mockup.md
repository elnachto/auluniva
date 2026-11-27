# Propuesta 30e · Una clase como estudiante

19 de octubre de 2026. Apertura viva 2.43, dirección Apertura editorial.

## Qué puedes revisar

Clase ficticia de Comunicación visual, unidad Aprender a mirar. Lectura con dos
fotografías históricas, ampliación de imágenes, preguntas de comparación, práctica
con retroalimentación y formulario para preparar una respuesta. Índice a la
izquierda y docente, recorrido y tarea a la derecha en escritorio; lectura en una
columna en móvil. Preferencias reúne idioma y animaciones; no hay movimiento
automático continuo. Todo el contenido didáctico de la muestra es original salvo
las fotografías, cuyos créditos y fuentes están en docs/mockups/assets/CREDITS.md.

Open Campus y Marina Vale son datos ficticios. Las dos versiones del ejemplo
fueron escritas para la maqueta: no se traduce contenido real de docentes.
No es una nueva pantalla funcional del LMS ni un tema publicable de Studio.
La institución, sus sesiones y su base de datos no se modifican.

## Cómo abrir y probar

La vista previa queda sirviéndose en:
http://127.0.0.1:4180/clase-estudiante.html

Si cierras el proceso, abre PowerShell en C:\Users\Pc-s\Desktop\Auluniva y ejecuta:

```powershell
node tools/preview-members.mjs
```

Mantén esa consola abierta y abre el enlace en Chrome. Requiere las dependencias
ya instaladas del proyecto para las fuentes locales; no requiere PostgreSQL.
El archivo HTML es una plantilla: abrirlo directamente desde el explorador no
sustituye el servidor. El servidor solo escucha en tu equipo y no publica en Internet.

1. Recorre Contenido, Actividades y Materiales. Pulsa cada fotografía: debe abrirse
   completa. Prueba Cerrar y Escape; el foco debe volver al control que la abrió.
2. Marca He revisado esta lectura. En la práctica, prueba comprobar sin elegir,
   una respuesta incorrecta y la primera respuesta; después Volver a intentar.
   Revisa las indicaciones del panel Tu recorrido en esta muestra.
3. En la tarea, pulsa Preparar respuesta, escribe algo ficticio y prepara el
   borrador. Debe indicar que no se envió ni guardó. Recarga: lectura, práctica,
   respuesta y preferencias vuelven a su estado inicial.
4. En Preferencias elige English y comprueba textos, fecha y guía descargable;
   también puedes abrir /clase-estudiante.html?lang=en. El campo de respuesta
   conserva literalmente lo que escribas mientras no recargues.
5. Desactiva Animaciones de la interfaz. Con movimiento reducido del sistema,
   no deben ejecutarse las entradas y la opción no permite activarlas.
6. Reduce la ventana a móvil y revisa navegación, lectura, preguntas, tarea y
   diálogos sin desplazamiento horizontal; prueba Tab y el enlace Ir a la clase.

Todo estado interactivo reside en memoria de la página. No hay entrega real,
notas, archivos subidos, comunicaciones, almacenamiento local o persistencia.
La fecha de entrega es explícitamente un ejemplo. La guía TXT sí se descarga
como archivo local, con las dos fuentes de las fotografías.

## Verificación ejecutada y límites

- Cuatro pruebas i18n aprobadas y typecheck global correcto.
- Sintaxis JavaScript de la maqueta y del servidor correcta.
- HTML es/en servido sin marcadores de plantilla pendientes; IDs únicos,
  referencias de anclas/etiquetas/diálogos existentes, un h1 e imágenes con alt.
- HTML, CSS, JavaScript, ambas fotos, marca y fuentes locales responden 200.
  Guía TXT es/en con encabezado de descarga. Integrantes anterior sigue disponible;
  ruta desconocida 404, POST 405 y HEAD 200. Solo claves de su maqueta en cada HTML.
- Se inspeccionaron las dos fotografías descargadas y sus fuentes originales.
  El primer servidor seguía ejecutando la versión anterior: se comprobó su comando
  y se reinició únicamente el proceso tools/preview-members.mjs de 4180.
- La apertura del mockup en el navegador integrado devolvió ERR_BLOCKED_BY_CLIENT.
  No se eludió el bloqueo mediante otro navegador o una dirección alternativa.
  No hay captura de la interfaz ni pruebas ejecutadas de clics, foco, diálogos,
  móvil, contraste renderizado, lector de pantalla o movimiento reducido.
  Las instrucciones anteriores son la revisión pendiente, no resultados afirmados.

No se repiten pruebas API/DB o compilación de producción por una maqueta estática.
La integración institucional queda pendiente de esta revisión.

## Archivos creados o modificados

- `docs/mockups/clase-estudiante.html` — HTML: estructura de la clase y diálogos accesibles de muestra.
- `docs/mockups/clase-estudiante.css` — CSS: composición adaptable, fuentes locales, foco y movimiento opcional.
- `docs/mockups/clase-estudiante.mjs` — JavaScript: idioma, lectura, práctica y borrador temporal, sin servidor de datos.
- `docs/mockups/assets/earthrise.jpg` — JPEG/NASA: fotografía de la lectura, con fuente y crédito conservados.
- `docs/mockups/assets/blue-marble.jpg` — JPEG/NASA: segunda fotografía para comparar encuadres.
- `docs/mockups/assets/CREDITS.md` — Markdown: autoría, procedencia y condiciones de uso de las fotografías.
- `tools/preview-members.mjs` — Node.js HTTP: sirve ambas maquetas, imágenes y guía bilingüe en loopback.
- `apps/web/src/i18n/es.ts` — TypeScript: interfaz y contenido ficticio de esta muestra en español.
- `apps/web/src/i18n/en.ts` — TypeScript: versión inglesa con el mismo contrato de claves.
- `STYLE_NAME.md` — Markdown: criterios visuales de la propuesta 2.43 y revisión pendiente.
- `README.md` — Markdown: estado y acceso a la propuesta independiente.
- `docs/decisions/0033-visual-baseline-and-design-exploration.md` — Markdown: alcance de la maqueta y límites de integración.
- `docs/development-journal.md` — Markdown: resultados de comprobación y bloqueo del navegador.
- `docs/deliveries/30e-student-class-mockup.md` — Markdown: esta guía de prueba e inventario por archivo.

Revisar esta propuesta antes de incorporarla al aula real o ampliar otra sección.
