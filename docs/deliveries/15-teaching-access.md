# Entrega 15: cuentas docentes y permisos por curso

2026-10-11. Incremento implementado para revisar antes de continuar.

El administrador vincula un registro docente a una cuenta nueva mediante una
invitación. Su titular elige la contraseña. Después se concede acceso a cursos
concretos: consulta obligatoria y edición de presentación opcional. La edición
abarca nombre y descripción; no modifica código oficial ni planificación.
Los permisos del directorio por área siguen separados de invitar cuentas y
conceder cursos. Cargo y categoría nunca conceden autoridad automáticamente.

## Cómo probarlo

La vista habitual está ejecutándose en http://127.0.0.1:3000. Migración 13 aplicada.

1. Entrar con tu cuenta administradora. En Sedes y áreas, abrir un área y crear
   un registro docente de prueba. Abrir Cuenta y acceso e indicar un correo de
   acceso propio que todavía no exista en la instalación. El correo del directorio
   no se convierte automáticamente en una cuenta.
2. Copiar el enlace de invitación, abrirlo en una ventana privada y activar la
   cuenta con su propia contraseña. El enlace se muestra al generar la invitación;
   no se envía correo automáticamente. Si se pierde, generar otro invalida el anterior.
3. Con la cuenta administradora, crear o abrir un curso. En Acceso docente, añadir
   la cuenta activada y guardar solo consulta. Entrar como docente: debe ver ese
   curso y su vista previa, sin poder editar su presentación ni abrir otros cursos.
4. Añadir edición de presentación al mismo acceso. Como docente, cambiar nombre
   o descripción y recargar para comprobar persistencia. Si varios grupos comparten
   curso, todos comparten su presentación: el diálogo lo advierte.
5. Inactivar la asignación: ese curso debe desaparecer al reconsultar. Suspender
   la cuenta o inactivar su registro docente también retira su acceso; si era su
   último acceso, elimina sus sesiones. Reactivar puede recuperar concesiones
   conservadas, pero no revive sesiones eliminadas. Revisar asignaciones al restaurar.
6. Probar Español/English en Preferencias, pantalla móvil, Escape y regreso del foco.
   Dos ediciones abiertas sobre la misma versión deben requerir reconsulta al guardar
   la segunda. No introducir datos personales de terceros en pruebas.

Prueba automatizada del incremento: `pnpm.cmd test:teaching`. Guías adicionales:
[acceso docente](../teaching-access.md), [permisos](../permissions.md).

## Verificación ejecutada

93 pruebas distintas correctas: teaching14, academics9, subjects7, courses15,
responsibilities14, teachers9, identity14, i18n4, navegación4 y disponibilidad3
con PostgreSQL disponible. Tipos API/web y builds API/Next producción correctos.
No se repitieron suites institution, organization ni appearance.

La suite nueva usa PostgreSQL aislado y comprueba invitaciones rotadas/caducadas,
activación única, permisos por objeto, ausencia de acceso implícito por cargo,
filtrado antes de paginar, ámbitos ajenos, versiones concurrentes, revocación
mientras una escritura espera el bloqueo, atomicidad y privilegios SQL. También
comprueba que revocar una adscripción conserve otros accesos válidos y que
inactivar/restaurar un docente no reactive una invitación consumida o invalidada.

Revisión visual con datos ficticios: entrada docente, curso asignado, edición y
persistencia de descripción; cuenta de consulta sin botón de edición; administrador
consulta asignaciones y guarda permisos existentes sin ampliarlos; selector de
cuentas, invitación sin enviar y fragmento eliminado de la URL de activación.
Inglés y móvil320: página305px/diálogo304px sin desbordamiento horizontal;
Escape devuelve el foco. Captura permisos-docentes-2-19.png inspeccionada;
consola del navegador sin errores. Advertencia Next previa de eager del logo
pendiente. No revisión exhaustiva de lectores de pantalla ni todos los dispositivos.

Migración real: una aplicada, total13. Institución1, usuario1 y área1;
responsabilidades/docentes/asignaturas/cursos/periodos/grupos/cuentas docentes/
invitaciones/asignaciones0. Bases temporales0. API temporal76024 y web76993
cerradas, desarrollo normal87648 restaurado. Sin cambios a .env, credenciales
reales, configuración global o volúmenes. Los ejemplos visuales no están en tu instalación.

## Límites del incremento

Invitación de cuentas nuevas: la vinculación segura de cuentas existentes todavía
no tiene interfaz. El modelo admite varias adscripciones por persona y las pruebas
verifican su composición. No hay aún asignación docente por grupo, editor de roles,
delegación de invitaciones, fotografías, anuncios, tareas, matrículas o notas.
La evolución de roles versionados y delegación limitada se registra en permisos
y ADR0018; Studio/CSS nunca podrá ampliar permisos de la API.

## Archivos creados o modificados

Una línea por archivo con responsabilidad y tecnología; rutas relativas a la raíz.

| Archivo                                                           | Función y tecnología                                                                                  |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| apps/api/migrations/1791777600000-teaching-access.js              | Cuentas, invitaciones, concesiones, eventos y edición versionada de cursos — JavaScript y PostgreSQL. |
| apps/api/src/modules/teaching/teaching.input.ts                   | Valida entradas estrictas de acceso docente — TypeScript.                                             |
| apps/api/src/modules/teaching/teaching.service.ts                 | Invita, activa, suspende y concede cursos con autorización transaccional — NestJS y PostgreSQL.       |
| apps/api/src/modules/teaching/teaching.controller.ts              | Expone endpoints de cuentas, activación y concesiones — NestJS/TypeScript.                            |
| apps/api/src/modules/teaching/teaching.module.ts                  | Conecta acceso docente con identidad y base de datos — NestJS.                                        |
| apps/api/src/app.module.ts                                        | Registra el módulo docente — NestJS.                                                                  |
| apps/api/src/modules/identity/access.policy.ts                    | Registra capacidades administrativas explícitas — TypeScript.                                         |
| apps/api/src/modules/identity/identity.service.ts                 | Compone accesos activos sin sustituir la comprobación por objeto — NestJS y PostgreSQL.               |
| apps/api/src/modules/responsibilities/responsibilities.service.ts | Conserva sesiones cuando queda otra adscripción docente válida — NestJS y PostgreSQL.                 |
| apps/api/src/modules/teachers/teachers.service.ts                 | Invalida invitaciones y retira acceso al inactivar el registro — NestJS y PostgreSQL.                 |
| apps/api/src/modules/courses/course.input.ts                      | Valida edición limitada a nombre, descripción y versión — TypeScript.                                 |
| apps/api/src/modules/courses/courses.controller.ts                | Adopta autorización por sesión y endpoint de edición — NestJS.                                        |
| apps/api/src/modules/courses/courses.service.ts                   | Filtra cursos concedidos y edita presentación con permisos actuales — NestJS y PostgreSQL.            |
| apps/api/test/teaching.test.mjs                                   | Verifica permisos, invitaciones, revocaciones y concurrencia — Node test y PostgreSQL aislado.        |
| apps/api/test/courses.test.mjs                                    | Actualiza regresiones al contrato versionado del curso — Node test.                                   |
| apps/api/test/identity-preview.mjs                                | Prepara ejemplos docentes para revisión sin tocar datos reales — Node/NestJS y PostgreSQL temporal.   |
| apps/api/package.json                                             | Añade la suite de acceso docente — configuración pnpm/JSON.                                           |
| package.json                                                      | Expone test:teaching desde la raíz — configuración pnpm/JSON.                                         |
| apps/web/src/lib/teaching-client.ts                               | Valida respuestas y gestiona solicitudes de acceso docente — TypeScript/Fetch.                        |
| apps/web/src/components/teacher-account-access.tsx                | Invita y administra la cuenta ligada al registro docente — React/TypeScript.                          |
| apps/web/src/components/course-presentation-editor.tsx            | Edita la presentación con versión y advertencia de curso compartido — React/TypeScript.               |
| apps/web/src/components/course-teaching-access.tsx                | Configura consulta y edición por cuenta y curso — React/TypeScript.                                   |
| apps/web/src/app/activar-docente/page.tsx                         | Presenta la activación privada de la cuenta invitada — Next.js.                                       |
| apps/web/src/components/area-teachers.tsx                         | Integra Cuenta y acceso en el directorio autorizado — React/TypeScript.                               |
| apps/web/src/components/academic-organization.tsx                 | Transmite la capacidad de administrar cuentas sin ampliar permisos de área — React/TypeScript.        |
| apps/web/src/components/activate-account.tsx                      | Reutiliza el formulario seguro de activación para docentes — React/TypeScript.                        |
| apps/web/src/lib/course-client.ts                                 | Añade versión, permisos por curso y solicitud de edición — TypeScript/Fetch.                          |
| apps/web/src/components/course-detail.tsx                         | Muestra edición autorizada y configuración administrativa de acceso — React/TypeScript.               |
| apps/web/src/components/course-catalog.tsx                        | Adapta catálogo y estado vacío a consulta docente — React/TypeScript.                                 |
| apps/web/src/components/institutional-shell.tsx                   | Ajusta navegación y títulos a capacidades disponibles — React/Next.js.                                |
| apps/web/src/components/administrator-home.tsx                    | Ofrece una entrada comprensible para la cuenta docente — React/TypeScript.                            |
| apps/web/src/i18n/es.ts                                           | Añade mensajes y nombres accesibles en español — catálogo TypeScript.                                 |
| apps/web/src/i18n/en.ts                                           | Añade las traducciones equivalentes en inglés — catálogo TypeScript.                                  |
| apps/web/src/styles/workspace.css                                 | Organiza paneles docentes con tokens y controles existentes — CSS.                                    |
| apps/web/src/app/privacidad/page.tsx                              | Describe los datos reales de cuentas y acceso docente — Next.js/TSX.                                  |
| README.md                                                         | Resume el incremento y actualiza las capacidades actuales — Markdown.                                 |
| STYLE_NAME.md                                                     | Registra Apertura viva 2.19 conservando tokens y movimiento — Markdown.                               |
| docs/architecture.md                                              | Documenta vínculos docentes y autorización por curso — Markdown.                                      |
| docs/permissions.md                                               | Define capacidades, ámbitos y evolución a roles y delegación — Markdown.                              |
| docs/teaching-access.md                                           | Explica invitación, concesiones, suspensión y límites — Markdown.                                     |
| docs/teachers.md                                                  | Registra la relación entre directorio y cuentas — Markdown.                                           |
| docs/courses.md                                                   | Describe edición versionada y acceso concedido — Markdown.                                            |
| docs/academics.md                                                 | Distingue permisos actuales por curso y futura asignación por grupo — Markdown.                       |
| docs/security.md                                                  | Registra controles comprobados y límites de seguridad — Markdown.                                     |
| docs/testing.md                                                   | Añade pruebas automatizadas y revisión manual docente — Markdown.                                     |
| docs/decisions/0018-teaching-identities-and-course-grants.md      | Conserva la decisión sobre identidad docente y concesiones explícitas — ADR/Markdown.                 |
| docs/development-journal.md                                       | Registra resultados, correcciones y restauración local — Markdown.                                    |
| docs/deliveries/15-teaching-access.md                             | Reúne pruebas, límites e inventario de esta entrega — Markdown.                                       |
