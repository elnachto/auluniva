# Entrega17: tareas de cursos

2026-10-11. Implementado para revisión antes de continuar.

Título, instrucciones, fecha de calendario opcional y estado borrador/publicada/
archivada. Lectura y preview solo publicadas; gestores incluyen privadas.
assignment:manage explícita por curso, independiente de presentación/anuncios.
Sin ampliación automática de permisos ni cuentas/matrículas/entregas/notas nuevas.

## Cómo probarlo

Desarrollo habitual en http://127.0.0.1:3000/administracion/cursos. Migración15 aplicada.

1. Entrar con tu cuenta administradora; crear un curso si no tienes ninguno y abrirlo.
2. En Tareas, Nueva tarea → título/instrucciones/fecha opcional → Guardar borrador.
   Recargar: permanece. Ver como estudiante: el borrador no aparece.
3. Editar → Publicada → Guardar y publicar. La vista estudiante debe mostrarla.
4. Editar → Archivada → Guardar y archivar: se conserva en gestión y desaparece
   de lectura. Volver a Publicada conserva la misma tarea.
5. Con cuenta docente activada: en Acceso docente al curso, conceder Consultar;
   verá solo publicadas sin editar. Elegir Crear, publicar, editar y archivar tareas
   habilita gestión únicamente en ese curso. Presentación/anuncios son independientes.
6. Probar Español/English, móvil/Escape y edición en dos pestañas. Una segunda
   escritura sobre versión antigua exige reconsulta. La fecha es día sin hora ni
   cierre automático; no se pueden enviar o calificar entregas en esta etapa.

Crear conserva registros reales; elige nombres que quieras mantener. No hay borrado.
Pruebas aisladas: `pnpm.cmd test:assignments` y `pnpm.cmd test:assignment-dates`.
[Guía detallada](../assignments.md). Revisar este paso antes de otra funcionalidad.

## Verificación ejecutada

101 pruebas distintas correctas: tareas11, anuncios10, teaching14, courses15,
responsibilities14, teachers9, identity14; fechas3, i18n4, navegación4 y disponibilidad3.
API/web tipos, compilación API y Next producción final correctos. No repetidas
academics/subjects/institution/organization/appearance. Pruebas no garantizan cero
vulnerabilidades ni equivalen a revisión externa.

Once pruebas nuevas: sesión/CSRF, capacidad independiente, texto/contexto/estados,
calendario real, ámbito, publicación/archivo, filtro previo/paginación estable,
concurrencia/versión, SQL/FKs/rollback, revocación durante espera real del bloqueo,
servicio directo y persistencia. Tres de fechas: inválidas/leap/es/en y tres zonas.
Primera suite10/11 por suposición de test sobre primera página de tarea antigua;
corregida a paginación acotada y11/11. Backend no modificado por esa suposición.

Navegador con base/API temporal: docente crea borrador, selecciona fecha nativa,
publica/archiva/restaura y recarga; preview solo publicadas. Cuenta de consulta
sin crear/editar ni borradores/archivadas. Admin guarda concesión existente sin
ampliar y revisa control de tareas. Inglés/estados/fechas, Escape devuelve foco.
Móvil320 página305px, formulario desplazable inspeccionado. Fecha por fill se vio
en control pero no actualizó estado React; selección nativa sí persistió.
Estados de navegación se comprobaron después de cargar, no por snapshot inmediato.
Sin errores de consola, advertencia previa Next del logo LCP/eager pendiente.
Captura tareas-2-21.png inspeccionada. No todos los navegadores, teléfono físico o
lector de pantalla exhaustivo. Datos de captura ficticios y no instalados en tu BD.

API7425/web4765 cerradas, base temporal eliminada. Migración real aplicada1/total15;
institución1/usuario1/área1, cursos/docentes/grants/anuncios/tareas/eventos0, temporales0.
Desarrollo normal97956 restaurado, API/PostgreSQL available, disponibilidad3 pasadas.
Sin cambios .env, credenciales reales, configuración global o volúmenes. Apertura
del panel Cursos en Codex quedó queued; abrir URL anterior si no aparece.

## Límites y evolución

Contenido común por curso, gestores pueden editar tareas de otros gestores. Texto
simple, no adjuntos/editor/Markdown ejecutable. Borrador persistente, sin autosave.
Calendario sin hora/cierre/atrasos. Archivo conserva datos y eventos sin recuperación
de versiones, consola de auditoría o retención automática. Antes de entregas definir
zona institucional/cutoff, separación por grupos y versiones de instrucciones.
Preview conserva autoridad actual, no crea matrícula. Notas necesitarán capacidad
propia y auditoría. Una institución; roles completos, delegación y Studio pendientes.

## Archivos creados o modificados

Una línea por archivo con función y tecnología; rutas relativas a la raíz del proyecto.

| Archivo                                                    | Función y tecnología                                                                                |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| apps/api/migrations/1791779400000-course-assignments.js    | Crea tareas/eventos y admite la capacidad sin ampliar concesiones — JavaScript/PostgreSQL.          |
| apps/api/src/modules/assignments/assignment.input.ts       | Valida texto, calendario, estados, versiones y consultas — TypeScript.                              |
| apps/api/src/modules/assignments/assignments.service.ts    | Gestiona tareas con ámbito, publicación y eventos atómicos — NestJS/PostgreSQL.                     |
| apps/api/src/modules/assignments/assignments.controller.ts | Expone lectura y escritura con políticas explícitas — NestJS/TypeScript.                            |
| apps/api/src/modules/assignments/assignments.module.ts     | Conecta tareas con autorización compartida de cursos — NestJS.                                      |
| apps/api/src/app.module.ts                                 | Registra el módulo de tareas — NestJS.                                                              |
| apps/api/src/modules/identity/access.policy.ts             | Registra assignment:manage para administración — TypeScript.                                        |
| apps/api/src/modules/teaching/teaching.input.ts            | Admite la capacidad independiente en concesiones — TypeScript.                                      |
| apps/api/src/modules/courses/courses.service.ts            | Deriva y revalida autorización de tareas por objeto — NestJS/PostgreSQL.                            |
| apps/api/test/assignments.test.mjs                         | Prueba ámbitos, publicación, fechas, concurrencia, revocación y SQL — Node test/PostgreSQL aislado. |
| apps/api/test/identity-preview.mjs                         | Prepara tareas y concesiones ficticias para revisión aislada — Node/PostgreSQL temporal.            |
| apps/api/package.json                                      | Expone la suite de tareas — pnpm/JSON.                                                              |
| package.json                                               | Añade comandos de pruebas de tareas y calendario — pnpm/JSON.                                       |
| apps/web/package.json                                      | Expone pruebas de calendario — pnpm/JSON.                                                           |
| apps/web/src/lib/assignment-date.ts                        | Valida y localiza días sin desplazarlos por zona — TypeScript/Intl.                                 |
| apps/web/src/lib/assignment-client.ts                      | Valida contrato y guarda/consulta tareas sin caché — TypeScript/Fetch.                              |
| apps/web/src/components/course-assignments.tsx             | Presenta tareas y editor accesible con publicación explícita — React/TypeScript.                    |
| apps/web/test/assignment-date.test.mjs                     | Verifica calendario, idiomas y tres zonas horarias — Node test.                                     |
| apps/web/src/components/course-content.tsx                 | Reutiliza tareas en gestión y vista estudiante — React/TypeScript.                                  |
| apps/web/src/components/course-announcements.tsx           | Comparte composición de mensajes y ancla de lectura — React/TypeScript.                             |
| apps/web/src/styles/workspace.css                          | Centraliza composición visual común de mensajes — CSS/tokens.                                       |
| apps/web/src/components/institutional-shell.tsx            | Añade navegación de lectura hacia anuncios y tareas — React/Next.js.                                |
| apps/web/src/lib/course-client.ts                          | Valida la capacidad de tareas del curso — TypeScript.                                               |
| apps/web/src/lib/teaching-client.ts                        | Conserva y guarda la capacidad de tareas independiente — TypeScript/Fetch.                          |
| apps/web/src/components/course-teaching-access.tsx         | Permite elegir gestión de tareas en cada concesión — React/TypeScript.                              |
| apps/web/src/i18n/es.ts                                    | Añade tareas y actualiza alcance de Inicio en español — catálogo TypeScript.                        |
| apps/web/src/i18n/en.ts                                    | Añade equivalentes y alcance real de Inicio en inglés — catálogo TypeScript.                        |
| apps/web/src/app/privacidad/page.tsx                       | Describe conservación y visibilidad reales de tareas — Next.js/TSX.                                 |
| README.md                                                  | Resume tareas y comandos de comprobación — Markdown.                                                |
| STYLE_NAME.md                                              | Registra Apertura viva2.21 y patrones compartidos — Markdown.                                       |
| docs/architecture.md                                       | Documenta módulo, límites y evolución del calendario — Markdown.                                    |
| docs/permissions.md                                        | Amplía matriz y alcance independiente de tareas — Markdown.                                         |
| docs/teaching-access.md                                    | Explica concesión docente de gestión de tareas — Markdown.                                          |
| docs/courses.md                                            | Actualiza capacidades reales y lectura del curso — Markdown.                                        |
| docs/security.md                                           | Registra controles ejecutados y límites comprobados — Markdown.                                     |
| docs/testing.md                                            | Añade suites y revisión visual aislada — Markdown.                                                  |
| docs/assignments.md                                        | Explica uso, API, calendario y evolución hacia entregas — Markdown.                                 |
| docs/decisions/0020-course-assignments-and-publication.md  | Registra publicación explícita, permisos y fecha sin hora — ADR/Markdown.                           |
| docs/development-journal.md                                | Registra resultados, correcciones y restauración local — Markdown.                                  |
| docs/deliveries/17-course-assignments.md                   | Reúne pruebas, límites e inventario de esta entrega — Markdown.                                     |
