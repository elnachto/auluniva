# Revisión30d · Asignaturas

19 de octubre de2026. Apertura viva2.42: catálogo con la base editorial existente.

## Qué cambia

Nombre/código/descripción separados de estado y última actualización. Filas sin
tarjetas individuales, acciones y cabecera coherentes con Planificación. Descripción
corta visible; extensa mediante details nativo con texto completo y teclado. No
se recorta contenido almacenado ni se traduce información escrita por instituciones.

Las clases de nombre, metadatos y pie son compartidas con Periodos y grupos; no
otra paleta, dependencia, permiso, ruta, esquema o contrato de tema/Studio. Mismos
formularios, restricciones y versiones de escritura. La apertura de la descripción
es temporal y puede reiniciarse al consultar o navegar; no es una preferencia guardada.

## Cómo probar

1. Abrir http://127.0.0.1:3000/administracion/asignaturas y recargar. Si corresponde,
   iniciar sesión con tu cuenta habitual. Revisar nombre/código, estado y actualización.
2. Con datos de prueba propios, crear una asignatura con descripción breve y otra
   extensa. La primera se lee directamente; la segunda ofrece Leer descripción completa.
3. Abrir y cerrar la descripción con clic o Enter. Todo el texto debe conservarse.
4. Abrir Editar, modificar un campo y cancelar con Escape: no debe guardarse y el
   foco vuelve a Editar. Guardar solo cuando quieras cambiar realmente el registro.
5. Revisar móvil y English desde Preferencias. Se traducen interfaz y fecha; nombres
   y descripciones escritos por la institución permanecen intactos.
6. Revisar Periodos y grupos para comprobar continuidad de las columnas compartidas.

Web/API habituales3000/3001 funcionando. Si se cierran, `pnpm.cmd dev` desde la raíz
con PostgreSQL disponible. No se agregaron datos ficticios a la instalación habitual.

## Verificación ejecutada

- Doce pruebas aprobadas: i18n4, navegación5 y disponibilidad3; typecheck global y
  build web correctos. No se repitió compilación/suites de dominio de la API sin cambios.
- Navegador con institución temporal vacía: estado sin asignaturas; creación con
  descripción corta, extensa de590 unidades de texto, y sin descripción con nombre
  largo que incluye chino. Texto completo comprobado al desplegar con Enter.
- Edición cancelada sin guardar con foco en su botón; cambio a Inactiva guardado
  y leído. es/en, fechas e información institucional literal revisados; movimiento
  off con animation none y es/on restaurados al terminar.
- Descripción abierta y filas medidas a320/390/768/1024/1440 sin desbordamiento;
  nombre largo vuelto a medir a320. Móvil390 inspeccionado visualmente con texto abierto.
- Periodo temporal creado sin fechas a320 tras generalizar las clases: nombre,
  metadatos y ausencia de overflow comprobados; sin cambios en su operación.
- Sin teléfono físico, lector de pantalla, zoom200%, rol de solo lectura, paginación,
  tema alternativo manual o emulación nueva de movimiento reducido. No certificación.

Captura inspeccionada: C:/Users/Pc-s/.codex/outputs/auluniva/asignaturas-editorial-30d.jpg.
Fixture con TTY cerrada y base eliminada por su proceso; temporales restantes0.
Web21999 detenida verificando su proceso/padre, viewport restaurado y pestaña cerrada.
Web habitual3000 restaurada, API3001 conservada; readiness3 correctas. Sin cambios
en Docker, datos habituales o configuración global. Se entrega enlace HTTP manual
sin volver a intentar leer la pestaña interna bloqueada en la revisión anterior.

## Archivos creados o modificados

- `apps/web/src/components/subject-catalog.tsx` — React/TypeScript: lista editorial, metadatos y descripción extensa nativa.
- `apps/web/src/components/academic-planner.tsx` — React/TypeScript: adopta nombres comunes de clases sin cambiar sus operaciones.
- `apps/web/src/styles/workspace-records.css` — CSS: base compartida generalizada y columnas adaptables de Asignaturas.
- `apps/web/src/i18n/es.ts` — TypeScript: etiquetas de estado, actualización y descripción en español.
- `apps/web/src/i18n/en.ts` — TypeScript: equivalentes ingleses con el mismo contrato de claves.
- `STYLE_NAME.md` — Markdown: Apertura viva2.42 y criterios de lectura del catálogo.
- `README.md` — Markdown: estado y guía de la revisión.
- `docs/decisions/0033-visual-baseline-and-design-exploration.md` — Markdown: continuidad de estilos y lectura extensa sin otro motor.
- `docs/development-journal.md` — Markdown: resultados y límites de las comprobaciones.
- `docs/deliveries/30d-editorial-subjects.md` — Markdown: esta guía, verificación e inventario.

Revisar esta entrega antes de extenderla a otra sección.
