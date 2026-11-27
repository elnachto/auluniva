# Entrega20: tareas dentro de unidades

2026-10-11. Implementada para revisión antes de continuar. Sin nuevas dependencias.

Una tarea puede estar sin unidad o vinculada a una del mismo curso. Ver tareas
abre el módulo dentro de la unidad, con creación allí y ubicación propuesta.
Editar permite trasladar o dejar Sin unidad, conservando registro/UUID/versión.
Cancelar no guarda selección. Tareas mantiene la lista general y muestra ubicación.
Lectura requiere tarea publicada y unidad publicada (o sin unidad), también en
lista general y preview. Gestores ven estados privados; no se amplían concesiones.

## Cómo probarlo

1. Abrir http://127.0.0.1:3000/administracion/cursos. Crear o abrir un curso de prueba.
2. Crear una unidad publicada y una en borrador. En la publicada, Ver tareas →
   Nueva tarea → escribir instrucciones → Publicada → Guardar y publicar.
3. Recargar y abrir la unidad: conserva la tarea. Editar → Elegir unidad → elegir
   borrador → guardar. Se traslada, sin copiar. Tareas indica ubicación privada.
4. Ver como estudiante: no aparece. Publicar la unidad y volver a consultar:
   aparece. Archivarla vuelve a ocultar las tareas vinculadas, sin borrarlas.
5. Editar tarea → Sin unidad → guardar: permanece en Tareas si está publicada.
   Probar Cancelar, es/en, móvil y Escape/retorno de foco. Mantener borradores privados.
6. Docente de prueba: gestionar tareas permite elegir ubicación, pero organizar
   unidades solo no. Dos pestañas editando una versión requieren reconsulta.

No añadimos ejemplos a la instalación habitual; el contenido creado manualmente
se conservará. Guía extensa en [assignment-units.md](../assignment-units.md).
Si se ejecuta en otra copia: detener desarrollo, pnpm.cmd db:migrate, pnpm.cmd dev.
La migración18 ya está aplicada en este equipo, con18 migraciones en total.

## Verificación ejecutada

84 pruebas distintas correctas en esta entrega:

- Tareas25:11 anteriores y14 nuevas de vínculos, estados combinados, metadatos,
  permisos, ámbito institucional/curso, cursor, paginación, versiones, rollback,
  revocación durante espera, servicio directo y persistencia.
- Estructura10, estudiantes12, acceso docente14.
- Contrato compartido8, i18n4, calendario de tareas3, navegación de sesión5,
  disponibilidad3 con PostgreSQL esperado available.
- pnpm.cmd typecheck pasó y compilación final completa API/Next producción pasó.
  La compilación final usa el destino habitual de API; no conserva proxy temporal.

Navegador con base ficticia aislada: trasladar tarea a otra unidad, retirada de
origen, creación desde unidad/publicación/reload, cancelar selección, lectura
estudiante sin borradores/unidad privada/gestión. Selector y modal a320px:
documento305px/modal304px, sin desbordamiento horizontal ni IDs duplicados.
Escape retorna a Editar tarea; aria-controls resuelve. English cambia interfaz y
fecha sin traducir contenido institucional; consola revisada sin errores/avisos.
Captura inspeccionada: unidades-y-tareas-2-24.jpg, datos ficticios, lectura estudiante.
El selector con más20 unidades se comprobó por API, no por navegador.

No se repitieron suites de institución, identidad, organización, tema API,
responsables, docentes/directorio, asignaturas, periodos, cursos o anuncios.
No auditoría externa, teléfono físico, lectores de pantalla exhaustivos ni todos
los navegadores. No afirmar ausencia absoluta de vulnerabilidades.

Fixture cerrada con terminar y base temporal eliminada; pestaña temporal cerrada,
viewport restaurado. Base habitual conserva0 cursos/0 tareas; bases temporales0.
Sin modificar .env, credenciales reales, volúmenes PostgreSQL o configuración
global de Docker. Desarrollo normal restaurado en3000/3001, API/base available.

## Decisiones y límites

assignment:manage permite elegir con ID/título/estado de unidades privadas del
curso, deliberadamente; no da su contenido privado ni edición. course:structure
por sí sola no gestiona tareas. Eventos incluyen IDs antes/después, sin títulos
o instrucciones. Null retira vínculo, PATCH omitido lo conserva; FK compuesta y
versiones impiden asociaciones ajenas o sobrescritura. Política de publicación
se aplica antes de página/cursor. Ocultar pestaña sigue siendo presentación.

Contenido común por curso, sin grupos privados. Sin entregas, calificaciones,
asistencia, adjuntos, orden manual de tareas, CSS o Studio completo. Pendientes y
síntesis de documentación oficial Moodle en [moodle-reference.md](../moodle-reference.md).
Revisar esta entrega antes de continuar con recepción de trabajos estudiantiles.

## Archivos creados o modificados

Una línea por archivo de esta entrega, con responsabilidad y tecnología:

| Archivo                                                            | Función y tecnología                                                                                                  |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| apps/api/migrations/1791784800000-assignments-in-learning-units.js | Añade vínculo nullable, FK e índice y privilegio limitado; JavaScript/PostgreSQL/node-pg-migrate.                     |
| apps/api/src/modules/assignments/assignment.input.ts               | Valida ubicación opcional y filtros/cursor estrictos; TypeScript/NestJS.                                              |
| apps/api/src/modules/assignments/assignments.controller.ts         | Expone filtro y selector de metadatos con política explícita; TypeScript/NestJS HTTP.                                 |
| apps/api/src/modules/assignments/assignments.service.ts            | Aplica visibilidad combinada, vínculo versionado/evento y autorización por curso; TypeScript/NestJS/PostgreSQL.       |
| apps/api/package.json                                              | Incluye pruebas nuevas en test:assignments; JSON/pnpm/Node.js.                                                        |
| apps/api/test/assignments.test.mjs                                 | Actualiza contrato esperado con unit nullable; JavaScript/Node.js test/PostgreSQL.                                    |
| apps/api/test/assignment-units.test.mjs                            | Verifica14 escenarios reales de vínculo/permisos/publicación/concurrencia; JavaScript/Node.js test/PostgreSQL/NestJS. |
| apps/api/test/identity-preview.mjs                                 | Prepara tareas vinculadas públicas/privadas en base ficticia de revisión; JavaScript/Node.js/NestJS/PostgreSQL.       |
| apps/web/src/lib/assignment-client.ts                              | Valida metadatos, envía vínculo y consulta tareas de una unidad; TypeScript/fetch.                                    |
| apps/web/src/components/assignment-unit-picker.tsx                 | Selección colapsable y paginada con radios compartidos; React/TypeScript.                                             |
| apps/web/src/components/course-assignments.tsx                     | Reutiliza lectura/editor por unidad con IDs locales y ubicación; React/TypeScript.                                    |
| apps/web/src/components/course-units.tsx                           | Abre las tareas dentro de una única unidad seleccionada; React/TypeScript.                                            |
| apps/web/src/components/course-content.tsx                         | Transmite la capacidad de tareas independiente a las unidades; React/TypeScript.                                      |
| apps/web/src/styles/workspace.css                                  | Compone unidades abiertas y selector adaptable usando tokens existentes; CSS.                                         |
| apps/web/src/i18n/es.ts                                            | Añade controles/ayuda/nombres accesibles en español; TypeScript/catálogo tipado.                                      |
| apps/web/src/i18n/en.ts                                            | Mantiene el mismo contrato traducido al inglés; TypeScript/catálogo tipado.                                           |
| README.md                                                          | Actualiza estado, entrada y guía del incremento20; Markdown.                                                          |
| STYLE_NAME.md                                                      | Registra Apertura viva2.24 y composición/adaptación de tareas; Markdown.                                              |
| docs/architecture.md                                               | Documenta relación, autorización y reutilización del módulo; Markdown.                                                |
| docs/course-structure.md                                           | Actualiza evolución de unidades con tareas reales; Markdown.                                                          |
| docs/assignments.md                                                | Actualiza contrato y política de publicación combinada; Markdown.                                                     |
| docs/permissions.md                                                | Explicita acceso deliberado a metadatos y separación de capacidades; Markdown.                                        |
| docs/security.md                                                   | Registra protección de lecturas/vínculos, controles y límites; Markdown.                                              |
| docs/testing.md                                                    | Añade suite y revisión aislada del incremento20; Markdown.                                                            |
| docs/development-journal.md                                        | Registra decisiones, resultados y recuperación de entorno; Markdown.                                                  |
| docs/assignment-units.md                                           | Guía manual y contrato del recorrido de tareas/unidades; Markdown.                                                    |
| docs/moodle-reference.md                                           | Compara recorridos con fuentes oficiales y prioriza próximos incrementos; Markdown.                                   |
| docs/decisions/0023-assignments-in-learning-units.md               | Conserva decisiones de relación, disponibilidad y permisos; Markdown/ADR.                                             |
| docs/deliveries/20-assignments-in-units.md                         | Entrega, pruebas, límites e inventario por archivo; Markdown.                                                         |
| C:/Users/Pc-s/.codex/outputs/auluniva/unidades-y-tareas-2-24.jpg   | Evidencia visual de lectura estudiante con datos ficticios; JPEG/captura de navegador.                                |
