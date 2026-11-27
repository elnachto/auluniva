# Entrega18: estudiantes y matrículas

2026-10-11. Implementado para revisión antes de continuar.

Administración invita cuentas nuevas y matricula en un curso completo. La persona
activa un enlace privado y entra en /aula; solo ve cursos matriculados y contenido
publicado. Suspender matrícula retira ese curso; suspender cuenta elimina sesiones.
Restaurar conserva matrículas y exige entrada si se eliminó sesión. Sin permiso
administrativo, directorio de compañeros, gestión de contenido, entregas o notas.

## Cómo probarlo

1. Entrar en /administracion/estudiantes → Invitar estudiante con nombre y correo
   nuevo de prueba que controles. Copiar enlace privado, solo mostrado al emitir.
2. Abrirlo en otra sesión/navegador, activar con contraseña propia de15–128 caracteres.
   No llega un correo automático. Enlace72h/consumo único; recarga antes de activar
   exige reabrir el original. Confirmar identidad antes de compartir con alguien.
3. Cursos → abrir curso → Estudiantes de este curso → Matricular estudiante.
   Se permite cuenta pendiente; acceso comienza tras activación. Curso completo,
   común a grupos que lo compartan; no matrícula por horario todavía.
4. Entrar en /acceso con esa cuenta: abre /aula y Mis cursos. Solo debe ver lo
   matriculado y anuncios/tareas publicados, sin borradores/gestión/otras cuentas.
5. Suspender matrícula desde Revisar matrícula: curso desaparece, otros permanecen.
   Suspender cuenta desde Estudiantes: sesiones terminan. Restaurar conserva
   matrículas, revisar antes y volver a entrar. No recupera contraseña.
6. Español/English, móvil320/Escape, entrada con retorno al curso y edición en dos
   pestañas: segunda versión obsoleta exige reconsulta. Datos se conservan al recargar.

No se añadieron ejemplos a tu instalación; cuentas/matrículas creadas manualmente
persisten y no hay borrado. Usar datos ficticios hasta adaptar operador/privacidad.
Automatización: pnpm.cmd test:students y pnpm.cmd test:session-navigation.
[Guía completa](../students.md). Revisar este incremento antes de otra etapa.

## Verificación ejecutada

99 pruebas distintas de API correctas: estudiantes12, identidad14, cursos15,
teaching14, announcements10, assignments11, responsibilities14 y teachers9.
El conjunto inicial fue98 con11 de estudiantes; se añadió comprobación de páginas20
de directorio/matrículas y la suite estudiantil12/12 pasó. Fechas3, i18n4 y navegación5
correctas. API/web tipos, compilación API y Next producción final correctos.
No repetidas institution/organization/appearance/subjects/academics. No revisión
externa, garantía de cero vulnerabilidades o cobertura de todos los navegadores.

Revisión visual aislada: login estudiante lleva al aula; solo curso matriculado,
contenido publicado y sin gestión/directorio. Cuenta sin matrícula muestra estado
vacío. Entrar con returnTo de curso vuelve a ese curso. Intentar administración con
estudiante vuelve al aula. es/en mantiene contenido institucional,320px página305,
formulario de invitación y matrícula utilizables, Escape retorna a Invitar estudiante.
Guardar matrícula existente sin ampliar conserva estado tras recargar y retorna
foco a Revisar matrícula. Sin errores de consola; avisos previos Next de logo LCP/eager
y Fast Refresh durante edición. Captura aula-estudiante-2-22.png inspeccionada.
No creación/activación de credenciales o ampliación de permisos mediante navegador:
fixture y pruebas HTTP prepararon cuentas/concesiones; formularios se inspeccionaron.
No lector de pantalla exhaustivo ni teléfono físico. Se corrigió etiqueta Tu nombre
reutilizada por Nombre del estudiante y título duplicado en estado sin matrícula.
Una escritura inicial del test falló por codificación cp1252; rehecha en UTF-8, no
se dio por verificada la versión incompleta. Las pruebas funcionales nuevas pasaron.

114 pruebas distintas correctas en total, incluidas tres de disponibilidad con
EXPECTED_DATABASE_STATUS=available y API/PostgreSQL disponibles.

Procesos temporales8667/34071 ya no existían al intentar cerrar y el motor Docker
estaba detenido. Reapareció el fallo conocido del socket userAnalyticsOtlpHttp.sock.
Se verificó la carpeta temporal de Docker y se conservó run como
run.backup-auluniva-20261011-estudiantes, sin borrar volúmenes o cambiar configuración
WSL/global. Docker recreó run y PostgreSQL quedó saludable. Primer intento de
migración falló por conexión, sin aplicar; después se aplicó1/total16. La única base
temporal restante se identificó por UUID5d86731c-4068-408e-8e37-e6915305cda5/código
learning-students/institución revision-aislada y se eliminó solo esa base de revisión.
Temporales0, institución1/usuario1/área1 y cursos/estudiantes/invitaciones/matrículas/
eventos/cuentas docentes/grants0. Desarrollo habitual2004 restaurado, disponibilidad
available y pruebas3 pasadas. .env y credenciales reales intactos. No resolución
permanente del fallo de Docker. Apertura del panel Estudiantes quedó queued;
abrir http://127.0.0.1:3000/administracion/estudiantes si no aparece.
Inventario51 rutas verificado, todos los archivos existen.

## Límites

Una identidad nueva por invitación, sin vincular correo existente/doble rol,
editar nombre/correo, MFA, recuperación, verificación de correo, envío automático,
importaciones, autoinscripción, borrado o retención. Enlace secreto en memoria y
fragmento retirado; reemisión solo pendiente/activa e invalida anterior. Suspender
pendiente invalida invitación incluso al restaurar, requiere reemisión.
Matrícula común por curso sin atribuir grupo/periodo/horario/carrera; antes de entregas,
notas o roster docente definir ámbitos y permisos propios. Docentes todavía no ven
listado estudiantil. Eventos sin secretos ni recuperación de versiones/consola.
Identidad institucional, temas, permisos docentes y UUID anteriores conservados.
Una institución; múltiples instituciones/roles completos/delegación y Studio pendientes.

## Archivos creados o modificados

Una línea por archivo con función y tecnología, rutas relativas a la raíz.

| Archivo                                                       | Función y tecnología                                                                                    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| apps/api/migrations/1791780300000-students-and-enrollments.js | Crea cuentas, invitaciones, matrículas y activación limitada — JavaScript/PostgreSQL.                   |
| apps/api/src/modules/students/students.input.ts               | Valida invitaciones, búsqueda y contexto de matrícula — TypeScript.                                     |
| apps/api/src/modules/students/students.service.ts             | Invita, suspende y matricula con versión y eventos atómicos — NestJS/PostgreSQL.                        |
| apps/api/src/modules/students/students.controller.ts          | Expone gestión explícita y activación con origen comprobado — NestJS/TypeScript.                        |
| apps/api/src/modules/students/students.module.ts              | Conecta el dominio estudiantil con identidad y persistencia — NestJS.                                   |
| apps/api/src/app.module.ts                                    | Registra el módulo estudiantil — NestJS.                                                                |
| apps/api/src/modules/identity/access.policy.ts                | Registra permisos administrativos de estudiantes — TypeScript.                                          |
| apps/api/src/modules/identity/identity.service.ts             | Reconoce sesiones estudiantiles y comprueba cuenta activa — NestJS/PostgreSQL.                          |
| apps/api/src/modules/courses/courses.service.ts               | Autoriza lectura por matrícula y excluye preview estudiantil — NestJS/PostgreSQL.                       |
| apps/api/test/students.test.mjs                               | Verifica ámbitos, invitación, publicación, revocación, SQL y paginación — Node test/PostgreSQL aislado. |
| apps/api/test/identity-preview.mjs                            | Prepara cuentas y cursos ficticios para revisión visual — Node/PostgreSQL temporal.                     |
| apps/api/package.json                                         | Expone la suite estudiantil — pnpm/JSON.                                                                |
| package.json                                                  | Añade test:students desde la raíz — pnpm/JSON.                                                          |
| apps/web/src/lib/student-client.ts                            | Valida contratos y solicitudes privadas estudiantiles — TypeScript/Fetch.                               |
| apps/web/src/components/student-directory.tsx                 | Muestra cuentas, invitación privada y suspensión — React/TypeScript.                                    |
| apps/web/src/components/course-enrollments.tsx                | Gestiona matrícula con buscador, estado y versiones — React/TypeScript.                                 |
| apps/web/src/app/administracion/estudiantes/page.tsx          | Abre directorio administrativo localizado — Next.js/TSX.                                                |
| apps/web/src/app/activar-estudiante/page.tsx                  | Reutiliza activación con tema y catálogos — Next.js/TSX.                                                |
| apps/web/src/app/aula/layout.tsx                              | Reutiliza la envoltura institucional del aula — Next.js/TSX.                                            |
| apps/web/src/app/aula/page.tsx                                | Presenta Inicio para la cuenta estudiantil — Next.js/TSX.                                               |
| apps/web/src/app/aula/cursos/page.tsx                         | Abre Mis cursos con matrículas reales — Next.js/TSX.                                                    |
| apps/web/src/app/aula/cursos/[id]/page.tsx                    | Abre lectura del curso con identificador validado — Next.js/TSX.                                        |
| apps/web/src/lib/identity-client.ts                           | Valida pertenencia estudiantil en la sesión — TypeScript/Fetch.                                         |
| apps/web/src/components/activate-account.tsx                  | Comparte formulario para activación estudiantil — React/TypeScript.                                     |
| apps/web/src/components/workspace-intro.tsx                   | Admite introducción localizada del directorio — React/TypeScript.                                       |
| apps/web/src/components/account-access.tsx                    | Elige destino seguro de entrada según cuenta — React/Next.js.                                           |
| apps/web/src/lib/session-navigation.ts                        | Valida rutas del aula y resuelve destino por rol — TypeScript.                                          |
| apps/web/src/components/course-detail.tsx                     | Reutiliza lectura real y añade matrícula administrativa — React/TypeScript.                             |
| apps/web/src/components/course-catalog.tsx                    | Enlaza cursos del aula y explica ausencia de matrículas — React/TypeScript.                             |
| apps/web/src/components/institutional-shell.tsx               | Separa navegación y montaje de aula/administración — React/Next.js.                                     |
| apps/web/src/components/administrator-home.tsx                | Comparte bienvenida y cuenta con estudiante; añade acceso al directorio — React/TypeScript.             |
| apps/web/src/i18n/es.ts                                       | Añade nombres accesibles y mensajes estudiantiles en español — catálogo TypeScript.                     |
| apps/web/src/i18n/en.ts                                       | Añade equivalentes estudiantiles en inglés — catálogo TypeScript.                                       |
| apps/web/src/app/privacidad/page.tsx                          | Describe datos, visibilidad y conservación reales — Next.js/TSX.                                        |
| apps/web/src/app/terminos/page.tsx                            | Actualiza el alcance funcional informado — Next.js/TSX.                                                 |
| apps/web/test/session-navigation.test.mjs                     | Verifica retorno permitido y destino por rol — Node test.                                               |
| README.md                                                     | Resume estado vigente, ejecución y guía estudiantil — Markdown.                                         |
| STYLE_NAME.md                                                 | Registra Apertura viva2.22 con componentes compartidos — Markdown.                                      |
| docs/architecture.md                                          | Documenta matrícula por objeto y límites futuros — Markdown.                                            |
| docs/permissions.md                                           | Registra capacidades administrativas y lectura matriculada — Markdown.                                  |
| docs/teaching-access.md                                       | Aclara separación entre acceso docente y estudiantil — Markdown.                                        |
| docs/courses.md                                               | Explica aula real, preview y matrícula común — Markdown.                                                |
| docs/assignments.md                                           | Actualiza lectura de tareas por estudiantes matriculados — Markdown.                                    |
| docs/announcements.md                                         | Aclara lectura estudiantil sin permiso de publicación — Markdown.                                       |
| docs/i18n.md                                                  | Incluye aula y nuevos flujos en es/en — Markdown.                                                       |
| docs/security.md                                              | Registra controles ejecutados y límites del acceso estudiantil — Markdown.                              |
| docs/testing.md                                               | Añade pruebas y revisión aislada de estudiantes — Markdown.                                             |
| docs/students.md                                              | Explica invitación, matrícula, restauración, API y evolución — Markdown.                                |
| docs/decisions/0021-students-and-course-enrollment.md         | Registra identidad nueva, curso común y autoridad por matrícula — ADR/Markdown.                         |
| docs/development-journal.md                                   | Registra pruebas, correcciones y recuperación del entorno — Markdown.                                   |
| docs/deliveries/18-students-and-enrollments.md                | Reúne pasos manuales, resultados, límites e inventario — Markdown.                                      |
