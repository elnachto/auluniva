# Matriz de evaluación · Rúbrica UCB (Tecnologías Web II)

Documento de trazabilidad entre los criterios de evaluación de la asignatura **Tecnologías Web II** (Universidad Católica Boliviana «San Pablo») y la evidencia concreta disponible en este repositorio y en la instancia desplegada.

## 1. Criterios de la rúbrica

| N.º | Criterio | Evidencia concreta |
| --- | --- | --- |
| 1 | **Requerimientos** | Requisitos funcionales y no funcionales (formato ISO/IEC/IEEE 29148) en [docs/requisitos/](../requisitos/) y en la sección 2 de [docs/entrega/documento-proyecto.md](documento-proyecto.md) ([PDF](documento-proyecto.pdf)). Alcance y comparación con Moodle en [docs/moodle-reference.md](../moodle-reference.md). |
| 2 | **Arquitectura C4** | Decisiones de arquitectura (ADR) en [docs/arquitectura/adr/](../arquitectura/adr/) y [docs/decisions/](../decisions/), visión general en [docs/architecture.md](../architecture.md), sistema visual en [docs/design/apertura-viva-3.md](../design/apertura-viva-3.md) y diagramas de arquitectura y modelo de datos en [docs/entrega/documento-proyecto.md](documento-proyecto.md). |
| 3 | **Backend API** | API REST modular en NestJS 12 (`apps/api/src/modules/`, 21 módulos), documentación OpenAPI/Swagger en [https://auluniva.org/api/docs](https://auluniva.org/api/docs) y [docs/entrega/api.md](api.md), colección verificable en [docs/entrega/auluniva.postman_collection.json](auluniva.postman_collection.json) y validación en [https://auluniva.org](https://auluniva.org). |
| 4 | **Base de datos** | 36 migraciones SQL versionadas en [apps/api/migrations/](../../apps/api/migrations/), ejecutor transaccional en [apps/api/scripts/migrate.mjs](../../apps/api/scripts/migrate.mjs), rol de ejecución con privilegios mínimos (`auluniva_app`) en [infrastructure/postgres/init/001-app-role.sh](../../infrastructure/postgres/init/001-app-role.sh) y sembrado idempotente en [apps/api/scripts/seed-demo.mjs](../../apps/api/scripts/seed-demo.mjs). |
| 5 | **Contenerización y cloud** | Instancia desplegada en [https://auluniva.org](https://auluniva.org), imágenes multi-etapa sin usuario root en [apps/api/Dockerfile](../../apps/api/Dockerfile) y [apps/web/Dockerfile](../../apps/web/Dockerfile), orquestación en [compose.yaml](../../compose.yaml), [compose.prod.yaml](../../compose.prod.yaml) y [compose.vps.yaml](../../compose.vps.yaml), proxy TLS en [deploy/Caddyfile](../../deploy/Caddyfile) y guías en [docs/entrega/despliegue-auluniva-org.md](despliegue-auluniva-org.md) y [docs/entrega/operaciones-demo.md](operaciones-demo.md). |
| 6 | **Seguridad, SQA y CI/CD** | Pipeline automático en [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (`lint`, `typecheck`, `test:unit` e integración PostgreSQL), política de seguridad en [docs/security.md](../security.md), estrategia de pruebas en [docs/testing.md](../testing.md), suites en [scripts/test-unit.mjs](../../scripts/test-unit.mjs), `apps/api/test/` y `apps/web/test/`, y protocolo de carga/rendimiento en [docs/entrega/rendimiento.md](rendimiento.md) ([scripts/perf-check.mjs](../../scripts/perf-check.mjs)). |
| 7 | **Documentación y Git Flow** | Portada del repositorio en [README.md](../../README.md), guía de ramas y commits en [CONTRIBUTING.md](../../CONTRIBUTING.md), entrega escrita en [docs/entrega/documento-proyecto.pdf](documento-proyecto.pdf) y [docs/entrega/manual-instalacion.md](manual-instalacion.md) ([PDF](manual-instalacion.pdf)), preguntas de defensa en [docs/entrega/preguntas-defensa.md](preguntas-defensa.md) y guion de demostración en [docs/entrega/guion-demo.md](guion-demo.md). |

---

## 2. Lista rápida de verificación

| Ítem | Estado / Evidencia |
| --- | --- |
| **Git Flow** | Estrategia documentada en [CONTRIBUTING.md](../../CONTRIBUTING.md) (`main`, `develop`, `feature/*`, `release/*`, `hotfix/*` y Conventional Commits). |
| **`docker compose up` funcional** | Desarrollo en [compose.yaml](../../compose.yaml) y producción completa (PostgreSQL + migración previa + API + Web con healthchecks) en [compose.prod.yaml](../../compose.prod.yaml) con [apps/api/Dockerfile](../../apps/api/Dockerfile) y [apps/web/Dockerfile](../../apps/web/Dockerfile). |
| **Swagger / OpenAPI** | Disponible en [https://auluniva.org/api/docs](https://auluniva.org/api/docs) (cuando `SWAGGER_ENABLED=true`) y documentado en [docs/entrega/api.md](api.md) junto a [docs/entrega/auluniva.postman_collection.json](auluniva.postman_collection.json). |
| **Cobertura > 70 %** | Suites automatizadas en [scripts/test-unit.mjs](../../scripts/test-unit.mjs), `apps/api/test/` y `apps/web/test/`, ejecutadas en [.github/workflows/ci.yml](../../.github/workflows/ci.yml); cobertura medible localmente con `node --experimental-test-coverage`. |
| **`.env.example` sin credenciales** | Plantillas limpias con marcadores `CHANGE_ME` en [.env.example](../../.env.example), [.env.production.example](../../.env.production.example), [apps/api/.env.example](../../apps/api/.env.example), [apps/api/.env.migration.example](../../apps/api/.env.migration.example), [apps/api/.env.production.example](../../apps/api/.env.production.example), [apps/web/.env.example](../../apps/web/.env.example) y [apps/web/.env.production.example](../../apps/web/.env.production.example); archivos `.env` reales ignorados en `.gitignore`. |
| **Demostración funcional (video)** | **Demostración funcional en vivo durante la evaluación** siguiendo [docs/entrega/guion-demo.md](guion-demo.md) (respaldo local sin internet en [docs/entrega/plan-b-demo.md](plan-b-demo.md)). |
