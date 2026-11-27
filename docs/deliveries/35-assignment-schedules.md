# Incremento35 · Plazos con fecha, hora y zona

27 de octubre de2026. Apertura viva2.49. La revisión manual con el responsable
queda diferida por su petición de continuar; comprobaciones internas ejecutadas.

## Qué incorpora

Horario opcional por tarea, zona explícita, margen opcional para atraso y cierre
automático. Abierta antes del límite; con atraso desde el límite hasta el cierre;
cerrada desde el cierre. El cierre manual sigue teniendo prioridad. Se conserva
consulta de borradores propios, recibos y devoluciones con los permisos vigentes.

PostgreSQL decide la admisión. El recibo conserva plazos, zona y si fue en plazo
o con atraso, aunque se edite la tarea después. Registros anteriores no reciben
una hora o clasificación inventadas. La agenda muestra el próximo límite/cierre.
Sin nuevas notas, adjuntos, intentos, excepciones personales o módulos de Studio.

## Cómo probar cuando hagamos la revisión

Instalación habitual: http://127.0.0.1:3000/acceso, API3001, PostgreSQL5433. Migración
aplicada y servicios iniciados. Si se cierran: abrir Docker Desktop, desde la raíz
usar docker compose up -d postgres y pnpm.cmd dev. En otra instalación, detener
la API, ejecutar pnpm.cmd install --ignore-scripts y pnpm.cmd db:migrate antes de
reiniciarla. No borrar volúmenes ni sustituir .env con valores de pruebas.

1. En Cursos → curso → Tareas, editar una tarea con cuenta administradora o docente
   con gestión de tareas del curso. Activar Usar fecha y hora de entrega. Revisar
   la zona, escoger fecha y hora futuras. Guardar y volver a abrir: debe persistir.
2. Activar Aceptar respuestas atrasadas y elegir un cierre posterior. Verificar
   resumen y zona. Sin esa opción, el cierre coincide con el límite.
3. En otra sesión con estudiante activado y matriculado, guardar/enviar antes del
   límite: recibo en plazo. En otra tarea, guardar/enviar entre límite y cierre:
   recibo con atraso. Desde el cierre, nuevos guardados/envíos son rechazados.
4. Dejar texto sin guardar mientras llega un cierre cercano: se conserva para
   copiar y se bloquea la escritura. No es autoguardado. Consultar puede reemplazar
   lo local; primero conservarlo y salir con la confirmación correspondiente.
5. Editar los plazos de una tarea ya respondida. El recibo anterior conserva su
   condición, referencia, respuesta e instrucciones/plazos originales. Consultar
   los plazos conservados del envío. No habilita editar o reenviar la respuesta.
6. Cerrar manualmente con horario futuro; debe cerrar inmediatamente. Reabrir una
   tarea cuyo cutoff ya pasó sigue cerrada por horario. Desactivar el horario
   explícitamente recupera recepción manual; no modifica recibos anteriores.
7. Probar America/New_York: 08/03/2026 02:30 no existe y se rechaza; 01/11/2026 01:30
   ocurre dos veces y exige elegir GMT-4 o GMT-5. No hay elección silenciosa.
8. Probar Español/English, teclado, móvil y zona buscable. El contenido escrito
   por la institución no se traduce. En agenda distinguir límite y cierre. No se
   exponen cursos ajenos o tareas de unidades privadas.

Automatización: pnpm.cmd test:scheduling; pnpm.cmd test:submissions;
pnpm.cmd test:assignments; pnpm.cmd test:students; pnpm.cmd test:i18n.

## Verificación ejecutada

135 pruebas distintas correctas: API113 (respuestas/plazos30, identidad14,
estudiantes13, cursos16, tareas/unidades25 y acceso docente15); web14 (idiomas4,
inicio2, navegación de sesión5 y calendario3); scheduling5; disponibilidad3.
Tipos globales y compilación API/web correctos con Next16.4.1. Una migración nueva
aplicada a la instalación habitual conservando sus datos. No se afirma haber
corrido toda la batería histórica o realizado una auditoría completa.

Casos nuevos verifican entrada estricta, zonas/precisión, horas inexistentes y
repetidas (incluidos cambios de media hora), cuartos de hora, calendario local,
fronteras exactas, atraso/cierre, snapshot, idempotencia, versiones, rollback y
agenda filtrada. Una prueba real bloquea una respuesta hasta cruzar cutoff y
comprueba que la mutación rechaza el envío sin cambiar el borrador. Inicialmente
se corrigió una lectura de estadísticas cacheada y después una espera demasiado
larga que activaba el timeout legítimo: la prueba final cruza el plazo dentro de
1,5 segundos sin ampliar límites de producción. También se corrigió la posición
de use client detectada por el build; compilación final correcta.

Inspección interna en base ficticia: editor guarda segunda ocurrencia elegida,
rechaza hora inexistente y ambigua sin elección; búsqueda de zona y Escape
restablecen foco sin cerrar formulario. Estudiante guarda/envía durante margen y
recibe clasificación de atraso persistente. Cierre en vivo conserva texto pendiente
como solo lectura y deshabilita guardar/enviar. Recibo es/en, sin traducir contenido.
Escritorio1100/1366 y móvil320/390; mediciones sin desbordamiento horizontal del recibo.
Las bases de revisión aisladas se eliminaron; ningún ejemplo quedó en la
instalación habitual. Web3000 y API3001 restauradas, PostgreSQL disponible.
No se afirma cobertura de todos los navegadores, tecnologías de asistencia o
configuraciones horarias posibles. Preferencias de movimiento existentes intactas.

Auditoría de producción inicial: cinco avisos conocidos (dos críticos, tres altos).
Next16.4.0→16.4.1, body-parser2.3.0→2.4.0 y multer2.4.0→2.5.0; overrides acotados
a rangos afectados y lock actualizado. Auditoría posterior27/10: cero avisos
conocidos según el registro consultado, sin avisos silenciados. No garantiza
seguridad absoluta. Temporal0.5.1 y JSBI4.3.2 conservan sus avisos originales.

## Límites y continuidad

Una institución por instalación, curso compartido por sus grupos. No extensiones
individuales, nuevos intentos, notas, archivos o zona institucional persistida.
Agenda no representa cumplimiento personal. Estado visual estima el tiempo desde
serverNow; SQL revalida toda escritura. Cambios hechos en otra sesión necesitan
reconsulta. Mantener ICU/tzdata actualizados. La fecha de calendario legacy sigue
orientativa. Capacidad visual o Studio no concede permisos de datos.

## Cierre verificado · 30 de octubre de2026

Se retomó la revisión tras la interrupción. Corregido un caso de página antigua:
si otra sesión retiraba el horario, la consulta propia con schedule null debía
prevalecer sobre el horario viejo de la lista. Se comprobó en el navegador:
lista aún cerrada → administrador retira horario → abrir Tu respuesta permite
escribir y guardar el borrador con la configuración actual. Sin refrescar la lista
para disimular el caso. La API sigue decidiendo toda admisión.

59 pruebas repetidas hoy: plazos5, idiomas4, calendario3, identidad14, respuestas30
y disponibilidad3; tipos y build correctos. La primera disponibilidad se ejecutó
antes de que la API terminara de arrancar y falló por conexión rechazada; tras
confirmar su arranque, las tres pruebas pasaron. No contar repeticiones como
pruebas distintas nuevas ni atribuir las135 históricas al día30.

Auditoría de producción detectó un aviso moderado nuevo para qs6.16.0. Override
acotado a qs6.16.1 tras verificar su aviso oficial; lock actualizado. Auditoría
posterior: cero avisos conocidos según el registro consultado hoy. Identidad y
respuestas se repitieron tras el parche. No garantía absoluta de seguridad.

Docker volvió a fallar por socket temporal obsoleto. Carpeta run verificada dentro
de AppData/Local/Docker y movida a una copia recuperable, sin borrar volúmenes ni
cambiar configuración global. Se encontró una base de revisión interrumpida:
antes de retirarla se comprobó su código revision-aislada, todas sus cuentas
example.test y ninguna conexión activa. La nueva fixture también se cerró limpiamente.
La migración habitual no tenía cambios pendientes. No datos ficticios sembrados
en la instalación habitual. Web3000/API3001/PostgreSQL disponibles al cierre.

Recibo real con datos ficticios inspeccionado en móvil390 y escritorio1100. Captura:
C:/Users/Pc-s/.codex/outputs/auluniva/recibo-plazos-35-20261030.png.
Revisión manual del responsable sigue pendiente; no se inicia otra etapa.

## Archivos creados o modificados

Una línea por archivo con su función y tecnología. No se incluyen archivos generados
en node_modules, dist o .next, ni salidas de revisión externas al proyecto.

- `package.json` — Modificado: Comandos de pruebas y overrides de seguridad acotados. JSON / pnpm.
- `pnpm-lock.yaml` — Modificado: Fija dependencias de fechas y versiones corregidas. YAML / pnpm.
- `packages/scheduling/package.json` — Creado: Define paquete compartido y dependencia Temporal. JSON / pnpm.
- `packages/scheduling/index.js` — Creado: Valida plazos, resuelve zonas/horas y formatea estados. JavaScript ESM / Temporal / Intl.
- `packages/scheduling/index.d.ts` — Creado: Declara contrato común para web y API. TypeScript.
- `packages/scheduling/test/scheduling.test.mjs` — Creado: Comprueba conversiones, DST y fronteras temporales. Node.js test.
- `apps/api/package.json` — Modificado: Incorpora el paquete compartido de plazos. JSON / pnpm.
- `apps/api/migrations/1793102400000-assignment-schedules.js` — Creado: Añade horarios y snapshots nulos sin reinterpretar registros anteriores. JavaScript / PostgreSQL.
- `apps/api/src/modules/assignments/assignment-schedule.ts` — Creado: Proyecta plazos y comparte reglas SQL de recepción. TypeScript / NestJS / SQL.
- `apps/api/src/modules/assignments/assignment.input.ts` — Modificado: Valida el contrato de horario opcional. TypeScript / NestJS.
- `apps/api/src/modules/assignments/assignments.service.ts` — Modificado: Persiste plazos versionados y eventos atómicos. TypeScript / PostgreSQL.
- `apps/api/src/modules/assignments/submissions.service.ts` — Modificado: Revalida cierre y clasifica recibos con el reloj de la base. TypeScript / PostgreSQL.
- `apps/api/src/modules/courses/courses.service.ts` — Modificado: Selecciona próximos límites y cierres para la agenda autorizada. TypeScript / SQL.
- `apps/api/test/assignments.test.mjs` — Modificado: Comprueba el contrato ampliado de tareas. Node.js test / PostgreSQL.
- `apps/api/test/submissions.test.mjs` — Modificado: Comprueba horarios, recibos, agenda y cruce del cierre durante bloqueo. Node.js test / PostgreSQL.
- `apps/api/test/students.test.mjs` — Modificado: Comprueba el contrato de agenda sin ampliar acceso estudiantil. Node.js test / PostgreSQL.
- `apps/api/test/identity-preview.mjs` — Modificado: Prepara tareas ficticias abierta/tardía/cerrada en una base descartable. JavaScript / NestJS / PostgreSQL.
- `apps/web/package.json` — Modificado: Incorpora scheduling y Next corregido. JSON / pnpm.
- `apps/web/src/components/assignment-schedule.tsx` — Creado: Editor progresivo, selector de zona, resumen y estado temporal accesible. React / TypeScript / Temporal.
- `apps/web/src/styles/assignment-schedule.css` — Creado: Presenta plazos con controles y tokens compartidos. CSS.
- `apps/web/src/app/globals.css` — Modificado: Incluye los estilos compartidos de plazos. CSS.
- `apps/web/src/components/course-assignments.tsx` — Modificado: Permite configurar horario y muestra título antes de sus plazos. React / TypeScript.
- `apps/web/src/components/assignment-responses.tsx` — Modificado: Muestra recepción actual, conserva texto al cierre y presenta recibos. React / TypeScript.
- `apps/web/src/components/personal-home.tsx` — Modificado: Localiza próxima fecha/hora o cierre en la agenda. React / Intl.
- `apps/web/src/lib/assignment-client.ts` — Modificado: Valida y transporta horarios y recepción de tareas. TypeScript / Fetch.
- `apps/web/src/lib/submission-client.ts` — Modificado: Valida snapshots/clasificación y mapea errores de cierre. TypeScript / Fetch.
- `apps/web/src/lib/course-client.ts` — Modificado: Valida próximos instantes y zonas de agenda. TypeScript.
- `apps/web/src/i18n/es.ts` — Modificado: Añade mensajes accesibles y errores de horario en español. TypeScript.
- `apps/web/src/i18n/en.ts` — Modificado: Añade los mismos mensajes y parámetros en inglés. TypeScript.
- `apps/web/src/app/licencia/page.tsx` — Modificado: Enlaza avisos originales de Temporal y JSBI. Next.js / TSX.
- `apps/web/src/app/privacidad/page.tsx` — Modificado: Describe plazos, snapshots y clasificación realmente guardados. Next.js / TSX.
- `apps/web/src/app/terminos/page.tsx` — Modificado: Actualiza alcance real de los plazos opcionales. Next.js / TSX.
- `apps/web/public/avisos/temporal-polyfill.txt` — Creado: Conserva copia literal del aviso ISC original. Texto.
- `apps/web/public/avisos/jsbi.txt` — Creado: Conserva copia literal de la licencia Apache-2.0 original. Texto.
- `THIRD_PARTY_NOTICES.md` — Modificado: Registra procedencia, versiones y avisos de las dependencias nuevas. Markdown.
- `README.md` — Modificado: Expone el estado actual y enlaza la entrega35. Markdown.
- `STYLE_NAME.md` — Modificado: Registra Apertura viva2.49 y tratamiento visual de los plazos. Markdown.
- `docs/architecture.md` — Modificado: Explica contrato compartido, autoridad temporal y persistencia. Markdown.
- `docs/assignments.md` — Modificado: Documenta horario opcional y compatibilidad de edición. Markdown.
- `docs/submissions.md` — Modificado: Documenta fronteras, snapshots y recibos temporales. Markdown.
- `docs/permissions.md` — Modificado: Mantiene permisos por curso sin autoridad visual implícita. Markdown.
- `docs/teaching-access.md` — Modificado: Explica quién configura y revisa plazos/recibos. Markdown.
- `docs/students.md` — Modificado: Explica recepción y plazos en el aula estudiantil. Markdown.
- `docs/security.md` — Modificado: Registra autoridad SQL, pruebas y parches de dependencias. Markdown.
- `docs/licensing.md` — Modificado: Documenta licencias preservadas de Temporal y JSBI. Markdown.
- `docs/i18n.md` — Modificado: Documenta formato por idioma y zona explícita. Markdown.
- `docs/roadmap.md` — Modificado: Actualiza pendientes sin iniciar otra etapa. Markdown.
- `docs/testing.md` — Modificado: Enlaza pruebas temporales y guía de revisión posterior. Markdown.
- `docs/files.md` — Modificado: Enlaza este inventario de la entrega. Markdown.
- `docs/development-journal.md` — Modificado: Registra decisiones, fallos resueltos, resultados y límites. Markdown.
- `docs/decisions/0038-assignment-schedules.md` — Creado: Justifica política temporal, dependencia y compatibilidad. Markdown.
- `docs/deliveries/35-assignment-schedules.md` — Creado: Reúne alcance, pruebas posteriores e inventario de archivos. Markdown.
