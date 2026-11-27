# Entrega 46: contraseñas y recuperación de acceso

Rama `ronda2/admin` (Claude). 27 de noviembre de 2026.

## Qué hace

- **Cambiar mi contraseña** en `/cuenta`, para cualquier persona con sesión. Pide la
  contraseña actual, la nueva (15 a 128 caracteres) y su confirmación. Conserva la
  sesión en uso, cierra las demás y anula los enlaces de restablecimiento pendientes.
  Se llega pulsando el nombre en el encabezado o en el menú móvil.
- **Restablecer acceso** desde Estudiantes (diálogo «Cuenta y acceso») y Docentes
  (fila de la cuenta), solo para cuentas activas y ya activadas. Genera un enlace con
  botón de copiar, de un solo uso y 72 horas. Crear otro anula el anterior.
- Al usar el enlace en `/restablecer-acceso` se fija la contraseña nueva y se cierran
  todas las sesiones de esa cuenta.
- Suspender la cuenta, retirar el acceso docente o desactivar el perfil anula los
  enlaces pendientes; reactivar no los recupera.
- **Auditoría:** `auluniva.password_resets` guarda quién generó cada enlace
  (`created_by`), cuándo, hasta cuándo valía y si se usó o se anuló. Solo guarda el
  hash del token. La aplicación no puede borrar filas ni cambiar el autor.
- **Límite de intentos:** 10 por cuenta o por enlace y 20 por dirección cada diez
  minutos, tanto al cambiar como al consumir un enlace.
- El rol de la aplicación sigue sin poder actualizar `users`: las dos operaciones
  pasan por funciones `SECURITY DEFINER`. El login vuelve a comprobar el hash dentro
  de la transacción, para que una contraseña antigua no abra sesión a la vez que se
  cambia.

## Cómo probarlo

Aplicar la migración (`pnpm db:migrate`).

1. Como administración: Estudiantes → «Cuenta y acceso» de una cuenta activada →
   «Restablecer acceso» → copiar el enlace y abrirlo en una ventana privada.
2. Fijar la contraseña, entrar con ella y comprobar que el enlace ya no sirve.
3. Pulsar el nombre en el encabezado, cambiar la contraseña con otra sesión abierta
   y comprobar que esa otra sesión se cierra.
4. En Docentes, repetir con una cuenta activada; una pendiente no ofrece el botón.
5. `pnpm test:passwords`.

## Resultados

- `test:passwords`: API 8/8 con PostgreSQL temporal (incluye 401, 403 por rol y por
  origen, 404, 409, 429 y que nada cambie en los rechazos) y web 6/6.
- Resto de suites con PostgreSQL y sin él: correctas, salvo las dos de abajo. Web
  90/90, appearance 30/30, scheduling 5/5, repositorio 15/15. Typecheck y lint
  correctos.
- `test:integration`: 10/11. Calificar un ensayo sigue respondiendo 503 (entrega 43).
- `swagger-http.test.mjs` (de main) falla en este equipo: pide la documentación
  antes de que la API escuche. Una copia temporal que espera un segundo pasó. No se
  modificó. Hace que `pnpm test:unit` falle aquí; en CI no se ha comprobado.
- Navegador con datos demo: en Chrome, enlace desde Estudiantes, restablecimiento,
  entrada y cambio de contraseña (la cuenta demo quedó con su clave sembrada). En
  Chrome headless a 375 px sin desbordamiento: `/cuenta`, Docentes, Estudiantes y
  `/restablecer-acceso`; Docentes también a 1280 px. No se probó en inglés.

## Limitaciones

- Las cuentas de responsables de área pueden cambiar su contraseña, pero no hay
  «Restablecer acceso» para ellas en la aplicación.
- No se envían correos y la auditoría de enlaces no se muestra en pantalla.
- Generar enlaces no tiene límite propio (solo lo hace la administración).
- En el menú móvil «Inicio» y «Cursos» se solapan a 375 px; queda para Gemini.
- Un docente creado sin área no puede editarse con `PATCH teachers/:id` (limitación
  anterior); su acceso sí puede retirarse desde la cuenta.
- La colección Postman no incluye las rutas nuevas.

## Seguimiento: permisos y tareas posteriores

- Calificar un ensayo ya no responde 503 (`$6::int` y `$7::int` en
  `quizzes.service.ts`). `test:integration`: 11/11.
- `/cuenta` tiene título propio en la pestaña, comprobado en Chrome headless
  navegando desde el nombre.
- `swagger-http.test.mjs` espera a que la API escuche. Cinco ejecuciones seguidas
  correctas y `pnpm test:unit` completo en este equipo.
- `TRUST_PROXY` (apagado por defecto) toma la dirección que añade un único proxy.
  Activado en `compose.vps.yaml`; ver la guía de despliegue. `pnpm test:proxy` 4/4:
  sin la variable la cabecera se ignora y falsearla no evita el límite.
- `pnpm admin:reset-password` recupera una cuenta por consola, revoca sus sesiones y
  enlaces pendientes y oculta la contraseña. Ver el manual, «Si la administración
  pierde el acceso». `pnpm test:admin-reset` 4/4.

Resultados finales: 306 pruebas con PostgreSQL sin fallos, `pnpm test:unit`
correcto, typecheck y lint correctos.

El comando se comprobó en local con `pnpm` contra la base propia usando un correo
inexistente (sin cambios), y con `docker run` sobre la imagen
`auluniva-prod-migrate` ya existente, montando el script y `dist` actuales, contra
una base temporal. **No se ejecutó** `docker compose run` ni se reconstruyó la
imagen, para no tocar la pila local. La ocultación se probó con una terminal
simulada, no en una real.

No se probó con un Caddy real: la confianza en su `X-Forwarded-For` se basa en su
comportamiento documentado. `manual-instalacion.pdf` no se regeneró.

## Archivos

- apps/api/migrations/1796200200000-password-management.js: SQL: auditoría de enlaces y funciones de cambio y restablecimiento.
- apps/api/src/modules/identity/password.service.ts: NestJS: cambio propio y consumo del enlace.
- apps/api/src/modules/identity/password.input.ts: TypeScript: validación de los cuerpos.
- apps/api/src/modules/identity/password-reset.persistence.ts: TypeScript/pg: emitir y anular enlaces.
- apps/api/src/modules/identity/identity.controller.ts: NestJS: rutas `password` y `password-reset`.
- apps/api/src/modules/identity/identity.module.ts: NestJS: registra el servicio.
- apps/api/src/modules/identity/identity.service.ts: TypeScript: límites y comprobación del hash al entrar.
- apps/api/src/modules/students/students.controller.ts, students.service.ts: NestJS: restablecer estudiante y anular al suspender.
- apps/api/src/modules/teaching/teaching.controller.ts, teaching.service.ts: NestJS: restablecer docente y anular al retirar acceso.
- apps/api/src/modules/teachers/teachers.service.ts: TypeScript: anular al desactivar el perfil.
- apps/api/test/passwords.test.mjs: node:test/PostgreSQL/HTTP: flujos, límites y accesos negados.
- apps/web/src/app/cuenta/page.tsx, layout.tsx: Next.js: página de la cuenta.
- apps/web/src/app/restablecer-acceso/page.tsx: Next.js: página pública del enlace.
- apps/web/src/components/account-password.tsx: React: formulario de cambio.
- apps/web/src/components/reset-password.tsx: React: formulario del enlace.
- apps/web/src/components/password-fields.tsx: React: contraseña nueva y confirmación.
- apps/web/src/components/access-reset.tsx: React: botón y enlace de restablecimiento.
- apps/web/src/components/student-directory.tsx, teacher-account-row.tsx: React: ofrecen restablecer.
- apps/web/src/components/invitation-link.tsx: React: enlace de tipo restablecimiento.
- apps/web/src/components/institutional-shell.tsx: React: el nombre enlaza a la cuenta.
- apps/web/src/components/session-provider.tsx, lib/shell-session.ts, lib/session-navigation.ts: TypeScript: `/cuenta` carga sesión y admite cualquier rol.
- apps/web/src/lib/password-client.ts: TypeScript/fetch: llamadas y errores.
- apps/web/src/i18n/features/admin.es.ts, admin.en.ts: catálogos es/en.
- apps/web/src/styles/administration.css: CSS: formulario, enlace y nombre.
- apps/web/test/passwords.test.mjs: node:test: rutas, roles, cliente y textos.
- apps/api/package.json, apps/web/package.json, package.json: JSON/pnpm: `test:passwords`.
- scripts/test-unit.mjs: JavaScript: clasifica las suites de integración y contraseñas.
- docs/security.md, docs/development-journal.md, docs/deliveries/46-cuentas-acceso.md: Markdown.
- apps/api/src/modules/quizzes/quizzes.service.ts: TypeScript/SQL: tipos al calificar ensayos.
- apps/api/src/main.ts, config/environment.ts: NestJS: `TRUST_PROXY`.
- apps/api/.env.production.example, compose.vps.yaml: dotenv/Compose: valor por entorno.
- apps/api/test/proxy-trust.test.mjs: node:test: dirección usada con y sin la variable.
- apps/api/test/swagger-http.test.mjs: node:test: espera de arranque.
- apps/api/scripts/reset-password.mjs: Node/pg: comando de recuperación.
- apps/api/test/admin-reset.test.mjs: node:test/PostgreSQL: comando, rechazos y ocultación.
- tests/repo/deployment.test.mjs: node:test: la variable solo en el VPS.
- docs/entrega/despliegue-auluniva-org.md, manual-instalacion.md: Markdown: proxy y recuperación.
