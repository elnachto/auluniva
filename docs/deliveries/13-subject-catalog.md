# Asignaturas — Apertura viva 2.17

11 de octubre de 2026. Incremento 13 para revisión. Catálogo persistente separado
de cursos y registros docentes. Solo administración institucional en esta versión.

## Probar ahora

Vista abierta: http://127.0.0.1:3000/administracion/asignaturas. Si tu sesión
caducó, entra por /acceso con tu cuenta habitual. Migración 11 aplicada, web/API
3000/3001 en ejecución. No necesitas nuevas dependencias; institución y tema intactos.

1. Crear asignatura: nombre, código único y descripción opcional. Guarda y recarga.
2. Edita nombre o descripción. Desactiva Disponible en el catálogo y guarda:
   debe conservarse como Inactiva. Puedes reactivarla luego.
3. Intenta otro nombre con el mismo código: se rechaza sin crear duplicados.
4. Con dos ventanas editando la misma versión, guarda ambas: la segunda debe
   pedir reconsulta. Cierra el formulario, vuelve a consultar y revisa lo vigente.
5. Revisa móvil, Español/English, fechas, Tab, Escape, retorno de foco y movimiento
   desde Preferencias. El contenido institucional permanece en su idioma original.
6. Responsable con permisos docentes no recibe catálogo ni por URL directa.

   pnpm.cmd test:subjects
   pnpm.cmd typecheck
   pnpm.cmd test:i18n

Para reiniciar: Docker Desktop/PostgreSQL y pnpm.cmd dev desde la raíz.
Otra copia actualizada: detener desarrollo, pnpm.cmd db:migrate y pnpm.cmd dev.
Crear conserva registros; no hay botón de borrado. Usa información ficticia al probar.

## Validación ejecutada

66 pruebas distintas aprobadas: catálogo 7, cursos 15, responsables 14, docentes 9,
identidad 14, idiomas 4 y disponibilidad 3 exigida available. Tipos web/API,
build API y compilación de producción Next final correctos. No sumar repeticiones
de i18n. No repetidas las suites de institución, organización o apariencia.

Pruebas de PostgreSQL temporal con rol SQL real: CSRF, formas estrictas, Unicode,
normalización/duplicados, aislamiento de institución, denegación a responsable,
servicio directo, edición concurrente, conflictos de versión, inactividad,
paginación, fallo de evento con rollback, privilegios y FK compuesta. Una escritura
espera un bloqueo comprobado en pg_locks; revocar la sesión antes de liberar
impide guardar. No afirma seguridad perfecta ni revisión externa.

Revisión visual aislada localhost/API 3009: creación Diseño y comunicación,
recarga/persistencia, edición/inactividad, duplicado con mensaje, Escape y foco
inicial/retorno. Inglés y fechas locales; nombre/descripción sin traducir.
A 320 px: documento 305 px, diálogo 304 px exterior/289 px scroll, sin
desbordamiento horizontal observado y con scroll vertical. Pausa central:
data-motion off. Consola de revisión sin errores. No se comprobó teléfono físico,
lector de pantalla, zoom, preferencia reducida del sistema ni interacción visual
como responsable; su acceso se comprobó mediante API. El catálogo vacío habitual
necesita sesión administradora para revisión humana.

Captura con datos ficticios revisada: C:/Users/Pc-s/.codex/outputs/auluniva/asignaturas-2-17.png.
Temporales detenidos por stdin/Ctrl+C; cero bases auluniva*test*% después. Estado
habitual: institución 1, área 1, usuario 1; responsables/docentes/cursos/asignaturas 0.
Migración agrega tablas sin crear registros ficticios ni cambiar contraseñas/tema.
Desarrollo restaurado, sesión 66784; pestaña 15 marcada como entrega con acceso
requerido por caducidad de la sesión habitual.

## Qué sigue pendiente

Catálogo administrado por responsables, planes/pensum versionados, vínculo de
curso con oferta, periodos/grupos/horarios, asignación/cuentas docentes y matrículas.
No obligar esas relaciones para cursos independientes. Studio y CSS/bloques
institucionales también pendientes. ADR 0016 documenta evolución; revisar este
incremento antes de comenzar otro.

## Archivos: una línea por función y tecnología

31 archivos nuevos o modificados. Ninguna dependencia añadida.

| Archivo                                                                                                                          | Estado     | Función                                                                                 | Tecnología              |
| -------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- | ----------------------- |
| [apps/api/migrations/1791770400000-subject-catalog.js](../../apps/api/migrations/1791770400000-subject-catalog.js)               | Nuevo      | Tablas de asignaturas e historial, restricciones institucionales y privilegios mínimos. | JavaScript / PostgreSQL |
| [apps/api/src/modules/subjects/subjects.input.ts](../../apps/api/src/modules/subjects/subjects.input.ts)                         | Nuevo      | Valida campos, UUID, versión y consultas estrictas reutilizando reglas de texto/código. | TypeScript              |
| [apps/api/src/modules/subjects/subjects.service.ts](../../apps/api/src/modules/subjects/subjects.service.ts)                     | Nuevo      | Consulta y guarda con permisos vivos, ámbito, versiones y eventos atómicos.             | NestJS / PostgreSQL     |
| [apps/api/src/modules/subjects/subjects.controller.ts](../../apps/api/src/modules/subjects/subjects.controller.ts)               | Nuevo      | Expone listado, detalle, creación y edición protegidos.                                 | NestJS / TypeScript     |
| [apps/api/src/modules/subjects/subjects.module.ts](../../apps/api/src/modules/subjects/subjects.module.ts)                       | Nuevo      | Conecta catálogo, persistencia e identidad.                                             | NestJS                  |
| [apps/api/src/app.module.ts](../../apps/api/src/app.module.ts)                                                                   | Modificado | Registra SubjectsModule en la aplicación.                                               | NestJS                  |
| [apps/api/src/modules/identity/access.policy.ts](../../apps/api/src/modules/identity/access.policy.ts)                           | Modificado | Añade tres permisos explícitos del administrador sin ampliar responsables.              | NestJS / TypeScript     |
| [apps/api/test/subjects.test.mjs](../../apps/api/test/subjects.test.mjs)                                                         | Nuevo      | Prueba acceso, aislamiento, guardado y concurrencia con PostgreSQL temporal.            | Node test / PostgreSQL  |
| [apps/api/test/identity-preview.mjs](../../apps/api/test/identity-preview.mjs)                                                   | Modificado | Añade --subjects para revisión ficticia aislada y limpieza al cerrar.                   | Node.js / NestJS        |
| [apps/api/package.json](../../apps/api/package.json)                                                                             | Modificado | Expone el comando de pruebas del catálogo.                                              | JSON / pnpm             |
| [package.json](../../package.json)                                                                                               | Modificado | Compila y ejecuta test:subjects desde la raíz.                                          | JSON / pnpm             |
| [apps/web/src/lib/subjects-client.ts](../../apps/web/src/lib/subjects-client.ts)                                                 | Nuevo      | Cliente tipado, validación de respuestas y mensajes de errores de asignaturas.          | TypeScript / Fetch      |
| [apps/web/src/components/subject-catalog.tsx](../../apps/web/src/components/subject-catalog.tsx)                                 | Nuevo      | Catálogo paginado y modal accesible de creación/edición con sesión y foco.              | React / TypeScript      |
| [apps/web/src/app/administracion/asignaturas/page.tsx](../../apps/web/src/app/administracion/asignaturas/page.tsx)               | Nuevo      | Página institucional de asignaturas con metadatos traducidos y noindex.                 | Next.js / TSX           |
| [apps/web/src/components/workspace-intro.tsx](../../apps/web/src/components/workspace-intro.tsx)                                 | Modificado | Admite la introducción traducida de asignaturas.                                        | React / TypeScript      |
| [apps/web/src/components/institutional-shell.tsx](../../apps/web/src/components/institutional-shell.tsx)                         | Modificado | Navegación y título de asignaturas según permisos.                                      | Next.js / React         |
| [apps/web/src/components/administrator-home.tsx](../../apps/web/src/components/administrator-home.tsx)                           | Modificado | Añade acceso al catálogo desde inicio institucional.                                    | React / TypeScript      |
| [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts)                                                                         | Modificado | Textos, errores y nombres accesibles nuevos en español.                                 | TypeScript              |
| [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts)                                                                         | Modificado | Textos equivalentes, errores y nombres accesibles en inglés.                            | TypeScript              |
| [apps/web/src/styles/workspace.css](../../apps/web/src/styles/workspace.css)                                                     | Modificado | Ajusta composición y descripción sin duplicar controles, tokens o movimiento.           | CSS                     |
| [apps/web/src/app/privacidad/page.tsx](../../apps/web/src/app/privacidad/page.tsx)                                               | Modificado | Describe datos académicos e historial que guarda el catálogo actual.                    | Next.js / TSX           |
| [README.md](../../README.md)                                                                                                     | Modificado | Resume uso del incremento y enlace a guía/entrega.                                      | Markdown                |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                                                             | Modificado | Registra Apertura viva 2.17 y reutilización visual/accesible del catálogo.              | Markdown                |
| [docs/architecture.md](../../docs/architecture.md)                                                                               | Modificado | Documenta módulo, autorización y evolución académica sin jerarquía obligatoria.         | Markdown                |
| [docs/courses.md](../../docs/courses.md)                                                                                         | Modificado | Aclara que el catálogo existe y el vínculo con cursos permanece pendiente.              | Markdown                |
| [docs/security.md](../../docs/security.md)                                                                                       | Modificado | Registra protecciones probadas y límites reales del catálogo.                           | Markdown                |
| [docs/testing.md](../../docs/testing.md)                                                                                         | Modificado | Añade pruebas manuales/automatizadas y entorno visual aislado.                          | Markdown                |
| [docs/subjects.md](../../docs/subjects.md)                                                                                       | Nuevo      | Explica concepto, campos, uso y límites de esta versión.                                | Markdown                |
| [docs/decisions/0016-subject-catalog-and-future-offerings.md](../../docs/decisions/0016-subject-catalog-and-future-offerings.md) | Nuevo      | Decide separar catálogo, planes, ofertas, horarios e identidad docente.                 | Markdown / ADR          |
| [docs/development-journal.md](../../docs/development-journal.md)                                                                 | Modificado | Registra resultados, revisión visual, migración y restauración local.                   | Markdown                |
| [docs/deliveries/13-subject-catalog.md](../../docs/deliveries/13-subject-catalog.md)                                             | Nuevo      | Entrega revisable con instrucciones, verificación e inventario por archivo.             | Markdown                |
