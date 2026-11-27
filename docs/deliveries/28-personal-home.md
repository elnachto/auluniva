# Incremento28 · Inicio personal real

16 de octubre de 2026. Apertura viva2.34. Para revisión del responsable.

## Qué puedes revisar

Abrir http://127.0.0.1:3000/administracion con tu cuenta habitual. Un estudiante
activado entra en /aula. Cursos, identidad, permisos y fechas proceden de la
instalación real. No se cargan los ejemplos del mockup ni se modifican matrículas.

- Saludo e inicio sin el punto decorativo ni la frase rechazados.
- Cursos autorizados: búsqueda literal global por nombre/código, conteo,
  ordenación y páginas de20. Favoritos, tarjetas/lista y estados vacíos claros.
- Perfil lateral con datos plegables, sesión y cierre; accesos por permiso.
- Hasta5 próximas fechas de tareas publicadas con unidad visible, de todos los
  cursos autorizados, independientemente de los filtros del listado.
- Español/inglés, tema institucional existente y adaptación a móvil.

Favoritos y vista se recuerdan por cuenta en este navegador; no se sincronizan.
La agenda usa días de calendario y toma hoy UTC como referencia de selección;
no son horas límite ni estados de entrega. Se abre el curso, no una tarea
individual. Sin notas, asistencias, porcentajes ficticios o gráfico inventado.
Studio todavía no permite mover los bloques de este inicio; hereda sus tokens
publicados. Pendientes y fuentes Moodle están en ADR0030.

## Cómo probar

1. Entrar en Inicio y comprobar saludo e institución.
2. Buscar un nombre/código y un texto inexistente; comprobar conteo y estado vacío.
3. Marcar un favorito, elegir Favoritos y recargar. Otra cuenta tiene su propia
   selección. Quitar el favorito y volver a Todos.
4. Abrir Orden y presentación: cambiar nombre/código y tarjetas/lista. La vista
   se conserva al recargar. Con más de20 cursos, probar Siguiente/Primera.
5. Publicar una tarea con fecha futura y volver a consultar Inicio. Una cuenta
   sin matrícula/grant no debe verla. Tampoco aparecen borradores o tareas de
   unidades privadas. Sin fechas, debe aparecer el estado vacío real.
6. Probar Preferencias es/en, ancho de móvil, datos de cuenta y Cerrar sesión.

Pruebas de integración con bases temporales, sin datos habituales:

```powershell
pnpm.cmd test:home
pnpm.cmd test:i18n
pnpm.cmd --filter @auluniva/api exec node --test --test-concurrency=1 test/courses.test.mjs test/students.test.mjs test/teaching.test.mjs
pnpm.cmd typecheck
pnpm.cmd build
pnpm.cmd test
pnpm.cmd test:studio-preview
```

## Resultado comprobado

63 casos distintos correctos: cursos16, estudiantes13, docentes15,
preferencias2, i18n4, fechas3, navegación5, readiness3 y previewHTTP2. Sin contar
repeticiones. Tipos web/API y compilación completa final correctos. No se repiten
todas las suites históricas de Studio/organización.

La primera ejecución paralela tuvo dos fallos en estudiantes, incluido el test
que observa pg_locks global. Los archivos secuenciales pasaron43 casos iniciales.
Se añadió luego una comprobación docente y se corrigió su expectativa: sin grants
conserva el permiso de listado y recibe200 con lista/agenda vacías, como el modelo
existente; no403. Cursos16 y docentes15 finales correctos; estudiantes13 correctos
en la ejecución secuencial. No es una corrección de permisos de producción.

Navegador aislado: estudiante solo ve su curso, no el privado ni tareas de unidad
privada; favorito, filtro, búsqueda vacía/sin coincidencias, agenda independiente,
orden y lista. Recarga conserva favorito/vista. Inglés y español, sin traducir
contenido institucional. Administración ve ambos cursos y accesos de gestión sin
heredar el favorito estudiantil. Cierre de ambas sesiones confirmado;0 errores
de consola. Escritorio1440, móvil390/320; en320, ancho cliente305/scroll305;
en1440,1425/1425. Un h1 y sin frase prohibida. Sin teléfono físico, lector de
pantalla o auditoría exhaustiva de accesibilidad.

Viewport restaurado y pestaña aislada cerrada. Al actualizarse la sesión de
herramientas, los procesos temporales ya no existían y Docker estaba detenido.
El arranque encontró el socket temporal bloqueado conocido; solo procesos Docker
se detuvieron y run quedó en run-backup-3becfa282bc046888de5d976bfb93d08.
Motor y PostgreSQL healthy restaurados; sin configuración global o volúmenes
modificados. La base propia se identificó por institución revision-aislada y UUID
exclusivo del curso, se revalidó sin conexiones y se eliminó solo esa base.
Temporales restantes0. Desarrollo habitual API3001/web3000 activo; readiness y
previewHTTP correctos. Inicio habitual abierto con perfil/agenda y sin alertas;
no se capturan datos personales reales. Sin .env, contraseñas, tema persistido,
permisos o datos académicos habituales modificados.

## Archivos · una línea de función y tecnología

| Archivo                                            | Función y tecnología                                                                         |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| AGENTS.md                                          | Conserva la prohibición del punto y frase de cabecera; Markdown.                             |
| README.md                                          | Sitúa el estado en el incremento28 y enlaza su guía; Markdown.                               |
| STYLE_NAME.md                                      | Define Apertura viva2.34, composición y restricciones; Markdown.                             |
| package.json                                       | Añade el comando raíz de pruebas del inicio; JSON/pnpm.                                      |
| apps/api/src/modules/courses/course.input.ts       | Valida filtros, orden, cursor y favoritos; TypeScript/NestJS.                                |
| apps/api/src/modules/courses/courses.controller.ts | Expone el resumen con permiso y consulta estricta; TypeScript/NestJS.                        |
| apps/api/src/modules/courses/courses.service.ts    | Consulta cursos, conteo y fechas con autorización; TypeScript/SQL PostgreSQL.                |
| apps/api/test/courses.test.mjs                     | Verifica búsqueda, orden, páginas y protección del resumen; JavaScript/node:test/PostgreSQL. |
| apps/api/test/students.test.mjs                    | Verifica privacidad de agenda y revocación de matrícula; JavaScript/node:test/PostgreSQL.    |
| apps/api/test/teaching.test.mjs                    | Comprueba alcance docente, favoritos ajenos y revocación; JavaScript/node:test/PostgreSQL.   |
| apps/web/package.json                              | Añade test:home del cliente; JSON/pnpm.                                                      |
| apps/web/src/app/globals.css                       | Importa los estilos del inicio; CSS/Next.js.                                                 |
| apps/web/src/app/administracion/page.tsx           | Presenta el nuevo inicio sin títulos duplicados; TypeScript/Next.js.                         |
| apps/web/src/app/aula/page.tsx                     | Presenta el inicio estudiante con una sola jerarquía; TypeScript/Next.js.                    |
| apps/web/src/components/administrator-home.tsx     | Reutiliza PersonalHome desde la entrada existente; TypeScript/React.                         |
| apps/web/src/components/personal-home.tsx          | Compone saludo, cursos, perfil, agenda y accesos; TypeScript/React.                          |
| apps/web/src/i18n/es.ts                            | Incorpora textos y nombres accesibles en español; TypeScript.                                |
| apps/web/src/i18n/en.ts                            | Mantiene el catálogo equivalente en inglés; TypeScript.                                      |
| apps/web/src/lib/course-client.ts                  | Consulta y valida el resumen y sus fechas; TypeScript/Fetch.                                 |
| apps/web/src/lib/home-preferences.ts               | Valida preferencias por cuenta/institución; TypeScript/JSON.                                 |
| apps/web/src/styles/personal-home.css              | Aplica composición adaptable y tokens; CSS.                                                  |
| apps/web/test/home-preferences.test.mjs            | Comprueba corrupción, límites y separación de preferencias; JavaScript/node:test.            |
| docs/architecture.md                               | Registra el resumen autorizado y sus límites; Markdown.                                      |
| docs/decisions/0030-personal-home.md               | Documenta seguridad, referencias Moodle y evolución; Markdown.                               |
| docs/testing.md                                    | Añade revisión manual y comandos reproducibles; Markdown.                                    |
| docs/development-journal.md                        | Registra decisiones, pruebas y recuperación local; Markdown.                                 |
| docs/deliveries/28-personal-home.md                | Reúne instrucciones, evidencia e inventario; Markdown.                                       |
| docs/mockups/inicio-personal.html                  | Retira punto y frase del mockup; HTML/CSS/JavaScript.                                        |

Capturas de revisión con datos temporales, fuera del repositorio:

- C:/Users/Pc-s/.codex/outputs/auluniva/inicio-real-estudiante-2-34.jpg: escritorio estudiante; JPEG.
- C:/Users/Pc-s/.codex/outputs/auluniva/inicio-real-movil-2-34.jpg: estudiante a320px; JPEG.
- C:/Users/Pc-s/.codex/outputs/auluniva/inicio-real-administracion-2-34.jpg: administración; JPEG.

No se inicia la siguiente ampliación hasta revisar esta entrega.
