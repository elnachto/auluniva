# Entrega19: aula modular y unidades

2026-10-11. Implementado para revisión antes de continuar.

Secciones reales navegables, nombres/orden/visibilidad configurables y unidades como
lista/tarjetas. Unidad persistente de texto con borrador/publicada/archivada y orden;
lectura solo publicadas. course:structure explícito por curso, independiente de
presentación/anuncios/tareas. Sin ampliar docentes al migrar. Composición no es ACL.

## Cómo probarlo

1. Entrar en http://127.0.0.1:3000/administracion/cursos. Crear o abrir un curso.
2. Personalizar aula → renombrar una sección, Subir/Bajar, marcar secciones y elegir
   Lista/Tarjetas. Vista previa de lectura real; Cancelar descarta cambios locales.
3. Guardar organización y recargar: conserva configuración. Primera sección visible
   abre por defecto. Todas desmarcadas debe mostrar ayuda e impedir guardar.
4. En Unidades de aprendizaje, Nueva unidad → nombre/contenido → Guardar borrador.
   Recargar conserva; lectura no muestra. Editar → Publicada muestra; Archivada
   retira de lectura sin borrar. Subir/Bajar conserva identidad y nuevo orden.
5. Ver como estudiante o cuenta matriculada: configuración guardada, unidades solo
   publicadas, sin edición. Con docente activado, conceder Organizar secciones y
   unidades del curso expresamente para gestionar ese curso, sin nuevos poderes.
6. es/en,320px/Escape, flechas izquierda/derecha e Inicio/Fin entre secciones; dos
   pestañas editando una versión: segunda requiere consulta. Ocultar sección no
   cambia quién tiene permiso sobre contenido publicado.

Crear conserva registros: elegir datos de prueba que quieras mantener. No hay
borrado. No se instalaron ejemplos en la base habitual. Automatización:
pnpm.cmd test:course-structure. [Guía completa](../course-structure.md).
Revisar este incremento antes de construir la siguiente función.

## Verificación ejecutada

132 pruebas distintas correctas:109 de API (estructura10, estudiantes12, identity14,
courses15, teaching14, anuncios10, tareas11, responsabilidades14, docentes9);
contrato compartido8 (3 nuevas), i18n4, navegación5, fechas3 y disponibilidad3 con
EXPECTED_DATABASE_STATUS=available. API/web tipos, API build y Next producción final
correctos. No repetidas institution/organization/appearance API/subjects/academics.

Nuevas pruebas comprueban permiso independiente, origen/cuerpos/registro/defaults
sin escritura, versiones concurrentes de layout, estados/contenido literal,
curso/institución, paginación/cursor visible, intercambio de vecinas/versiones,
rollback de creación/layout/ambas posiciones si falla evento, SQL limitado, retirada
mientras espera bloqueo, persistencia/reinicio/caducidad y servicio directo.
Sin garantía de ausencia absoluta de vulnerabilidades ni revisión independiente.

Navegador aislado: admin renombra Unidades a Ruta de aprendizaje, mueve a primera,
oculta Anuncios, elige Lista, guarda y recarga; luego Tarjetas guardadas. Cancelar
restaura configuración, todas desmarcadas no rompen preview y bloquean Guardar.
Unidad creada como borrador, publicada, movida; otra archivada. Student recibe
misma composición y solo2 publicadas, sin borrador/archivada o gestión. Pestañas
Inicio/Fin/flechas, aria-controls resuelven paneles, es/en con nombre institucional
intacto.320px página305 y modal usable; Escape devuelve foco a Nueva unidad.
Preview sticky corregido al quedar fuera de vista al editar controles inferiores;
en móvil fluye normalmente. Captura aula-configurable-2-23.png inspeccionada.
Consola final sin errores; aviso previo Next del logo LCP/eager pendiente. No todos
los navegadores, teléfono físico o lector de pantalla exhaustivo. No ampliar permisos
por navegador: fixture prepara concesión, pruebas API comprueban independencia;
control docente implementado sin afirmar guardado nuevo de grant en esta revisión UI.

Primer build API encontró dirección inferida como string: corregida a unión tipada.
Primer chequeo web encontró mensajes nuevos aún ausentes: añadidos es/en antes de
verificar. Patch de reemplazo de CourseContent falló al combinar delete/add de misma
ruta; rehecho en UTF-8 sin dar intento por aplicado. Revisión detectó caso de todas
ocultas, referencias ARIA a paneles inexistentes, entrada que no abría primera sección
configurada y reenvío tras movimiento incierto: corregidos antes de revisión final.
No se contaron intentos fallidos como compilación/prueba correcta.

Temporales17427/23076 ya no existían al cerrar; Docker estaba detenido y primer
intento de migración falló sin aplicar. Arranque volvió a fallar por socket conocido
userAnalyticsOtlpHttp.sock. Rutas verificadas bajo Docker local, run conservado como
run.backup-auluniva-20261011-aula-modular; Docker lo recreó y PostgreSQLhealthy.
Solo la base temporal de esta revisión, identificada por UUID21fff7e3-57c2-4113-87bb-
399825111604/código learning-students/institución revision-aislada, retirada.
Migración real1/total17. Institución1/usuario1/área1; cursos/layouts/unidades/eventos/
grants/estudiantes/matrículas0, bases temporales0. Desarrollo habitual34766 restaurado;
API/PostgreSQL available y disponibilidad3 correctas. .env/credenciales/configuración
global/WSL/volúmenes intactos. No solución permanente al fallo de socket de Docker.
Apertura de Cursos al panel queued; usar URL anterior si no aparece.

## Límites

Cuatro módulos reales registrados; sin añadir módulos arbitrarios, campos propios,
CSS/JS, drag/drop, adjuntos o actividades vinculadas a unidades. Notas/asistencia y
roster docente no se implementaron. Unidades texto, sin editor enriquecido. Curso
compartido conserva contenido común; no separación privada por grupos. Ocultar
sección solo presentación; su configuración/nombre también llegan a lectores
permitidos. No guardar información privada ahí. Renombrar no cambia dominio/capacidad.
Borrador visual local sin autosave; unidades borrador sí persisten. Cambiar pestaña
puede perder formulario sin guardar. Archivo conserva datos; sin borrado, retención,
consola o restauración de historial. Personalizar no concede personas, calificaciones
ni apariencia institucional. Una institución, Studio completo/multitenancy/roles
por plantilla siguen pendientes, con evolución documentada.

## Archivos creados o modificados

Una línea por archivo con función y tecnología, rutas relativas a la raíz.

| Archivo                                                              | Función y tecnología                                                                                  |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| packages/appearance/course-layout.js                                 | Centraliza registro, defaults y validación de composición — JavaScript ESM.                           |
| packages/appearance/course-layout.d.ts                               | Define tipos compartidos de secciones y documento — TypeScript.                                       |
| packages/appearance/test/course-layout.test.mjs                      | Verifica esquema, aislamiento de defaults y entradas no admitidas — Node test.                        |
| packages/appearance/package.json                                     | Expone subruta de composición sin dependencia nueva — JSON/ESM.                                       |
| apps/api/migrations/1791781200000-course-structure.js                | Crea composición/unidades/eventos y admite capacidad sin ampliar grants — JavaScript/PostgreSQL.      |
| apps/api/src/modules/course-structure/course-structure.input.ts      | Valida documentos, estados, contenido, versiones y movimiento — TypeScript.                           |
| apps/api/src/modules/course-structure/course-structure.controller.ts | Expone organización y unidades con políticas explícitas — NestJS/TypeScript.                          |
| apps/api/src/modules/course-structure/course-structure.service.ts    | Guarda, publica y ordena con ámbito y eventos atómicos — NestJS/PostgreSQL.                           |
| apps/api/src/modules/course-structure/course-structure.module.ts     | Reutiliza autorización central de cursos — NestJS.                                                    |
| apps/api/src/app.module.ts                                           | Registra el módulo de estructura — NestJS.                                                            |
| apps/api/src/modules/identity/access.policy.ts                       | Registra course:structure expresamente para administración — TypeScript.                              |
| apps/api/src/modules/courses/courses.service.ts                      | Proyecta y revalida la capacidad por curso — NestJS/PostgreSQL.                                       |
| apps/api/src/modules/teaching/teaching.input.ts                      | Admite la capacidad independiente en concesiones — TypeScript.                                        |
| apps/api/test/course-structure.test.mjs                              | Comprueba publicación, ámbitos, orden, concurrencia, SQL y revocación — Node test/PostgreSQL aislado. |
| apps/api/test/identity-preview.mjs                                   | Prepara unidades/cuentas/capacidad ficticias para revisión — Node/PostgreSQL temporal.                |
| apps/api/package.json                                                | Expone pruebas de estructura — pnpm/JSON.                                                             |
| package.json                                                         | Añade test:course-structure con contrato y API — pnpm/JSON.                                           |
| apps/web/src/lib/course-structure-client.ts                          | Valida contratos de organización/unidades y peticiones privadas — TypeScript/Fetch.                   |
| apps/web/src/components/course-workspace.tsx                         | Ofrece editor, preview de lectura, cancelación y guardado — React/TypeScript.                         |
| apps/web/src/components/course-units.tsx                             | Presenta unidades, estados, editor y movimientos reales — React/TypeScript.                           |
| apps/web/src/components/course-content.tsx                           | Navega secciones configuradas con pestañas accesibles — React/TypeScript.                             |
| apps/web/src/components/course-detail.tsx                            | Integra aula modular y conserva borrador al volver al foco — React/Next.js.                           |
| apps/web/src/components/course-announcements.tsx                     | Admite nombre institucional de la sección sin cambiar permisos — React/TypeScript.                    |
| apps/web/src/components/course-assignments.tsx                       | Admite nombre configurado de tareas sin cambiar estado — React/TypeScript.                            |
| apps/web/src/components/institutional-shell.tsx                      | Deja la navegación del contenido en el aula y conserva retorno del preview — React/Next.js.           |
| apps/web/src/lib/course-client.ts                                    | Reconoce la capacidad de estructura del curso — TypeScript.                                           |
| apps/web/src/lib/teaching-client.ts                                  | Conserva y guarda permiso de organizar aula — TypeScript/Fetch.                                       |
| apps/web/src/components/course-teaching-access.tsx                   | Permite elegir estructura en cada concesión docente — React/TypeScript.                               |
| apps/web/src/styles/workspace.css                                    | Compone pestañas, editor/preview y unidades responsivas con tokens — CSS.                             |
| apps/web/src/styles/workspace-controls.css                           | Centraliza estados visuales del control de sección — CSS.                                             |
| apps/web/src/i18n/es.ts                                              | Añade organización, unidades y nombres accesibles en español — catálogo TypeScript.                   |
| apps/web/src/i18n/en.ts                                              | Añade equivalentes en inglés — catálogo TypeScript.                                                   |
| apps/web/src/app/privacidad/page.tsx                                 | Describe configuración, unidades y conservación reales — Next.js/TSX.                                 |
| apps/web/src/app/terminos/page.tsx                                   | Actualiza alcance funcional de la instalación — Next.js/TSX.                                          |
| README.md                                                            | Resume estado vigente y pruebas de aula modular — Markdown.                                           |
| STYLE_NAME.md                                                        | Registra Apertura viva2.23 y composición compartida — Markdown.                                       |
| docs/architecture.md                                                 | Documenta composición, autorización y unidades — Markdown.                                            |
| docs/appearance.md                                                   | Distingue composición por curso de tema y Studio futuro — Markdown.                                   |
| docs/permissions.md                                                  | Registra capacidad y límite de ocultación visual — Markdown.                                          |
| docs/teaching-access.md                                              | Explica concesión docente explícita de estructura — Markdown.                                         |
| docs/courses.md                                                      | Describe secciones navegables y unidades reales — Markdown.                                           |
| docs/students.md                                                     | Aclara lectura con composición institucional y unidades publicadas — Markdown.                        |
| docs/assignments.md                                                  | Documenta montaje en sección configurable sin vínculo a unidades aún — Markdown.                      |
| docs/announcements.md                                                | Aclara organización visual independiente de visibilidad autorizada — Markdown.                        |
| docs/security.md                                                     | Registra controles de estructura ejecutados y sus límites — Markdown.                                 |
| docs/testing.md                                                      | Añade suites y revisión visual aislada de estructura — Markdown.                                      |
| docs/course-structure.md                                             | Explica uso, contrato, permisos y evolución de personalización — Markdown.                            |
| docs/decisions/0022-modular-classroom-and-learning-units.md          | Registra composición por curso y permisos independientes — ADR/Markdown.                              |
| docs/development-journal.md                                          | Registra verificaciones, correcciones y recuperación local — Markdown.                                |
| docs/deliveries/19-modular-classroom.md                              | Reúne instrucciones, resultados, límites e inventario — Markdown.                                     |
