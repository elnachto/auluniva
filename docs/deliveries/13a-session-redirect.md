# Login al caducar — corrección 13a

11 de octubre de 2026. Corrección de navegación pedida por el responsable;
no inicia otra etapa académica ni altera el diseño Apertura viva.

## Qué cambia

Las páginas privadas llevan al login si no hay sesión, vence expiresAt o una
operación confirma 401. Se retira su contenido/formulario. Tras entrar vuelve
a la página solicitada. Inicio directo a /acceso conserva destino /administracion.
403, red/timeout/503 y credenciales incorrectas no fuerzan nueva navegación.
Solo conserva ruta conocida; no campos sin guardar, datos de cuenta o tokens.
Sin cambios de servidor, permisos, duración de sesión, dependencias o migraciones.

## Cómo probar

En ventana privada abre http://127.0.0.1:3000/administracion/asignaturas: debe ir
al formulario de /acceso automáticamente. Entra con una cuenta autorizada;
debe volver a Asignaturas. El mismo flujo funciona para las otras rutas privadas.
No hace falta esperar ocho horas ni alterar la base habitual para revisar esto.

    pnpm.cmd test:session-navigation
    pnpm.cmd test:i18n
    pnpm.cmd --filter @auluniva/web typecheck

La caducidad mientras se está dentro se verificó con sesión ficticia de 12 segundos;
puede revisarse de nuevo usando un entorno aislado, sin acortar sesiones reales.

## Validación ejecutada

11 pruebas distintas aprobadas: navegación 4, i18n 4 y disponibilidad 3 esperada
available. Tipos web y compilación de producción Next correctos. No se repitieron
suites del servidor, que permanece sin cambios.

Browser localhost/API3009 aislados: entrar a Asignaturas sin sesión llevó a
/acceso?returnTo=%2Fadministracion%2Fasignaturas; iniciar con cuenta ficticia volvió
al catálogo. Se acortaron solo sesiones ficticias de la única base temporal,
verificando nombre auluniva*test*… y código revision-aislada antes del cambio.
Recargar aún vigente y esperar expiración produjo redirección sin interacción.
Después se entró otra vez, abrió edición y venció la sesión ficticia en servidor:
Guardar recibió 401, desmontó formulario y llevó al mismo login. Consola sin errores.

Captura revisada: C:/Users/Pc-s/.codex/outputs/auluniva/acceso-caducado.png.
No se revisó visualmente cada cliente, 403/503 o móvil en esta corrección;
la diferenciación de estados/destinos se prueba automáticamente. No se guarda
borrador para recuperación. Protección de API sigue vigente sin JavaScript.

Temporal cerrada por terminar (37688), web20805 detenida. Desarrollo habitual
restaurado sesión2889. Su primera carga coincidió con arranque API y mostró
indisponibilidad; tras estar lista se recargó y quedó el formulario correcto.
Pestaña15 marcada entrega; destino Asignaturas conservado. Sin cambios de cuenta
habitual, .env, configuración global, volumen o datos académicos. Revisar antes de
continuar con el siguiente incremento.

## Archivos y tecnología

20 archivos nuevos o modificados; una línea por función.

| Archivo                                                                                                  | Función                                                                                        | Tecnología           |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------- |
| [apps/web/src/lib/session-navigation.ts](../../apps/web/src/lib/session-navigation.ts)                   | Centraliza aviso 401 y validación del destino privado de retorno.                              | TypeScript           |
| [apps/web/src/components/institutional-shell.tsx](../../apps/web/src/components/institutional-shell.tsx) | Redirige por caducidad/sesión ausente y retira contenido privado durante consulta/redirección. | Next.js / React      |
| [apps/web/src/components/account-access.tsx](../../apps/web/src/components/account-access.tsx)           | Regresa al destino privado validado después de entrar.                                         | Next.js / React      |
| [apps/web/src/app/acceso/page.tsx](../../apps/web/src/app/acceso/page.tsx)                               | Lee y valida returnTo desde los parámetros de la página.                                       | Next.js / TypeScript |
| [apps/web/src/lib/identity-client.ts](../../apps/web/src/lib/identity-client.ts)                         | Notifica 401 de consulta de sesión, conservando el tratamiento de credenciales incorrectas.    | TypeScript / Fetch   |
| [apps/web/src/lib/appearance-client.ts](../../apps/web/src/lib/appearance-client.ts)                     | Notifica pérdida confirmada de sesión desde apariencia privada.                                | TypeScript / Fetch   |
| [apps/web/src/lib/course-client.ts](../../apps/web/src/lib/course-client.ts)                             | Notifica 401 de cursos y vista estudiante.                                                     | TypeScript / Fetch   |
| [apps/web/src/lib/organization-client.ts](../../apps/web/src/lib/organization-client.ts)                 | Notifica 401 de operaciones de áreas.                                                          | TypeScript / Fetch   |
| [apps/web/src/lib/responsibilities-client.ts](../../apps/web/src/lib/responsibilities-client.ts)         | Notifica 401 de responsables sin convertir 403 en caducidad.                                   | TypeScript / Fetch   |
| [apps/web/src/lib/teachers-client.ts](../../apps/web/src/lib/teachers-client.ts)                         | Notifica 401 del directorio docente.                                                           | TypeScript / Fetch   |
| [apps/web/src/lib/subjects-client.ts](../../apps/web/src/lib/subjects-client.ts)                         | Notifica 401 del catálogo para cerrar contenido y llevar al login.                             | TypeScript / Fetch   |
| [apps/web/test/session-navigation.test.mjs](../../apps/web/test/session-navigation.test.mjs)             | Comprueba retorno seguro, estados HTTP y abortos sin confundirlos.                             | Node test            |
| [apps/web/package.json](../../apps/web/package.json)                                                     | Expone test:session-navigation de la aplicación web.                                           | JSON / pnpm          |
| [package.json](../../package.json)                                                                       | Permite ejecutar la nueva prueba desde la raíz.                                                | JSON / pnpm          |
| [README.md](../../README.md)                                                                             | Enlaza la corrección y su comando de prueba.                                                   | Markdown             |
| [docs/architecture.md](../../docs/architecture.md)                                                       | Documenta el flujo central y el retorno sin guardar borradores.                                | Markdown             |
| [docs/security.md](../../docs/security.md)                                                               | Aclara validación de destinos y límites de la redirección.                                     | Markdown             |
| [docs/testing.md](../../docs/testing.md)                                                                 | Registra instrucciones de prueba de acceso y retorno.                                          | Markdown             |
| [docs/development-journal.md](../../docs/development-journal.md)                                         | Conserva resultados ejecutados y restauración del entorno habitual.                            | Markdown             |
| [docs/deliveries/13a-session-redirect.md](../../docs/deliveries/13a-session-redirect.md)                 | Entrega instrucciones, verificación y una línea por archivo con tecnología.                    | Markdown             |
