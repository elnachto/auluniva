# Ronda 7: repositorio y publicación preparada

Base main `28f5a51`; rama `ronda7/repo`. El entorno del asistente no escribe Git ni dispone de Docker/red para instalar dependencias. Nachus integró main y añadió `@nestjs/swagger` con `pnpm --filter @auluniva/api add @nestjs/swagger`. No se ejecutó publicación ni se cambió ninguna pantalla.

## 1. Presentación

README reemplazado por una presentación en español, capturas existentes, comparación de alcance con Moodle, roles, arquitectura, arranque, pruebas, seguridad, créditos y resumen en inglés. La demo se enlaza como publicación preparada, sin afirmar disponibilidad. La captura administrativa incluida muestra errores de carga: se conserva como evidencia y se advierte en el README; debe renovarse antes de una presentación visual final.

Prueba: abrir README en GitHub o visor Markdown, recorrer las imágenes y enlaces. La comprobación automática de rutas locales se ejecuta desde `tests/repo/delivery.test.mjs`.

```bash
git add README.md docs/deliveries/44-repositorio.md
git commit -m "docs: presentar Auluniva para evaluación y publicación"
```

## 2. Historial

Se trasladaron los 25 650 caracteres del README anterior mediante una partición verificada sin pérdida, reordenando incrementos de mayor a menor. La referencia técnica original se conserva al final. El SHA-256 original y el commit de origen quedan en CHANGELOG. Los enlaces Markdown relativos se rebajaron un nivel por el traslado; los comandos históricos conservan su contexto de ejecución desde la raíz. No se confunden las limitaciones históricas con el producto actual.

Prueba: revisar incrementos 36 a 8 y la referencia original; comparar con `git show 28f5a51:README.md` si se desea revisar el traslado.

```bash
git add docs/CHANGELOG.md
git commit -m "docs: conservar historial de incrementos en changelog"
```

## 3. Postman

Colección v2.1 de 73 solicitudes por módulo, con variables de origen, IDs y versiones. Cuerpos tomados de contratos/servicios reales; binarios sin multipart. El cookie jar conserva la sesión; el script de login copia la cookie para inspección, sin introducirla de nuevo como encabezado duplicado. CSRF real: Origin y X-Auluniva-Client; no se inventa token. Los lotes usan dryRun y los cambios definitivos se identifican en las descripciones.

Prueba: importar la colección, iniciar sesión de demo, leer sesión y cursos; copiar IDs/versiones actuales y probar un recorrido del rol elegido. Las rutas se contrastan con AST de controladores, y trece cuerpos principales con los validadores compilados. Los requests no se ejecutaron contra PostgreSQL en esta sesión.

```bash
git add docs/entrega/auluniva.postman_collection.json docs/entrega/api.md tests/repo/delivery.test.mjs
git commit -m "docs: añadir colección Postman verificada y guía de API"
```

## 4. Swagger

`/api/docs` y OpenAPI JSON/YAML bajo esa ruta, etiquetas por módulo, cookie en métodos privados y ejemplos de cuerpos principales. Rutas públicas no se marcan como autenticadas. La web reenvía `/api/docs` al API para conservar el mismo origen en Probar; no se relajó CSRF/CORS. `SWAGGER_ENABLED` acepta true/false, activo por defecto fuera de producción y apagado en producción salvo true explícito. Compose propaga la variable.

Prueba: compilar API y ejecutar `test/swagger.test.mjs`; construir el documento real no consulta PostgreSQL. Con la aplicación viva, abrir la ruta desde el origen web, iniciar sesión y probar una consulta. Desactivar la variable y reiniciar: documentación no montada. Este último recorrido HTTP queda pendiente.

```bash
git add apps/api/package.json pnpm-lock.yaml apps/api/src/main.ts apps/api/src/config/environment.ts apps/api/src/modules/*/*.controller.ts apps/api/test/swagger.test.mjs apps/api/test/swagger-http.test.mjs apps/api/.env.example apps/api/.env.production.example .env.production.example apps/web/next.config.ts compose.prod.yaml
git commit -m "feat(api): documentar endpoints con Swagger configurable"
```

## 5. Limpieza y seguridad

Inspección de los 709 archivos versionados de la base: ningún `.env` real, almacenamiento, volumen, node_modules, credencial de túnel ni `.ucb26-transfer/` versionado. Búsqueda de patrones comunes de claves privadas y tokens de proveedores: sin hallazgos. No equivale a una auditoría criptográfica ni a revisar todos los objetos históricos de Git.

Existen credenciales públicas de demo documentadas y contraseñas sintéticas de pruebas automatizadas. Los ejemplos locales actuales pasan de contraseñas fijas a CHANGE_ME, coordinadas en las plantillas y el manual Markdown. El historial y los PDF existentes son evidencia de versiones anteriores y pueden conservar ejemplos locales públicos; no se borró historia ni se rotaron credenciales reales. No se detectaron contraseñas de producción versionadas en esta inspección.

`.gitignore` elimina las entradas repetidas de `.ucb26-transfer/` y protege almacenamiento en cualquier carpeta, volúmenes locales, copias, temporales, claves y `.cloudflared`. `.dockerignore` excluye esas mismas rutas del contexto de construcción. `git check-ignore` verificó diez rutas representativas, incluidos los tres entornos reales.

```bash
git add .gitignore .dockerignore .env.example apps/api/.env.migration.example docs/entrega/manual-instalacion.md
git commit -m "chore: excluir datos locales y retirar claves de ejemplo fijas"
```

## 6. Publicación preparada

Caddy sirve el dominio y conserva `/api/*`; Compose VPS es una ampliación del de producción. Script Ubuntu sin comentarios de código: instala Docker si falta, clona, genera entorno privado cuando no existe, arranca, migra y siembra. Documentación separada describe cada operación y alternativa de túnel con nombre desde PC. No se ejecutó el script ni se crearon registros DNS, túneles o servicios externos.

La configuración HTTPS ya soporta auluniva.org y cookies \_\_Host- seguras sin depender del proxy. Pruebas nuevas comprueban origen permitido, orígenes/encabezados rechazados y atributos de cookie. No se cambió la lógica de identidad. Volver a sembrar no se presenta como borrado: se explica la conservación de cambios y la alternativa de proyecto Compose nuevo sin eliminar volúmenes anteriores.

Prueba: `bash -n deploy/vps-setup.sh`; luego, en un host con Docker, validar Compose y Caddy con los comandos de la guía antes del arranque. Comprobar HTTPS, salud, sesión/cierre y permisos desde el dominio. Validaciones Docker, certificados y navegador pendientes de ejecución externa.

```bash
git add deploy/Caddyfile deploy/vps-setup.sh compose.vps.yaml docs/entrega/despliegue-auluniva-org.md tests/repo/deployment.test.mjs
git commit -m "feat(deploy): preparar demo con Caddy y Cloudflare"
```

## Validación de cierre

Ejecutados: pnpm lint, pnpm typecheck y compilación API, correctos. Diez pruebas nuevas aprobadas (documento OpenAPI real, configuración, HTTPS/cookie/CSRF, rutas y trece cuerpos de Postman, enlaces, YAML Compose y exclusiones Git). Una prueba HTTP omitida porque el entorno rechazó TCP local con EACCES; debe ejecutarse fuera del aislamiento. La comprobación con bash -n queda pendiente: Git Bash no pudo iniciar en esta sesión (código -1073741502). Docker Compose/Caddy, TLS, instalación Ubuntu y túnel no ejecutados. Revisadas visualmente las ocho capturas existentes; no se generaron imágenes de pantallas inventadas.

Orden recomendado de commits para conservar las dependencias entre documentación y pruebas: **4 → 5 → 6 → 3 → 2 → 1**. El punto 1 incorpora también este registro. Los PDF existentes no se regeneraron: son la entrega académica anterior, y sus ejemplos locales pueden diferir de las plantillas actualizadas.

Comprobación externa pendiente:

```bash
pnpm --filter @auluniva/api build
pnpm --filter @auluniva/api exec node --test test/swagger-http.test.mjs
```

Los comandos de validación Docker/Caddy y los recorridos del dominio están en la guía de despliegue. Los comandos de commit corresponden a los seis puntos y no contienen coautorías. No se realizó merge a main ni push. Ejecutar `pnpm typecheck` y `pnpm lint` antes de cada commit; repetir pruebas relevantes si el revisor cambia la implementación.

## Archivos de esta entrega

- .dockerignore: Docker, excluye secretos, transferencias y almacenamiento del contexto de construcción.
- .env.example: dotenv, sustituye contraseñas locales fijas por marcadores.
- .env.production.example: dotenv, documenta dominio real y Swagger apagado en producción.
- .gitignore: Git, evita versionar datos locales, claves y credenciales del túnel.
- README.md: Markdown, presentación verificable del LMS para evaluación.
- apps/api/.env.example: dotenv, activa Swagger en desarrollo y usa marcador de contraseña.
- apps/api/.env.migration.example: dotenv, marcador de clave del propietario de migraciones.
- apps/api/.env.production.example: dotenv, origen HTTPS y decisión explícita sobre Swagger.
- apps/api/package.json: JSON/pnpm, añade dependencia @nestjs/swagger.
- apps/api/src/config/environment.ts: TypeScript, valida SWAGGER_ENABLED y define el valor por entorno.
- apps/api/src/main.ts: TypeScript/NestJS, monta Swagger y configura cookie, ejemplos y encabezado CSRF.
- apps/api/src/modules/academics/academics.controller.ts: TypeScript/NestJS, documenta academics con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/academics/group-members.controller.ts: TypeScript/NestJS, documenta group-members con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/announcements/announcements.controller.ts: TypeScript/NestJS, documenta announcements con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/appearance/appearance.controller.ts: TypeScript/NestJS, documenta appearance con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/assignments/assignments.controller.ts: TypeScript/NestJS, documenta assignments con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/assignments/submissions.controller.ts: TypeScript/NestJS, documenta submissions con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/calendar/calendar.controller.ts: TypeScript/NestJS, documenta calendar con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/course-structure/course-structure.controller.ts: TypeScript/NestJS, documenta course-structure con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/courses/courses.controller.ts: TypeScript/NestJS, documenta courses con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/files/files.controller.ts: TypeScript/NestJS, documenta files con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/forums/forums.controller.ts: TypeScript/NestJS, documenta forums con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/gradebook/gradebook.controller.ts: TypeScript/NestJS, documenta gradebook con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/health/health.controller.ts: TypeScript/NestJS, documenta health con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/identity/identity.controller.ts: TypeScript/NestJS, documenta identity con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/installation/installation.controller.ts: TypeScript/NestJS, documenta installation con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/notifications/notifications.controller.ts: TypeScript/NestJS, documenta notifications con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/organization/organization.controller.ts: TypeScript/NestJS, documenta organization con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/quizzes/quizzes.controller.ts: TypeScript/NestJS, documenta quizzes con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/responsibilities/responsibilities.controller.ts: TypeScript/NestJS, documenta responsibilities con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/students/students.controller.ts: TypeScript/NestJS, documenta students con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/subjects/subjects.controller.ts: TypeScript/NestJS, documenta subjects con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/teachers/teachers.controller.ts: TypeScript/NestJS, documenta teachers con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/teaching/teaching-directory.controller.ts: TypeScript/NestJS, documenta teaching-directory con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/src/modules/teaching/teaching.controller.ts: TypeScript/NestJS, documenta teaching con etiquetas y autenticación por cookie; ejemplos donde aplica.
- apps/api/test/swagger-http.test.mjs: node:test, arranque real en puertos efímeros; habilitación y denegación CSRF, omitido si TCP está prohibido.
- apps/api/test/swagger.test.mjs: node:test/NestJS, documento real, etiquetas, autenticación, configuración y cookie HTTPS.
- apps/web/next.config.ts: TypeScript/Next.js, proxy de documentación para conservar el origen web.
- compose.prod.yaml: Docker Compose, propaga la decisión de habilitar Swagger.
- compose.vps.yaml: Docker Compose, añade Caddy y persistencia TLS al despliegue base.
- deploy/Caddyfile: Caddy, HTTPS automático y proxy conservando la ruta API.
- deploy/vps-setup.sh: Bash, preparación Ubuntu sin sobrescribir el entorno existente ni borrar volúmenes.
- docs/CHANGELOG.md: Markdown, historial íntegro reordenado y referencia original.
- docs/deliveries/44-repositorio.md: Markdown, evidencias, límites, inventario y commits por punto.
- docs/entrega/api.md: Markdown, uso real de Postman, sesiones, CSRF y Swagger.
- docs/entrega/auluniva.postman_collection.json: Postman v2.1/JSON, 73 requests y variables sin secretos de sesión.
- docs/entrega/despliegue-auluniva-org.md: Markdown, alternativas VPS/túnel, comprobación y restauración de demo.
- docs/entrega/manual-instalacion.md: Markdown, actualiza los marcadores de credenciales de desarrollo.
- pnpm-lock.yaml: YAML/pnpm, fija el árbol instalado de Swagger.
- tests/repo/delivery.test.mjs: node:test/TypeScript AST, rutas, cuerpos, login y enlaces de la documentación.
- tests/repo/deployment.test.mjs: node:test/YAML/Git, exposición de puertos y exclusión de datos privados.
