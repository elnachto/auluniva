# Entrega16: anuncios de cursos

2026-10-11. Implementado para revisión antes de continuar.

Publicación, edición versionada y archivo de mensajes de texto simple dentro del
curso. Quien tiene acceso de lectura ve publicados; quienes gestionan anuncios
pueden consultar archivados. La vista estudiante muestra solo publicados.
announcement:manage separado de edición de presentación, elegido expresamente
por administrador en cada concesión docente. Sin ampliación automática de permisos.

## Cómo probarlo

Desarrollo habitual en http://127.0.0.1:3000. Migración14 aplicada.

1. Entrar como administrador, abrir Cursos y crear o abrir un curso.
2. En Anuncios, pulsar Nuevo anuncio; completar título y mensaje y Publicar anuncio.
   Recargar: debe conservarlo con sus saltos de línea.
3. Editar, cambiar mensaje y guardar. Desmarcar Visible en el curso para archivar.
   Abrir Ver como estudiante: el anuncio archivado no debe aparecer.
4. Restaurar visibilidad marcando la casilla. Si ya tienes cuenta docente activada,
   añadirla a este curso con solo consulta: verá publicados sin botones de gestión.
5. En Qué puede hacer, conceder Publicar, editar y archivar anuncios; entrar como
   docente y comprobar esas acciones. Editar nombre y descripción es independiente.
6. Probar Español/English, móvil y Escape. Dos ediciones sobre una versión deben
   pedir reconsulta en la segunda. Archivar conserva registros; no probar con datos
   personales de terceros ni esperar entrega de correos.

Automatización: `pnpm.cmd test:announcements`. [Guía](../announcements.md).

## Verificación ejecutada

103 pruebas distintas correctas: anuncios10; teaching14, academics9, subjects7,
courses15, responsibilities14, teachers9, identity14; i18n4, navegación4 y
disponibilidad3 con PostgreSQL disponible. API/web tipos y compilación API correctos;
Next producción final correcto tras cambios de interfaz y privacidad. No repetidas
las suites institution, organization ni appearance.

Pruebas nuevas verifican capacidad independiente, sesión/CSRF, validación/contexto,
texto Unicode literal, aislamiento de cursos e institución, publicación/archivo,
filtrado antes de páginas20 y orden estable fecha/id, versiones concurrentes,
rollback si falla evento, privilegios SQL, revocación durante espera real del
bloqueo y persistencia tras reinicio. Servicio directo también rechaza acceso.

Navegador con API3009/base temporal: docente publica/edita/archiva/restaura,
persistencia al recargar; vista estudiante excluye archivados y edición; cuenta
de consulta sin botones ni archivados. Administrador guarda concesión existente
sin ampliar y conserva el permiso nuevo. es/en; móvil320 página305/dialog304px;
Escape devuelve foco, guardado devuelve foco a Editar. Captura anuncios-2-20.png
inspeccionada; consola sin errores. Advertencia previa Next de eager del logo
pendiente. No lector de pantalla exhaustivo, teléfono físico ni todos los navegadores.

Primer chequeo de tipos encontró uso de fecha con opciones no admitidas por el
helper y traducciones inglesas faltantes: corregidos con Intl locale y catálogo
equivalente. Reemplazo de texto inglés inicial no coincidió y falló explícitamente;
corregido sin cambios a otros textos. Revisión detectó etiqueta Editar sede o área
reutilizada y foco devuelto antes de finalizar reconsulta; corregidos y comprobados.

API temporal62161 cerrada con DB eliminada; web2530 cerrada; desarrollo normal96069
restaurado. Migración real aplicada1, total14. Institución1/usuario1/área1;
otros catálogos/cuentas docentes/concesiones/anuncios0, bases temporales0.
Sin cambios .env, credenciales reales, configuración global o volúmenes.
Los ejemplos de la captura no forman parte de tu instalación.

Comprobación final de pestaña habitual rechazada por política automática del
navegador (protocolo de URL no permitido), sin rodeos. El servidor y PostgreSQL
sí quedaron funcionando y verificados. Puedes abrir la dirección local anterior.

## Límites

Texto simple, sin adjuntos, correo, programación o borrador persistente. Curso
compartido implica anuncios comunes; sus gestores pueden editar mensajes de otros
gestores. Archivar no borra. Eventos sin copia del mensaje ni recuperación de versiones;
no hay consola de historial/retención. La vista estudiante conserva la autoridad de
la cuenta, no crea matrícula. Notas, tareas, alumnado, roles completos y Studio
siguen pendientes. Revisar este incremento antes de añadir otra función.

## Archivos creados o modificados

Una línea por archivo con función y tecnología, rutas relativas a la raíz.

| Archivo                                                             | Función y tecnología                                                                               |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| apps/api/migrations/1791778500000-course-announcements.js           | Crea anuncios/eventos y habilita la capacidad sin ampliar concesiones — JavaScript/PostgreSQL.     |
| apps/api/src/modules/announcements/announcement.input.ts            | Valida textos, estado, versiones y consultas estrictas — TypeScript.                               |
| apps/api/src/modules/announcements/announcements.service.ts         | Publica, edita, archiva y filtra anuncios autorizados — NestJS/PostgreSQL.                         |
| apps/api/src/modules/announcements/announcements.controller.ts      | Expone lectura y gestión con políticas explícitas — NestJS/TypeScript.                             |
| apps/api/src/modules/announcements/announcements.module.ts          | Conecta anuncios con autorización de cursos — NestJS.                                              |
| apps/api/src/modules/courses/courses.module.ts                      | Exporta el servicio de autorización por curso — NestJS.                                            |
| apps/api/src/app.module.ts                                          | Registra el módulo de anuncios — NestJS.                                                           |
| apps/api/src/modules/courses/courses.service.ts                     | Comparte autorización transaccional y proyecta permiso de anuncios por objeto — NestJS/PostgreSQL. |
| apps/api/src/modules/identity/access.policy.ts                      | Registra announcement:manage expresamente — TypeScript.                                            |
| apps/api/src/modules/teaching/teaching.input.ts                     | Admite la nueva capacidad independiente en concesiones — TypeScript.                               |
| apps/api/test/announcements.test.mjs                                | Verifica ámbito, publicación, concurrencia, revocación y SQL — Node test/PostgreSQL aislado.       |
| apps/api/package.json                                               | Expone la suite de anuncios — pnpm/JSON.                                                           |
| package.json                                                        | Añade test:announcements desde la raíz — pnpm/JSON.                                                |
| apps/web/src/lib/announcement-client.ts                             | Valida contratos y gestiona peticiones privadas de anuncios — TypeScript/Fetch.                    |
| apps/web/src/components/course-announcements.tsx                    | Presenta mensajes, estados y editor accesible — React/TypeScript.                                  |
| apps/web/src/components/course-content.tsx                          | Reutiliza anuncios en gestión y vista estudiante — React/TypeScript.                               |
| apps/web/src/components/course-detail.tsx                           | Pasa contexto de lectura y reconsulta si pierde acceso — React/Next.js.                            |
| apps/web/src/styles/workspace.css                                   | Compone mensajes con superficies y tokens existentes — CSS.                                        |
| apps/web/src/lib/course-client.ts                                   | Valida la nueva capacidad en proyecciones de cursos — TypeScript.                                  |
| apps/web/src/lib/teaching-client.ts                                 | Conserva y guarda la capacidad de anuncios — TypeScript/Fetch.                                     |
| apps/web/src/components/course-teaching-access.tsx                  | Permite elegir gestión de anuncios y explica la concesión — React/TypeScript.                      |
| apps/web/src/i18n/es.ts                                             | Añade mensajes, estados y nombres accesibles en español — catálogo TypeScript.                     |
| apps/web/src/i18n/en.ts                                             | Añade las traducciones equivalentes en inglés — catálogo TypeScript.                               |
| apps/api/test/identity-preview.mjs                                  | Prepara docentes/anuncios ficticios para revisión aislada — Node/NestJS/PostgreSQL temporal.       |
| apps/web/src/app/privacidad/page.tsx                                | Describe contenido y conservación reales de anuncios — Next.js/TSX.                                |
| docs/announcements.md                                               | Explica uso, API, permisos y límites — Markdown.                                                   |
| docs/decisions/0019-course-announcements-and-explicit-management.md | Registra gestión independiente y contenido compartido por curso — ADR/Markdown.                    |
| README.md                                                           | Resume anuncios y su comando de prueba — Markdown.                                                 |
| STYLE_NAME.md                                                       | Registra Apertura viva2.20 y controles compartidos — Markdown.                                     |
| docs/architecture.md                                                | Documenta límites del módulo y autorización reutilizada — Markdown.                                |
| docs/permissions.md                                                 | Amplía la matriz y explica la capacidad independiente — Markdown.                                  |
| docs/teaching-access.md                                             | Explica cómo conceder gestión de anuncios — Markdown.                                              |
| docs/courses.md                                                     | Actualiza capacidades del curso y enlaza la guía — Markdown.                                       |
| docs/security.md                                                    | Registra controles comprobados y límites — Markdown.                                               |
| docs/testing.md                                                     | Añade pruebas de anuncios y revisión temporal — Markdown.                                          |
| docs/development-journal.md                                         | Registra resultados, correcciones y restauración local — Markdown.                                 |
| docs/deliveries/16-course-announcements.md                          | Reúne pruebas, límites e inventario de esta entrega — Markdown.                                    |
