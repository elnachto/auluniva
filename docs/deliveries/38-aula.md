# Ronda 1: aula del docente

27 de noviembre de 2026. Rama ronda1/aula. Base integrada: b753c88.
Estado: primer bloque implementado; la ronda completa continúa. Sin commit nuevo
del bloque desde el entorno del asistente. No merge a main ni push.

## Bloque 1: responder y corregir entregas

Se reemplazó AssignmentResponses, de más de 600 líneas tras el formato, por una
envoltura de diálogo y componentes separados para escritura, recibo, tabla,
corrección y confirmaciones. Todos los componentes y hooks creados o modificados
de este bloque tienen menos de 250 líneas. No se añadieron declaraciones
múltiples de useState en una línea. Se usan PillButton y tokens de Apertura 3.0
sin modificar components/apertura, docs/design o institutional-shell.

### Estudiante

- Autoguardado después de un segundo sin escribir, usando las versiones vigentes
  de respuesta y tarea en la API existente. Cambios durante una petición conservan
  el texto local y se guardan con la versión confirmada, sin escrituras simultáneas.
- Un conflicto, permiso revocado o resultado incierto detiene los reintentos
  automáticos. Revisar versión guardada conserva el texto local y ofrece elegir
  entre ambas versiones. No se sobrescribe una respuesta incierta a ciegas.
- Una edición de instrucciones exige revisarlas antes de renovar su snapshot y
  seguir guardando. El cierre de recepción pausa el autoguardado y conserva texto.
- Enviar guarda primero lo pendiente y abre una confirmación nativa independiente.
  Cancelar devuelve la edición; confirmar envía solo la versión aceptada. La API
  mantiene su control de permisos, plazos y envío idempotente. El vencimiento
  retira la confirmación abierta. Cerrar con texto pendiente exige descartar.
- El recibo ya no muestra UUID. Las respuestas usan fuente monoespaciada y texto
  literal escapado por React. Fechas del recibo y tabla sin segundos ni sufijo GMT.
  Esto no sustituye el editor enriquecido y su sanitización, aún pendientes.

### Docente

- Tabla por tarea con Entregada, Atrasada, Sin entregar y Calificada. Búsqueda por
  nombre y filtros en servidor; 50 estudiantes por página, suficiente para que
  un paralelo de 40 no requiera otra página. No se ha medido aún el tiempo real
  de corregir 40 entregas en el navegador.
- La tabla no consulta cuerpos ni IDs de borradores. Incluye matrículas activas
  y conserva los envíos finales históricos aunque se retire la matrícula.
- Panel separado para una entrega final, nota vigente y devolución. Siguiente y
  anterior recorren entregas enviadas. J/K navegan; N abre la nota. Los atajos
  ignoran campos de escritura, contenido editable y modificadores de teclado.
- Cambiar de entrega, buscar o cerrar con una corrección pendiente exige
  confirmar descarte. Durante publicación se bloquea navegación. Se conserva
  la corrección versionada y el motivo obligatorio del modelo existente.

### Accesibilidad y herramientas

ChoiceField conserva sus radios nativos y ahora publica aria-label explícito
con el nombre traducido, utilizado por tareas y unidades. Una prueba renderiza
el componente real en es/en. La revisión completa B2 de checkboxes sigue pendiente.

@typescript-eslint/parser queda en 8.74.0, instalado por Nachus con lockfile
actualizado. pnpm normalizó además una clave devDependencies duplicada que había
quedado en el merge. La prueba de movimiento de Apertura aceptaba únicamente
comillas dobles en CSS; se ajustó para aceptar también las simples aplicadas por
Prettier, sin cambiar ni debilitar las reglas de movimiento del sistema visual.

## API añadida

Base: /api/v1/courses/:courseId/assignments/:id.

| Ruta GET                          | Consulta                   | Implementación                                                 |
| --------------------------------- | -------------------------- | -------------------------------------------------------------- |
| /review-roster                    | q, state, after opcionales | Sesión viva y submission:review por curso; metadatos paginados |
| /received-responses/:submissionId | Ninguna                    | Mismo permiso; solo una entrega final del contexto autorizado  |

state admite submitted, late, missing y graded; ausente o vacío no filtra. q
admite hasta 100 caracteres, sin controles. Se rechazan campos de identidad o
contexto añadidos a la query. Las comprobaciones se ejecutan en la transacción de
CoursesService con su bloqueo institucional compartido y revalidación de sesión.
No se añadieron migraciones, permisos nuevos o concesiones automáticas.

La lista proyecta nombre, cuenta, estado, fecha, ID final opcional y nota vigente;
no correo ni cuerpo. Solo el endpoint de detalle autorizado devuelve respuesta
final e instrucciones aceptadas. La revisión no habilita calificar o publicar
devoluciones: cada mutación conserva su permiso independiente en servidor.

## Pruebas y límites reales

- pnpm lint: correcto, sin advertencia de versión TypeScript con parser 8.74.0.
- pnpm typecheck: correcto para API y web.
- Compilación TypeScript de API: correcta.
- node --test test/\*.test.mjs desde apps/web: 46 pruebas aprobadas.
- node --test test/submission-roster-input.test.mjs desde apps/api: 2 aprobadas.
- Se añadieron tres pruebas de integración dentro de submissions.test.mjs: permisos
  por curso y privacidad del borrador, estados/nota cero/historial sin matrícula y
  búsqueda/paginación con 52 cuentas ficticias en su base temporal. No ejecutadas
  por el asistente porque no dispone de PostgreSQL desde su entorno.
- La primera ejecución de la prueba de radios dependía del orden de atributos
  HTML; se corrigió para comprobar atributos por radio, sin asumir ese orden.
- La primera suite completa detectó la aserción de comillas del CSS de Apertura;
  después de ajustarla se repitieron las 46 y pasaron.
- El primer intento estándar de pnpm quiso descargar Node por el directorio de
  caché aislado. Se usó el PNPM_HOME existente solo en el proceso de comprobación,
  sin cambiar configuración global; lint y typecheck pasaron con el Node instalado.
- Revisión visual a 375 px/escritorio pendiente: Chrome respondió inicialmente
  ERR_CONNECTION_REFUSED en 3100. Después de iniciar Next dentro del sandbox
  (Ready correcto), recargar desde Chrome devolvió ERR_CONNECTION_TIMED_OUT.
  Se necesita iniciar el servidor desde la terminal de Nachus; no se presenta
  la revisión como validada.

## Cómo probar este bloque

1. Preparar la base aislada si falta y ejecutar las pruebas de integración con los
   comandos indicados abajo. No usar la base auluniva para fixtures.
2. Iniciar API 3101 y web 3100, sin detener los servicios originales 3000/3001.
3. En una cuenta estudiantil de la base aislada, abrir una tarea publicada en una
   unidad publicada. Escribir, dejar pasar un segundo y observar Borrador guardado.
   Cerrar/reabrir confirma persistencia. Usar throttling para escribir durante un
   guardado; el texto nuevo debe conservarse y guardarse después.
4. Provocar conflicto desde otra pestaña. La primera conserva el texto, detiene
   autosave y ofrece Revisar versión guardada. Comparar ambos borradores y probar
   cada opción. Un resultado incierto no debe provocar reenvíos automáticos.
5. Elegir Enviar: debe guardar antes y pedir confirmación. Escape/Cancelar vuelve
   al texto; confirmar crea el recibo y retira controles de edición. Sin UUID.
   Repetir con plazo vencido y con matrícula revocada: la API debe rechazar.
6. Como docente con solo lectura del curso, los dos endpoints de revisión deben
   denegar. Con revisión, consultar tabla y detalle. Sin permiso de calificación,
   publicar una nota debe seguir denegado. El estudiante no ve esos endpoints.
7. Probar búsquedas, los cuatro estados, nota cero y más de 50 filas. Un borrador
   debe aparecer Sin entregar y no revelar cuerpo ni ID de borrador al docente.
8. Seleccionar una entrega; N enfoca nota, Enter guarda, J avanza y K regresa.
   Escribir J/K/N en nota/devolución no debe navegar. Intentar cambiar/cerrar con
   editor abierto: comprobar confirmación y foco. Corregir notas conserva motivo.
9. Repetir en es/en, teclado, movimiento reducido, 375 px y escritorio. Revisar
   wrapping de tabla/código y nombres accesibles. Estas pruebas manuales están
   pendientes, no sustituidas por tests de funciones puras.

## Comandos para Nachus

Desde C:\Users\Pc-s\Desktop\Auluniva-gpt, en CMD o PowerShell:

```text
pnpm db:prepare:gpt
pnpm lint
pnpm typecheck
pnpm test:aula
pnpm test:submission-roster
pnpm test:submissions
```

No hay migración nueva en este bloque. El primer comando solo prepara la base
auluniva_gpt y aplica las migraciones existentes si faltaban.

Para la revisión visual, en dos terminales con esta misma carpeta:

```text
pnpm --filter @auluniva/api dev
```

```text
pnpm --filter @auluniva/web exec next dev --hostname 127.0.0.1 --port 3100
```

Después de que integración y revisión visual pasen, crear el commit del bloque:

```text
git add .
git commit -m "feat: autoguardado y revisión de entregas"
git log -1 --oneline
```

## Resto de ronda 1, actualizado por Claude

- Unificar la fecha en el formulario y completar el rediseño de tarea con 3.0.
- Editor enriquecido en unidades/tareas/anuncios, imágenes y sanitización en
  servidor con pruebas XSS.
- Archivos y materiales: transferidos a Gemini; no se implementan en esta rama.
- Libro de calificaciones y Mis notas: transferidos a Gemini; se preparará solo su enlace.
- Pestañas Contenido/Personas/Calificaciones/Ajustes sin barra horizontal.
- Completar B2, ayuda de unidad que cambia con selección y fechas de horario sin
  segundos/GMT. Dividir otros componentes propios al modificarlos.

## Inventario de archivos de este bloque

- apps/api/src/modules/assignments/assignments.module.ts: NestJS: registro del servicio de tabla de revisión.
- apps/api/src/modules/assignments/submission-roster.input.ts: TypeScript/NestJS: validación estricta de búsqueda, estado y cursor.
- apps/api/src/modules/assignments/submission-roster.service.ts: NestJS/PostgreSQL: tabla autorizada con estados y paginación sin borradores.
- apps/api/src/modules/assignments/submissions.controller.ts: NestJS: rutas de tabla y detalle final con permiso de revisión.
- apps/api/src/modules/assignments/submissions.service.ts: NestJS/PostgreSQL: lectura de una entrega final dentro del curso autorizado.
- apps/api/test/submission-roster-input.test.mjs: node:test: consultas válidas y rechazo de campos de autoridad.
- apps/api/test/submissions.test.mjs: node:test/PostgreSQL: tres casos nuevos de permisos, privacidad, estados y paginación.
- apps/web/src/components/assignment-responses.tsx: React: envoltura de diálogo y separación entre estudiante y revisión docente.
- apps/web/src/components/my-assignment-response.tsx: React: flujo propio, foco, recibo y confirmaciones de envío/cierre.
- apps/web/src/components/response-confirm-dialog.tsx: React/HTML: confirmación modal nativa con Cancelar enfocado y Escape.
- apps/web/src/components/submission-correction-panel.tsx: React: respuesta final, edición de nota y devolución con permisos separados.
- apps/web/src/components/submission-draft-editor.tsx: React: escritura continua, estados de autosave y comparación de borradores.
- apps/web/src/components/submission-receipt.tsx: React: recibo sin UUID, con texto literal monoespaciado y fechas localizadas.
- apps/web/src/components/submission-review-table.tsx: React/HTML: búsqueda, filtros y tabla accesible de cuatro estados.
- apps/web/src/components/teacher-assignment-review.tsx: React: navegación J/K/N y confirmación al descartar correcciones.
- apps/web/src/components/ui/choice-field.tsx: React/ARIA: nombres explícitos traducidos para radios nativos.
- apps/web/src/components/use-my-submission.ts: React/TypeScript: acciones de guardado, preparación y envío definitivo.
- apps/web/src/components/use-review-roster.ts: React/TypeScript: carga paginada, búsqueda y actualización de notas en tabla.
- apps/web/src/components/use-submission-correction.ts: React/TypeScript: lectura y publicaciones versionadas de corrección.
- apps/web/src/components/use-submission-draft-source.ts: React/TypeScript: carga del borrador y ciclo de vida del autoguardado.
- apps/web/src/i18n/features/aula.en.ts: TypeScript/i18n: mensajes equivalentes y tipados en inglés.
- apps/web/src/i18n/features/aula.es.ts: TypeScript/i18n: mensajes de autoguardado y revisión en español.
- apps/web/src/lib/course-timestamp.ts: TypeScript/Intl: fechas localizadas sin segundos ni sufijo de zona.
- apps/web/src/lib/draft-autosave.ts: TypeScript: cola de guardado, debounce, versiones y bloqueo ante errores.
- apps/web/src/lib/review-shortcuts.ts: TypeScript: selección de atajos que respeta edición y modificadores.
- apps/web/src/lib/submission-client.ts: TypeScript/fetch: lectura validada de una entrega final por ID.
- apps/web/src/lib/submission-decision.ts: TypeScript: preparación inmutable de la versión que puede confirmarse.
- apps/web/src/lib/submission-roster-client.ts: TypeScript/fetch: contrato y validación de tabla docente.
- apps/web/src/styles/submissions.css: CSS: composición responsive de tabla/corrección con tokens 3.0 y código monoespaciado.
- apps/web/test/apertura-components.test.mjs: node:test: aserción de CSS compatible con ambas comillas de Prettier.
- apps/web/test/choice-field-accessibility.test.mjs: node:test/React SSR: nombres de radios traducidos en el componente real.
- apps/web/test/draft-autosave.test.mjs: node:test: debounce, concurrencia, errores, pausa y renovación de instrucciones.
- apps/web/test/submission-decision.test.mjs: node:test: confirmación, protección de atajos y formato de fechas.
- docs/deliveries/38-aula.md: Markdown: alcance del bloque, guía, comandos e inventario de ronda 1.
- docs/development-journal.md: Markdown: continuidad, conflictos resueltos y verificaciones reales.
- package.json: JSON/pnpm: parser 8.74.0, scripts del aula y normalización de devDependencies duplicadas.
- pnpm-lock.yaml: YAML/pnpm: resolución del parser y dependencias actualizada por Nachus.

## Punto 1: B2, checkboxes del aula

15 checkboxes usan WorkspaceCheckbox con label obligatorio traducido: plazos,
recepción, anuncios, matrícula, nueve permisos/estados docentes y secciones del
curso. Se conservan input nativo, checked, disabled, valor, handler y estructura
visual. Los campos deshabilitados de lectura siguen deshabilitados; no se alteran
permisos de API. No hay textos nuevos fuera de los catálogos.

Se separaron controladores, diálogos y selector docente de los componentes
grandes. Los componentes y hooks modificados quedan por debajo de 250 líneas.
El horario separa además sus funciones puras de validación en un módulo de lib.

pnpm lint y pnpm typecheck aprobados. Siete pruebas es/en de controles e i18n
aprobadas, incluidas dos nuevas de checkboxes renderizados con React SSR. La
comprobación en navegador sigue pendiente de servidor y datos demo.

Comando de commit del punto, tras revisar el diff:

```text
git add apps/web/src/components apps/web/src/lib/assignment-schedule-draft.ts apps/web/test/workspace-checkbox.test.mjs docs/deliveries/38-aula.md
git commit -m "fix(aula): nombres accesibles en checkboxes y formularios divididos"
```

Archivos añadidos por este punto:

- apps/web/src/components/assignment-schedule-fields.tsx: React/TypeScript, campos de horario con nombres accesibles.
- apps/web/src/components/course-announcements-dialog.tsx: React/TypeScript, formulario de anuncios separado.
- apps/web/src/components/course-assignments-dialog.tsx: React/TypeScript, formulario de tareas separado.
- apps/web/src/components/course-enrollments-dialog.tsx: React/TypeScript, formulario de matrícula separado.
- apps/web/src/components/course-teaching-access-dialog.tsx: React/TypeScript, permisos docentes con nombres explícitos.
- apps/web/src/components/course-layout-editor.tsx: React/TypeScript, editor de secciones del curso separado.
- apps/web/src/components/teaching-account-picker.tsx: React/TypeScript, selector docente paginado separado.
- apps/web/src/components/use-course-announcements.ts: React/TypeScript, estado y acciones de anuncios.
- apps/web/src/components/use-course-assignments.ts: React/TypeScript, estado y acciones de tareas.
- apps/web/src/components/use-course-enrollments.ts: React/TypeScript, estado y acciones de matrícula.
- apps/web/src/components/use-course-teaching-access.ts: React/TypeScript, estado y acciones de permisos docentes.
- apps/web/src/components/ui/workspace-checkbox.tsx: React/TypeScript, input checkbox nativo con etiqueta accesible obligatoria.
- apps/web/src/lib/assignment-schedule-draft.ts: TypeScript, creación y validación pura del horario.
- apps/web/test/workspace-checkbox.test.mjs: node:test/React SSR, nombres, traducciones y estados nativos.
- apps/web/src/components/assignment-schedule.tsx: React/TypeScript, resumen/recepción y reexportación compatible de campos.
- apps/web/src/components/course-workspace.tsx: React/TypeScript, delega el editor conservando acciones y foco.
- docs/deliveries/38-aula.md: Markdown, resultado, alcance revisado y comandos por punto.
