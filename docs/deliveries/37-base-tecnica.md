# Ronda 0: base técnica

Estado: implementación parcial preparada; ronda abierta. No entregar como terminada.
Rama: ronda0/base. Sin commits nuevos por bloqueo de escritura de .git/index.lock.

## Cambios preparados

- SessionProvider global: consulta compartida, deduplicación de solicitudes simultáneas,
  revalidación silenciosa por focus/visibilitychange cada 60 segundos como máximo.
  Conserva datos ante errores temporales y bloquea respuestas anteriores al salir
  o cambiar de cuenta. No almacena tokens ni datos de sesión en localStorage.
- AccountAccess y cinco consumidores propios usan el contexto. Se retiraron sus
  reconsultas por foco y los reinicios de sesión al cargar datos de cursos.
  readAccountSession queda como adaptador cacheado para el shell reservado.
- El formulario de cursos conserva el borrador durante la carga; el patrón del
  código escapa el guion y compila con el modo v del navegador.
- Los 1029 textos existentes de cada idioma se repartieron en seis archivos de
  features por idioma; es.ts/en.ts solo los componen. Se añadieron las ocho zonas
  vacías solicitadas, en ambos idiomas. Una prueba conserva claves y valores
  originales mediante su huella SHA-256 y comprueba que no haya duplicados.
- GradeSource ofrece items/entries por curso; las tareas lo implementan con notas
  vigentes, nulos para ausencia y permisos de revisión para el grupo. El estudiante
  solo recibe sus entradas y las actividades publicadas junto con su unidad.
- AgendaSource ofrece próximas fechas del estudiante autenticado, por matrículas
  vigentes y publicación combinada. Conserva fechas antiguas sin inventar horas.
  Usa sesión revalidada dentro de una transacción y bloqueo institucional compartido.
- El módulo de tareas exporta ambos contratos mediante símbolos de inyección. No
  hay endpoints nuevos ni migraciones. Las vistas futuras pueden consumirlos.
- Se prepararon configuración de Prettier/ESLint y scripts. Falta instalar sus
  versiones declaradas, actualizar pnpm-lock.yaml y ejecutar lint. El reformateo
  global debe conservar su commit aislado; no se ejecutó mientras Git está bloqueado.

## Preparación del entorno

Los cuatro archivos ignorados se copiaron desde ../Auluniva. apps/api/.env usa
PORT=3101 y WEB_ORIGIN=http://127.0.0.1:3100; apps/web/.env.local usa
API_INTERNAL_URL=http://127.0.0.1:3101. Las dos URLs de base apuntan a auluniva_gpt.
No se incluyen secretos en esta entrega.

El script db:prepare:gpt comprueba el nombre aislado y el rol auluniva_app sin
superusuario, CREATEDB, CREATEROLE o REPLICATION. Reutiliza ese rol existente, crea
únicamente auluniva_gpt si falta, concede CONNECT y aplica las migraciones. Rechaza
una base aislada existente con otro propietario. No cambia contraseñas o roles
existentes ni elimina bases, volúmenes o datos de auluniva.

pnpm install falló: primero ENOTFOUND al obtener Node, después EPERM al enlazar
el almacén y falta de paquetes en el almacén offline propio. Se utilizaron copias
físicas locales de dependencias ya instaladas para comprobar tipos y pruebas.
Esto no equivale a una instalación reproducible completada.

## Desbordamiento: diagnóstico y ajuste pendiente de comprobar

Se inspeccionó la portada original de 3000 sin modificarla ni detener sus servicios.
A 800 px, documentElement.clientWidth fue 785 y scrollWidth 807. La caja de
sculpture-loop alcanzó x=801.45: la altura mínima de 29rem de hero-composition
mantenía una pieza girada demasiado alta para la columna estrecha. A 375 px se
midieron 360/360 y a 1440 px, 1425/1425. Se restauró el viewport del navegador.

El ajuste en el clon reduce la altura mínima de ese contenedor a 21rem, manteniendo
45vw y el máximo de 39rem, así como las reglas móviles existentes. No añade
overflow:hidden ni recorte global. Falta repetir las mediciones sobre el cambio:
3100 arrancó, pero los dos navegadores devolvieron ERR_CONNECTION_TIMED_OUT por
el aislamiento del entorno. No se afirma que el ajuste esté validado visualmente.

## Coordinación escrita para Claude y Gemini

institutional-shell.tsx conserva consultas a readAccountSession y estado local. No
se editó por la prohibición de tocar esa zona. El adaptador ahora reutiliza el
almacén compartido, de modo que esas llamadas no son consultas HTTP independientes.
Para completar la migración a contexto, sustituir su lectura/effect de sesión por
useSession; derivar checking del loading inicial; mantener los redirects por rol,
la navegación y el evento de sesión expirada. Una revalidación no debe volver a
checking ni desmontar children. Coordinar ese cambio con el sistema visual de Gemini.

El formato global también necesita coordinarse con las zonas protegidas. No se
reformatearon mecánicamente sus componentes, docs/design ni componentes/apertura.
Después del commit global de formato, dividir los componentes propios que superen
250 líneas con el formato expandido. Se separaron las declaraciones múltiples de
useState en los seis componentes modificados. Esta fase de división sigue pendiente.

## Verificación ejecutada

- node --test test/\*.test.mjs desde apps/web: 32 aprobadas.
- Pruebas compartidas de appearance/scheduling: 35 aprobadas.
- tsc -p apps/web/tsconfig.json --noEmit: correcto.
- tsc -p apps/api/tsconfig.json --noEmit: correcto.
- Compilación TypeScript de la API: correcta. API 3101 arrancada con Nest y
  registro de ambas fuentes resuelto; disponibilidad de base sin validar.
- La primera ejecución web desde la raíz falló porque una prueba hija resolvía
  src/lib relativo al cwd. Se repitió desde apps/web y las 32 pasaron.
- node --test test/submissions.test.mjs desde apps/api: no validada; 35 casos
  cancelados al fallar before con EACCES en PostgreSQL 127.0.0.1:5433.
  Incluye tres casos nuevos de contratos, aislamiento, permisos y revocación.
- db:prepare:gpt: bloqueado con EACCES, sin base creada ni migraciones aplicadas.
- Docker: Access is denied en dockerDesktopLinuxEngine.
- Git: Permission denied al crear .git/index.lock. Sin commits ni hashes nuevos.
- pnpm typecheck y lint con instalación normal: pendientes. Las comprobaciones de
  tipos anteriores se ejecutaron directamente con el compilador recuperado.

## Cómo completar y probar

1. Reabrir la sesión con escritura en .git y acceso a red, PostgreSQL local y Docker.
   La autorización del responsable ya se obtuvo; falta que cambie el perfil técnico.
2. Desde esta carpeta ejecutar pnpm install y pnpm db:prepare:gpt. El segundo
   comando prepara exclusivamente auluniva_gpt; no ejecutar compose down -v.
3. Ejecutar pnpm typecheck, pnpm lint y pnpm test:base. Ejecutar también
   pnpm test:submissions para las pruebas de base de datos aisladas.
4. Coordinar el shell y el commit de formato con Claude. Crear el commit aislado
   style: formato con prettier antes de los commits funcionales, conservando las
   modificaciones funcionales actuales por separado. No mezclar ambos cambios.
5. Si no están ya arrancadas, levantar API: pnpm --filter @auluniva/api dev. Levantar web:
   pnpm --filter @auluniva/web exec next dev --hostname 127.0.0.1 --port 3100.
6. Configurar cuentas ficticias en la base aislada y entrar en /administracion y
   /aula, cada una con el rol adecuado. En Network filtrar identity/session y
   recargar: como máximo una petición por carga. Alternar pestañas antes de 60s:
   ninguna petición extra ni desmontaje. Tras 60s: una consulta silenciosa.
7. Simular fallo temporal de red al revalidar: contenido conservado. Cerrar sesión:
   no debe reaparecer autoridad por una solicitud pendiente. Probar expiración.
8. En Cursos, escribir durante una recarga del catálogo y alternar pestañas:
   nombre/código/descripción deben conservarse. sis-112 debe ser válido sin
   avisos de pattern en la consola. Verificar rechazo de espacios y barra.
9. Revisar landing a 375, 800 y 1440 px, durante scroll y con movimiento reducido;
   documentElement.scrollWidth no debe superar clientWidth. Revisar es/en y teclado
   en las páginas modificadas. No dar esta revisión por ejecutada en el clon.
10. Tras todos los checks, commits convencionales y resumen de hashes. No merge a
    main ni push. Esperar el aviso de integración de Claude antes de ronda1.

## Inventario por archivo

- .prettierignore: Prettier: exclusiones de binarios, dependencias y archivos generados.
- .prettierrc.json: JSON/Prettier: reglas de formato del repositorio.
- apps/api/scripts/prepare-gpt-database.mjs: JavaScript/PostgreSQL: preparación segura de auluniva_gpt.
- apps/api/src/contracts/agenda-source.ts: TypeScript: contrato de próximas fechas del estudiante autenticado.
- apps/api/src/contracts/grade-source.ts: TypeScript: contrato de actividades y entradas de notas por curso.
- apps/api/src/modules/assignments/assignment-agenda.source.ts: NestJS/PostgreSQL: fechas de tareas con sesión y matrícula vigentes.
- apps/api/src/modules/assignments/assignment-grades.source.ts: NestJS/PostgreSQL: notas actuales por curso y visibilidad autorizada.
- apps/api/src/modules/assignments/assignments.module.ts: NestJS: registro y exportación de ambas fuentes mediante símbolos.
- apps/api/test/submissions.test.mjs: node:test/PostgreSQL: tres casos nuevos de contratos, permisos y publicación.
- apps/web/src/app/layout.tsx: Next.js/React: montaje único de SessionProvider.
- apps/web/src/components/academic-organization.tsx: React/TypeScript: consumo de sesión por contexto y retiro de reconsultas destructivas por foco.
- apps/web/src/components/academic-planner.tsx: React/TypeScript: consumo de sesión por contexto y retiro de reconsultas destructivas por foco.
- apps/web/src/components/account-access.tsx: React/TypeScript: consumo de sesión por contexto y retiro de reconsultas destructivas por foco.
- apps/web/src/components/course-catalog.tsx: React/TypeScript: consumo de sesión por contexto y retiro de reconsultas destructivas por foco.
- apps/web/src/components/course-detail.tsx: React/TypeScript: consumo de sesión por contexto y retiro de reconsultas destructivas por foco.
- apps/web/src/components/session-provider.tsx: React: contexto compartido, revalidación silenciosa y expiración.
- apps/web/src/components/subject-catalog.tsx: React/TypeScript: consumo de sesión por contexto y retiro de reconsultas destructivas por foco.
- apps/web/src/i18n/en.ts: TypeScript/i18n: composición tipada de los archivos de features.
- apps/web/src/i18n/es.ts: TypeScript/i18n: composición tipada de los archivos de features.
- apps/web/src/i18n/features/academico.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/academico.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/admin.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/admin.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/archivos.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/archivos.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/aula.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/aula.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/calendario.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/calendario.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/calificaciones.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/calificaciones.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/comun.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/comun.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/cuestionarios.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/cuestionarios.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/estudiante.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/estudiante.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/estudiantes.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/estudiantes.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/foros.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/foros.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/gestion.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/gestion.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/inicio.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/inicio.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/notas.en.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/i18n/features/notas.es.ts: TypeScript/i18n: mensajes de la zona e idioma indicados; reserva vacía cuando corresponde.
- apps/web/src/lib/course-code.ts: TypeScript: patrón de código válido en modo v.
- apps/web/src/lib/identity-client.ts: TypeScript/fetch: lectura de sesión centralizada e invalidación al entrar/salir.
- apps/web/src/lib/session-store.ts: TypeScript: caché de sesión, deduplicación, límite temporal e invalidación.
- apps/web/src/styles/presentation.css: CSS: ajuste de proporción de la composición decorativa en anchos intermedios.
- apps/web/test/course-code.test.mjs: node:test: aceptación y rechazo de códigos con RegExp en modo v.
- apps/web/test/i18n-features.test.mjs: node:test: fidelidad de textos, ausencia de duplicados y zonas disponibles en ambos idiomas.
- apps/web/test/session-store.test.mjs: node:test: concurrencia, revalidación, fallos temporales y cambio de cuenta.
- docs/deliveries/37-base-tecnica.md: Markdown: estado, guía de pruebas, coordinación e inventario.
- docs/development-journal.md: Markdown: resultados, intentos y bloqueos reales de la ronda.
- docs/i18n.md: Markdown: organización por features y guía para añadir textos.
- eslint.config.mjs: JavaScript/ESLint: análisis de JS, TypeScript y TSX.
- package.json: JSON/pnpm: scripts de formato, lint, pruebas y preparación de base; dependencias de herramientas.
- .env: dotenv, configuración PostgreSQL copiada, ignorada por Git; sin secretos documentados.
- apps/api/.env: dotenv, API 3101, origen 3100 y URL de base aislada; sin secretos documentados.
- apps/api/.env.migration: dotenv, URL del propietario de la base aislada; sin secretos documentados.
- apps/web/.env.local: dotenv, proxy interno dirigido a API 3101; sin secretos documentados.
