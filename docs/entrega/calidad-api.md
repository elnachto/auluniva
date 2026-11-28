# Calidad de la API (ronda 12)

Resultados del 28 de noviembre de 2026 en local, sobre `ronda12/api-calidad` con `main` integrado. Nada de esto se ha desplegado.

## Qué cambia

- **Errores RFC 7807.** Toda excepción de la API responde `application/problem+json` con `type`, `title`, `status`, `detail` e `instance`. Los campos anteriores (`message`, `errorCode`, `statusCode`, `error`) se conservan para la web. `instance` es la plantilla de la ruta (`/api/v1/courses/:id`), nunca el identificador pedido, y se omite si ninguna ruta coincide; así un registro ajeno y uno inexistente siguen respondiendo igual.
- **DTOs estrictos.** Acceso, crear y editar tarea, guardar borrador y entregar, crear curso e importar estudiantes rechazan campos no declarados y tipos incorrectos. La validación manual de cada módulo se mantiene.
- **CORS.** Solo `WEB_ORIGIN`, con credenciales. Las comprobaciones de `Origin`, `X-Auluniva-Client` y sesión no cambian. La web usa su propio origen y no depende de CORS.
- **Redes.** `edge` (caddy, web, api) y `backend` (api, migrate, postgres).
- **Cobertura.** `pnpm test:coverage` ejecuta todas las suites de la API de una en una con c8. CI publica el informe como artefacto `cobertura-api`.

## Cómo probarlo

```powershell
pnpm.cmd lint
pnpm.cmd typecheck
pnpm.cmd test:unit
pnpm.cmd test:integration
pnpm.cmd test:coverage
docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production config
```

`test:coverage` necesita PostgreSQL local y `apps/api/.env.migration`. Deja el informe navegable en `apps/api/coverage/lcov-report/index.html`.

Con la API en marcha, `curl -i http://127.0.0.1:3001/api/v1/courses` devuelve 401 como `application/problem+json`. Enviar al acceso un campo de más devuelve 400 con la lista `errors`, sin repetir valores.

## Resultados

| Comprobación                                            | Resultado                                                        |
| ------------------------------------------------------- | ---------------------------------------------------------------- |
| lint y typecheck                                        | correctos                                                        |
| `test:unit`                                             | 206 de 206                                                       |
| `test:integration`                                      | 11 de 11                                                         |
| Todas las suites de la API, una a una (`test:coverage`) | 361 de 361                                                       |
| Cobertura de líneas                                     | 93,08 % (12846 de 13801), 127 archivos de `src`, sin exclusiones |
| Cobertura de ramas y funciones                          | 88,01 % y 95,58 %                                                |
| Redes en la pila local                                  | `web` no resuelve `postgres`; `api` sí                           |
| Rendimiento                                             | [rendimiento.md](rendimiento.md)                                 |

La cobertura es la de V8: al cargar un módulo cuenta como cubiertas sus importaciones y declaraciones, así que la cifra de líneas es más favorable que la de ramas. Lo menos cubierto: `main.ts` (0 %, solo se ejecuta en procesos aparte que se terminan), `calendar.service.ts` (28,71 %), `quiz-agenda.source.ts` (40 %) y `calendar.controller.ts` (60 %). El calendario apenas tiene pruebas.

## Límites

- El paso de cobertura de CI no se ha ejecutado en GitHub. Será la primera vez que CI corra todas las suites PostgreSQL.
- Los demás endpoints siguen con validación manual, incluida la importación de docentes y asignaturas.
- Un cliente que envíe campos de más a los endpoints migrados recibe ahora 400. Los cuerpos de la web y de la colección Postman se compararon con los DTOs leyendo el código; no se recorrió la interfaz en un navegador.
- Las rutas fuera de `/api/v1` conservan el 404 HTML de Express.
- No hay migraciones nuevas. Al desplegar, Compose recrea los contenedores por el cambio de redes.

## Archivos

| Archivo                                                      | Función y tecnología                                                             |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `apps/api/src/config/problem-details.ts`                     | Cuerpo RFC 7807 y esquema de Swagger (NestJS, TypeScript)                        |
| `apps/api/src/config/problem-details.filter.ts`              | Filtro global de excepciones (NestJS)                                            |
| `apps/api/src/config/openapi.ts`                             | Respuesta de error por defecto en cada operación (Swagger)                       |
| `apps/api/src/config/validation.ts`                          | `ValidationPipe` global y mensajes de rechazo (class-validator)                  |
| `apps/api/src/config/cors.ts`                                | Opciones de CORS (Express)                                                       |
| `apps/api/src/app.module.ts`                                 | Registro del filtro y del pipe (NestJS)                                          |
| `apps/api/src/main.ts`                                       | Activa CORS y publica el esquema de error (NestJS)                               |
| `apps/api/src/modules/identity/login.dto.ts`                 | DTO de acceso (class-validator)                                                  |
| `apps/api/src/modules/identity/browser-origin.guard.ts`      | Comprueba el origen antes de validar el acceso (NestJS)                          |
| `apps/api/src/modules/identity/identity.controller.ts`       | Usa el DTO de acceso (NestJS)                                                    |
| `apps/api/src/modules/assignments/assignment.dto.ts`         | DTOs de crear y editar tarea (class-validator)                                   |
| `apps/api/src/modules/assignments/submission.dto.ts`         | DTOs de borrador y entrega (class-validator)                                     |
| `apps/api/src/modules/assignments/assignments.controller.ts` | Usa los DTOs de tarea (NestJS)                                                   |
| `apps/api/src/modules/assignments/submissions.controller.ts` | Usa los DTOs de entrega (NestJS)                                                 |
| `apps/api/src/modules/courses/course.dto.ts`                 | DTO de crear curso (class-validator)                                             |
| `apps/api/src/modules/courses/courses.controller.ts`         | Usa el DTO de curso (NestJS)                                                     |
| `apps/api/src/modules/students/roster.dto.ts`                | DTOs de importación por filas (class-validator, class-transformer)               |
| `apps/api/src/modules/students/students.controller.ts`       | Usa el DTO de importación (NestJS)                                               |
| `apps/api/test/problem-details.test.mjs`                     | Formato de error y ausencia de trazas, SQL e identificadores (node:test)         |
| `apps/api/test/validation.test.mjs`                          | Reglas de los DTOs (node:test)                                                   |
| `apps/api/test/dto-endpoints.test.mjs`                       | DTOs y permisos por HTTP con PostgreSQL (node:test)                              |
| `apps/api/test/cors.test.mjs`                                | Origen permitido y rechazado (node:test)                                         |
| `apps/api/test/swagger-http.test.mjs`                        | Esquema de error y CORS en el arranque real (node:test)                          |
| `apps/api/package.json` y `pnpm-lock.yaml`                   | class-validator, class-transformer, c8 y scripts (pnpm)                          |
| `package.json`                                               | Scripts `test:coverage`, `test:problems`, `test:validation` y `test:cors` (pnpm) |
| `apps/api/.c8rc.json`                                        | Alcance e informes de cobertura (c8)                                             |
| `scripts/test-coverage.mjs`                                  | Ejecuta las suites bajo c8 (Node)                                                |
| `scripts/test-unit.mjs`                                      | Clasifica las suites nuevas (Node)                                               |
| `.github/workflows/ci.yml`                                   | Paso de cobertura y artefacto (GitHub Actions)                                   |
| `.dockerignore`                                              | Excluye informes de cobertura de las imágenes (Docker)                           |
| `compose.prod.yaml` y `compose.vps.yaml`                     | Redes `edge` y `backend` (Docker Compose)                                        |
| `tests/repo/ci.test.mjs` y `tests/repo/deployment.test.mjs`  | Contratos de CI y de redes (node:test)                                           |
| `docs/entrega/calidad-api.md`                                | Esta nota (Markdown)                                                             |
| `docs/entrega/rendimiento.md`                                | Cifras de latencia y condiciones (Markdown)                                      |
| `docs/entrega/rubrica.md`                                    | Fila de cobertura con la cifra medida (Markdown)                                 |
| `docs/development-journal.md`                                | Entrada de la ronda (Markdown)                                                   |
