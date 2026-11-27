# Incremento 08: cursos, vista estudiante e Inicio

Crear, listar y abrir un curso real, con su descripción y vista previa del
estudiante. Inicio presenta bienvenida, cuenta y accesos, conservando el tema
guardado. Español e inglés, misma identidad Apertura viva y sin datos ficticios.

La vista estudiante usa tu cuenta administradora y lo indica; cuentas y matrículas
reales quedan para después, según tu respuesta. Curso no exige campus o facultad.
No hay todavía edición/borrado del curso, contenidos o calificaciones.

## Cómo probarlo

1. Recargar http://127.0.0.1:3000/administracion: revisar bienvenida y accesos.
2. Abrir Cursos y escribir nombre, código único y descripción opcional; cambiar
   idioma antes de guardar debe conservar borrador. Crear es una escritura real:
   elige un curso que quieras conservar porque aún no hay borrado desde la interfaz.
3. Abrirlo; comprobar nombre, descripción y saltos, recargar para confirmar datos.
4. Ver como estudiante: mismo curso, aviso de preview y navegación de lectura.
   Volver a administrar regresa al curso.
5. Comprobar tema guardado, English/Español, teclado, pantalla pequeña y zoom 200 %.

Suite nueva desde la raíz: pnpm.cmd test:courses. Pasos completos y regresiones
en docs/testing.md. Sexta migración aplicada sin borrar volumen. Sin instalar
nuevas bibliotecas ni sustituir configuración global.

## Verificación

76 pruebas aprobadas: cursos 15, identidad 14, organización 17,
apariencia/API 11, institución 8, idiomas 4, contrato visual 4 y disponibilidad 3.
Tipos y compilación de API/web aprobados. Resultados finales de disponibilidad,
revisión de navegador, capturas y límites en docs/development-journal.md.
Curso/evento persistentes, CSRF, permisos, IDs ajenos, concurrencia, rollback,
Unicode, paginación y sesiones caducadas/revocadas probados en bases aisladas.
La auditoría no es inmutable frente al propietario SQL ni hay multitenancy completo.
Recorrido de creación/lista/detalle/preview y es/en observado en navegador con base
temporal. La revisión complementaria del 10 de octubre completó escritorio y
320 px reales, navegación con Tab/Enter, foco visible y enlace Ir al contenido.
Guardado del tema verde y recarga comprobados únicamente en la institución temporal.
Al cerrar esa sesión, el enlace de preview pide acceso sin mostrar el curso privado.
Se exportaron tres capturas. Zoom 200 % sigue pendiente: el atajo de la vista previa
no produjo un cambio verificable. Otros navegadores y valoración humana pendientes.
Entorno temporal cerrado y bases de prueba eliminadas; instalación habitual activa.

## Complemento de revisión visual

No cambia código de la aplicación. Documenta comprobaciones y conserva evidencia
fuera del repositorio; las capturas muestran datos de una institución temporal.

| Archivo actualizado o creado                                                           | Función y tecnología                                                                 |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [docs/development-journal.md](../development-journal.md)                               | Registra revisión visual, limpieza y límites comprobados — Markdown.                 |
| [docs/testing.md](../testing.md)                                                       | Distingue comprobaciones terminadas de zoom y revisión humana pendientes — Markdown. |
| [docs/deliveries/08-courses-and-student-preview.md](08-courses-and-student-preview.md) | Actualiza evidencia e instrucciones de la entrega — Markdown.                        |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-inicio-revision-2026-10-10.png                | Conserva Inicio de escritorio con tema verde y cuenta temporal — PNG.                |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-estudiante-320-2026-10-10.png                 | Conserva vista estudiante a 320 px con el tema inicial — PNG.                        |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-estudiante-revision-2026-10-10.png            | Conserva vista estudiante de escritorio con tema verde persistido — PNG.             |

## Archivos creados o modificados

Una línea por cada uno de los 40 archivos de la entrega; no incluye compilados,
dependencias generadas o respaldos locales de Docker. Las capturas son evidencia
externa, no código fuente. El inventario general está en docs/files.md.

| Archivo                                                                                                                                              | Función y tecnología                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [package.json](../../package.json)                                                                                                                   | Añade el comando de pruebas de cursos — pnpm y JSON.                                                          |
| [apps/api/package.json](../../apps/api/package.json)                                                                                                 | Expone la suite aislada del módulo Cursos — Node.js y JSON.                                                   |
| [apps/api/migrations/1791666000000-courses.js](../../apps/api/migrations/1791666000000-courses.js)                                                   | Crea cursos y eventos institucionales con privilegios limitados — PostgreSQL y node-pg-migrate.               |
| [apps/api/src/app.module.ts](../../apps/api/src/app.module.ts)                                                                                       | Registra Cursos con los módulos existentes — NestJS y TypeScript.                                             |
| [apps/api/src/modules/identity/access.policy.ts](../../apps/api/src/modules/identity/access.policy.ts)                                               | Declara permisos específicos de lectura, creación y vista previa — NestJS y TypeScript.                       |
| [apps/api/src/modules/courses/course.input.ts](../../apps/api/src/modules/courses/course.input.ts)                                                   | Valida campos, texto Unicode, código, UUID y cursor — TypeScript y NestJS.                                    |
| [apps/api/src/modules/courses/courses.service.ts](../../apps/api/src/modules/courses/courses.service.ts)                                             | Persiste cursos con alcance institucional y eventos atómicos — NestJS, pg y PostgreSQL.                       |
| [apps/api/src/modules/courses/courses.controller.ts](../../apps/api/src/modules/courses/courses.controller.ts)                                       | Expone creación, listado, detalle y preview autorizados — NestJS, HTTP y TypeScript.                          |
| [apps/api/src/modules/courses/courses.module.ts](../../apps/api/src/modules/courses/courses.module.ts)                                               | Conecta Cursos con identidad y persistencia — NestJS y TypeScript.                                            |
| [apps/api/test/courses.test.mjs](../../apps/api/test/courses.test.mjs)                                                                               | Verifica quince casos de seguridad, datos y persistencia en base temporal — Node.js Test Runner y PostgreSQL. |
| [apps/api/test/installation.test.mjs](../../apps/api/test/installation.test.mjs)                                                                     | Actualiza la comprobación de seis migraciones repetibles — Node.js Test Runner y PostgreSQL.                  |
| [apps/web/src/lib/course-client.ts](../../apps/web/src/lib/course-client.ts)                                                                         | Consulta y crea cursos con respuestas validadas y errores traducibles — Fetch y TypeScript.                   |
| [apps/web/src/components/course-catalog.tsx](../../apps/web/src/components/course-catalog.tsx)                                                       | Ofrece formulario, listado paginado y confirmación reales — React y TypeScript.                               |
| [apps/web/src/components/course-content.tsx](../../apps/web/src/components/course-content.tsx)                                                       | Comparte descripción y estado de contenido de lectura — React y TypeScript.                                   |
| [apps/web/src/components/course-detail.tsx](../../apps/web/src/components/course-detail.tsx)                                                         | Abre el curso y su vista previa con limpieza al perder acceso — React y TypeScript.                           |
| [apps/web/src/components/administrator-home.tsx](../../apps/web/src/components/administrator-home.tsx)                                               | Presenta bienvenida, cuenta y accesos con datos reales — React, TypeScript e Intl.                            |
| [apps/web/src/components/account-access.tsx](../../apps/web/src/components/account-access.tsx)                                                       | Integra el inicio renovado con consulta y cierre de sesión — React y TypeScript.                              |
| [apps/web/src/components/workspace-intro.tsx](../../apps/web/src/components/workspace-intro.tsx)                                                     | Añade la introducción traducida de Cursos — React y TypeScript.                                               |
| [apps/web/src/components/institutional-shell.tsx](../../apps/web/src/components/institutional-shell.tsx)                                             | Añade navegación Cursos y marco reducido de vista estudiante — Next.js, React y TypeScript.                   |
| [apps/web/src/app/administracion/cursos/page.tsx](../../apps/web/src/app/administracion/cursos/page.tsx)                                             | Publica la pantalla institucional de Cursos — Next.js App Router y TypeScript.                                |
| [apps/web/src/app/administracion/cursos/[id]/page.tsx](../../apps/web/src/app/administracion/cursos/[id]/page.tsx)                                   | Abre detalle con parámetros validados y metadata genérica — Next.js App Router y TypeScript.                  |
| [apps/web/src/app/administracion/cursos/[id]/vista-estudiante/page.tsx](../../apps/web/src/app/administracion/cursos/[id]/vista-estudiante/page.tsx) | Abre la vista previa estudiante del curso — Next.js App Router y TypeScript.                                  |
| [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts)                                                                                             | Añade mensajes y nombres accesibles de cursos e Inicio en español — TypeScript.                               |
| [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts)                                                                                             | Mantiene traducción inglesa completa de las nuevas claves — TypeScript.                                       |
| [apps/web/src/styles/workspace.css](../../apps/web/src/styles/workspace.css)                                                                         | Da forma al inicio, formulario, curso y vista estudiante usando tokens — CSS adaptable.                       |
| [apps/web/src/app/terminos/page.tsx](../../apps/web/src/app/terminos/page.tsx)                                                                       | Describe el alcance actual de cursos y preview sin inventar servicios — Next.js y contenido JSX.              |
| [apps/web/src/app/privacidad/page.tsx](../../apps/web/src/app/privacidad/page.tsx)                                                                   | Actualiza datos, eventos y conservación realmente implementados — Next.js y contenido JSX.                    |
| [README.md](../../README.md)                                                                                                                         | Actualiza estado, rutas y límites del incremento 08 — Markdown.                                               |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                                                                                 | Evoluciona Apertura viva a 2.8 para cuenta y cursos — Markdown.                                               |
| [docs/architecture.md](../../docs/architecture.md)                                                                                                   | Documenta Cursos, su alcance y vista previa sin matrículas — Markdown.                                        |
| [docs/security.md](../../docs/security.md)                                                                                                           | Registra permisos, comprobaciones y límites de cursos — Markdown.                                             |
| [docs/appearance.md](../../docs/appearance.md)                                                                                                       | Conserva intención futura de CSS propio y composición de páginas — Markdown.                                  |
| [docs/i18n.md](../../docs/i18n.md)                                                                                                                   | Incluye cursos e Inicio en el alcance bilingüe — Markdown.                                                    |
| [docs/courses.md](../../docs/courses.md)                                                                                                             | Explica uso, modelo, vista previa y evolución académica — Markdown.                                           |
| [docs/testing.md](../../docs/testing.md)                                                                                                             | Añade instrucciones manuales y automáticas del incremento — Markdown.                                         |
| [docs/roadmap.md](../../docs/roadmap.md)                                                                                                             | Registra el alcance entregado y la revisión antes de continuar — Markdown.                                    |
| [docs/development-journal.md](../../docs/development-journal.md)                                                                                     | Registra resultados ejecutados, recuperación local y pendientes — Markdown.                                   |
| [docs/decisions/0011-courses-and-student-preview.md](../../docs/decisions/0011-courses-and-student-preview.md)                                       | Registra cursos independientes y preview con sesión administradora — ADR y Markdown.                          |
| [docs/files.md](../../docs/files.md)                                                                                                                 | Amplía el inventario con los archivos nuevos — Markdown.                                                      |
| [docs/deliveries/08-courses-and-student-preview.md](../../docs/deliveries/08-courses-and-student-preview.md)                                         | Reúne pruebas, límites y una línea por archivo de esta entrega — Markdown.                                    |

## Revisión pendiente

### Revisión estética y de uso 2.9

El responsable pide que todas las pantallas disponibles del LMS se sientan claras
y utilizables con el tema predeterminado. Inicio prioriza acciones, navegación
y paneles ganan profundidad, campos tienen límites funcionales visibles y estados
vacíos llevan al campo inicial. No amplía funcionalidades académicas. El resultado
usa los mismos tokens, traducciones es/en y controles de seguridad existentes.
Pasos en docs/testing.md; resultados y límites en el diario. Las capturas utilizan
datos temporales, eliminados al concluir. No hay datos de demostración en su base.

| Archivo modificado o creado                                                            | Función y tecnología                                                                                  |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [workspace.css](../../apps/web/src/styles/workspace.css)                               | Da profundidad, jerarquía, campos visibles y composición adaptable al LMS — CSS.                      |
| [administrator-home.tsx](../../apps/web/src/components/administrator-home.tsx)         | Prioriza accesos, añade entrada a Cursos y composición decorativa de hojas — React, TypeScript y SVG. |
| [course-catalog.tsx](../../apps/web/src/components/course-catalog.tsx)                 | Simplifica ayuda del código y conecta estado vacío con el formulario — React y TypeScript.            |
| [academic-organization.tsx](../../apps/web/src/components/academic-organization.tsx)   | Añade una acción con foco e icono al estado vacío — React, TypeScript y SVG.                          |
| [es.ts](../../apps/web/src/i18n/es.ts)                                                 | Incorpora cinco mensajes de las acciones y ayudas en español — TypeScript.                            |
| [en.ts](../../apps/web/src/i18n/en.ts)                                                 | Traduce los mismos cinco mensajes al inglés — TypeScript.                                             |
| [README.md](../../README.md)                                                           | Describe la revisión visual disponible — Markdown.                                                    |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                   | Registra Apertura viva 2.9 y reglas de superficies de trabajo — Markdown.                             |
| [docs/testing.md](../testing.md)                                                       | Añade recorrido manual de las mejoras — Markdown.                                                     |
| [docs/development-journal.md](../development-journal.md)                               | Registra pruebas ejecutadas, limpieza y limitaciones — Markdown.                                      |
| [docs/deliveries/08-courses-and-student-preview.md](08-courses-and-student-preview.md) | Reúne alcance y una línea por archivo de la revisión — Markdown.                                      |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-lms-inicio-default.png                        | Captura Inicio de escritorio con el tema predeterminado — PNG.                                        |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-lms-cursos-default.png                        | Captura catálogo con curso temporal y tema predeterminado — PNG.                                      |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-lms-estudiante-movil.png                      | Captura lectura estudiante a 390 px con datos temporales — PNG.                                       |

### Corrección móvil posterior

Por petición del responsable se compactaron encabezado y bienvenida, se redujeron
rellenos y se dio todo el ancho al nombre del curso. En móvil/tablet la navegación
tiene dos columnas; el encabezado no se estira para llenar una pantalla corta.
Solo CSS, sin cambios de datos, permisos, textos o bibliotecas. Recargar Inicio,
Cursos y vista estudiante a 320/390 px; probar idioma y teclado. Otros detalles de
verificación en el diario. Primero revisar este ajuste, después elegir contenido
de cursos o cuentas/matrículas según el plan; no implementar otra etapa aquí.

| Archivo modificado o creado                                                            | Función y tecnología                                                                 |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [workspace.css](../../apps/web/src/styles/workspace.css)                               | Compacta navegación, bienvenida y lectura de cursos en móvil/tablet — CSS adaptable. |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                   | Registra Apertura viva 2.8.1 y criterios móviles — Markdown.                         |
| [docs/testing.md](../testing.md)                                                       | Añade pasos para revisar el ajuste móvil — Markdown.                                 |
| [docs/development-journal.md](../development-journal.md)                               | Registra evidencia, pruebas ejecutadas y límites — Markdown.                         |
| [docs/deliveries/08-courses-and-student-preview.md](08-courses-and-student-preview.md) | Reúne cambios y resumen por archivo — Markdown.                                      |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-movil-inicio-corregido-320.png                | Captura Inicio móvil con cuenta temporal — PNG.                                      |
| C:/Users/Pc-s/.codex/outputs/auluniva/08-movil-estudiante-corregido-320.png            | Captura vista estudiante móvil con curso temporal — PNG.                             |

Revisar este incremento con el responsable antes de comenzar otro. Guardado y
recarga de curso en la institución habitual quedan a su elección; no se añaden
cursos de prueba a sus datos. Cuentas y matrículas se diseñarán con permisos
reales; Studio conserva intención de CSS propio y composición, sin implementarlo.
