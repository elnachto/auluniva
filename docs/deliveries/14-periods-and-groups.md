# Entrega 14: periodos y grupos

2026-10-11. Implementado para revisar y probar antes de continuar.

La administración organiza periodos y grupos de asignaturas desde
/administracion/planificacion. Periodo y curso existente opcionales para cada
grupo; sin jerarquía obligatoria ni pensum. Guardado real, edición versionada,
estado activo/inactivo, historial atómico y búsqueda/paginación de referencias.

Un grupo no crea cuentas, matrículas o cursos; varios grupos pueden compartir
curso. Asignatura/periodo quedan fijos desde creación; el curso puede vincularse
una vez. Cambiar esto requerirá corrección auditada futura. Inactivar conserva
registros y no cambia el acceso al curso. Solo administrador tiene las capacidades
nuevas; los responsables actuales no reciben permisos adicionales.

## Cómo probarlo en tu instalación

Desarrollo habitual está ejecutándose en http://127.0.0.1:3000. Migración 12 ya
aplicada; no necesitas volver a ejecutarla. Entrar con tu cuenta habitual.

1. En Asignaturas, crear una si el catálogo está vacío.
2. Abrir Periodos y grupos → Periodos → Crear periodo. Nombre/código, fechas
   ambas opcionales. Si defines una, completar ambas. Probar fin anterior a inicio.
3. En Grupos → Crear grupo, elegir asignatura. Opcionalmente desplegar Periodo
   y Curso, buscar y elegir existentes. Crear curso antes si deseas vincularlo.
4. Recargar y comprobar registros; editar nombre/estado. Inactivar/reactivar
   conserva IDs y contexto. Abrir curso conserva el curso existente.
5. Probar código repetido, Español/English en Preferencias, teclado/Escape y móvil.
   Dos pestañas con misma versión: segunda edición debe pedir reconsulta.

Comando automatizado: pnpm.cmd test:academics. Guía en docs/academics.md.
No usar datos personales de terceros para pruebas.

## Verificación ejecutada

79 pruebas distintas correctas: academics9; regresión subjects7, courses15,
responsibilities14, teachers9, identity14; i18n4; navegación segura4;
disponibilidad3 con EXPECTED_DATABASE_STATUS=available. Tipos API/web correctos,
build API y producción Next correctos. Build Next final incluye privacidad.
No se repitieron suites institution, organization ni appearance.

Navegador con API3009/base temporal: acceso privado → login seguro; entrar con
cuenta ficticia; crear/editar periodo, fechas por controles nativos; crear grupo
con asignatura/periodo/curso, búsqueda, recarga, inactivación y apertura del mismo
curso. es/en localiza fechas sin traducir nombres. Móvil320: página305px,
diálogo304px, sin desbordamiento horizontal; Escape devuelve foco a Crear grupo.
Captura periodos-grupos-2-18.png guardada e inspeccionada. Consola sin errores;
Next emite advertencia previa de carga eager del logo (no corregida en este paso).
No se probó en todos los navegadores ni teclado exhaustivo/lector real.

La primera entrada de fecha con fill de la herramienta no emitió cambio React;
quedó periodo sin fechas. Se verificó con control nativo, valores antes de guardar
y fechas correctas persistidas. El primer conteo de verificación usó nombre de
tabla incorrecto; consulta corregida y realizada sin mutaciones.

Migración real: una aplicada, total12. Conteos: institución1, usuario1, área1;
responsables/docentes/asignaturas/cursos/periodos/grupos0. Bases temporales0.
API81271 terminada y temporal eliminada; web11502 cerrada; desarrollo normal6417
restaurado sin cambios .env, credenciales o configuración global/volúmenes.
Los ejemplos de la captura no forman parte de tu instalación.

## Pendientes

Asignación docente verificada/cuentas, alcance por curso, horarios, matrículas,
planes de estudio, historial consultable y retención. Antes de alumnado, decidir
visibilidad/separación de información en cursos compartidos. Studio/CSS avanzados
siguen pendientes. Estas pruebas no son una garantía de seguridad absoluta.
Revisar este incremento antes de implementar otro.

## Archivos: una línea por función y tecnología

35 archivos creados o modificados; sin dependencias nuevas.

| Archivo                                                                                                                                    | Estado     | Función                                                                                | Tecnología              |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------- | ----------------------- |
| [apps/api/migrations/1791774000000-academic-periods-and-groups.js](../../apps/api/migrations/1791774000000-academic-periods-and-groups.js) | Nuevo      | Crea periodos, grupos, historial, relaciones institucionales y privilegios mínimos.    | JavaScript / PostgreSQL |
| [apps/api/src/modules/academics/academics.input.ts](../../apps/api/src/modules/academics/academics.input.ts)                               | Nuevo      | Valida fechas de calendario, UUID, consultas y cuerpos estrictos.                      | TypeScript              |
| [apps/api/src/modules/academics/academics.service.ts](../../apps/api/src/modules/academics/academics.service.ts)                           | Nuevo      | Guarda y consulta con sesión viva, ámbito, versiones y eventos atómicos.               | NestJS / PostgreSQL     |
| [apps/api/src/modules/academics/academics.controller.ts](../../apps/api/src/modules/academics/academics.controller.ts)                     | Nuevo      | Expone periodos, grupos y búsqueda de referencias con permisos explícitos.             | NestJS / TypeScript     |
| [apps/api/src/modules/academics/academics.module.ts](../../apps/api/src/modules/academics/academics.module.ts)                             | Nuevo      | Integra planificación con persistencia e identidad.                                    | NestJS                  |
| [apps/api/src/app.module.ts](../../apps/api/src/app.module.ts)                                                                             | Modificado | Registra AcademicsModule en la aplicación.                                             | NestJS                  |
| [apps/api/src/modules/identity/access.policy.ts](../../apps/api/src/modules/identity/access.policy.ts)                                     | Modificado | Añade cuatro capacidades académicas solo para administración.                          | TypeScript              |
| [apps/api/test/academics.test.mjs](../../apps/api/test/academics.test.mjs)                                                                 | Nuevo      | Prueba permisos, referencias, calendario, persistencia y concurrencia en base aislada. | Node test / PostgreSQL  |
| [apps/api/test/identity-preview.mjs](../../apps/api/test/identity-preview.mjs)                                                             | Modificado | Añade --academics para revisión con datos ficticios y limpieza temporal.               | Node.js / NestJS        |
| [apps/api/package.json](../../apps/api/package.json)                                                                                       | Modificado | Expone test:academics en el paquete API.                                               | JSON / pnpm             |
| [package.json](../../package.json)                                                                                                         | Modificado | Compila y ejecuta test:academics desde la raíz.                                        | JSON / pnpm             |
| [apps/web/src/lib/academics-client.ts](../../apps/web/src/lib/academics-client.ts)                                                         | Nuevo      | Cliente tipado con respuestas validadas, errores traducibles y aviso de caducidad.     | TypeScript / Fetch      |
| [apps/web/src/components/academic-reference-picker.tsx](../../apps/web/src/components/academic-reference-picker.tsx)                       | Nuevo      | Busca y pagina opciones con selección retenida y acceso comprobado.                    | React / TypeScript      |
| [apps/web/src/components/academic-planner.tsx](../../apps/web/src/components/academic-planner.tsx)                                         | Nuevo      | Organiza periodos/grupos y formularios accesibles de creación y edición.               | React / TypeScript      |
| [apps/web/src/app/administracion/planificacion/page.tsx](../../apps/web/src/app/administracion/planificacion/page.tsx)                     | Nuevo      | Página institucional con metadatos traducidos y noindex.                               | Next.js / TSX           |
| [apps/web/src/components/workspace-intro.tsx](../../apps/web/src/components/workspace-intro.tsx)                                           | Modificado | Admite la introducción de planificación académica.                                     | React / TypeScript      |
| [apps/web/src/components/institutional-shell.tsx](../../apps/web/src/components/institutional-shell.tsx)                                   | Modificado | Añade navegación y título según permisos académicos.                                   | Next.js / React         |
| [apps/web/src/components/administrator-home.tsx](../../apps/web/src/components/administrator-home.tsx)                                     | Modificado | Añade acceso a periodos y grupos desde inicio.                                         | React / TypeScript      |
| [apps/web/src/lib/session-navigation.ts](../../apps/web/src/lib/session-navigation.ts)                                                     | Modificado | Permite volver de login a la ruta conocida de planificación.                           | TypeScript              |
| [apps/web/test/session-navigation.test.mjs](../../apps/web/test/session-navigation.test.mjs)                                               | Modificado | Comprueba que el retorno seguro incluya planificación.                                 | Node test               |
| [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts)                                                                                   | Modificado | Añade textos, errores y nombres accesibles académicos en español.                      | TypeScript              |
| [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts)                                                                                   | Modificado | Añade sus equivalentes completos en inglés.                                            | TypeScript              |
| [apps/web/src/styles/workspace.css](../../apps/web/src/styles/workspace.css)                                                               | Modificado | Compone fechas, opciones y espaciado adaptables con tokens/controles existentes.       | CSS                     |
| [apps/web/src/app/privacidad/page.tsx](../../apps/web/src/app/privacidad/page.tsx)                                                         | Modificado | Describe datos y conservación reales de periodos, grupos e historial.                  | Next.js / TSX           |
| [README.md](../../README.md)                                                                                                               | Modificado | Resume el incremento y enlaza guía y entrega.                                          | Markdown                |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                                                                       | Modificado | Registra Apertura viva 2.18 y composición accesible compartida.                        | Markdown                |
| [docs/architecture.md](../../docs/architecture.md)                                                                                         | Modificado | Documenta módulo, relaciones, permisos y límites de evolución.                         | Markdown                |
| [docs/courses.md](../../docs/courses.md)                                                                                                   | Modificado | Explica vínculo opcional y cursos compartidos sin acceso implícito.                    | Markdown                |
| [docs/subjects.md](../../docs/subjects.md)                                                                                                 | Modificado | Actualiza relación del catálogo con grupos.                                            | Markdown                |
| [docs/security.md](../../docs/security.md)                                                                                                 | Modificado | Registra protecciones comprobadas y política de acceso futura pendiente.               | Markdown                |
| [docs/testing.md](../../docs/testing.md)                                                                                                   | Modificado | Añade pruebas manuales, automatizadas y revisión aislada.                              | Markdown                |
| [docs/academics.md](../../docs/academics.md)                                                                                               | Nuevo      | Explica conceptos, campos, edición y límites de planificación.                         | Markdown                |
| [docs/decisions/0017-periods-and-teaching-groups.md](../../docs/decisions/0017-periods-and-teaching-groups.md)                             | Nuevo      | Decide relaciones opcionales, contexto estable y permisos académicos.                  | Markdown / ADR          |
| [docs/development-journal.md](../../docs/development-journal.md)                                                                           | Modificado | Registra pruebas, revisión visual y restauración de la instalación.                    | Markdown                |
| [docs/deliveries/14-periods-and-groups.md](../../docs/deliveries/14-periods-and-groups.md)                                                 | Nuevo      | Entrega verificable con instrucciones e inventario por archivo.                        | Markdown                |
