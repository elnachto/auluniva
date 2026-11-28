# ADR 003 — Monorepo pnpm

Estado: decisión implementada, documentada para la entrega académica.

## Contexto

La web y la API evolucionan juntas y comparten reglas de apariencia y fechas. Mantener copias separadas de esos contratos aumentaría la posibilidad de divergencias y complicaría revisar cambios coordinados.

## Decisión

Mantener un workspace pnpm con `apps/web` (Next.js), `apps/api` (NestJS), `packages/appearance` y `packages/scheduling`. Los paquetes compartidos se enlazan con dependencias workspace. El lockfile y la versión de gestor declarada permiten repetir la resolución; la repetibilidad también depende de Node, plataforma y dependencias disponibles.

## Alternativas y consecuencias

Repositorios separados darían autonomía de publicación, a cambio de versionar y distribuir contratos antes de consumirlos. Para el equipo y alcance actuales se priorizan revisión conjunta, comandos filtrados y un lockfile común.

Compartir repositorio no autoriza que la web consulte PostgreSQL ni obliga a cargar código de servidor en el navegador. Los Dockerfiles construyen artefactos distintos. Un monorepo tampoco implica microservicios ni despliegue automático: los límites de ejecución siguen definidos por web, API y sus dependencias.

## Evidencia

- `pnpm-workspace.yaml`: globs apps/_ y packages/_.
- `package.json`: packageManager, scripts de build y comprobación de tipos.
- `pnpm-lock.yaml`: resolución de dependencias.
- `apps/api/package.json`, `apps/web/package.json`: dependencias workspace y scripts por aplicación.
- `apps/api/Dockerfile`, `apps/web/Dockerfile`: artefactos de ejecución separados.
- [ADR histórico 0002](../../decisions/0002-application-boundaries.md).

## Verificación

Instalar con el gestor y Node declarados, mantener el lockfile y ejecutar las comprobaciones de tipos y compilación. No se modificaron dependencias ni se reejecutó la aplicación en esta ronda documental.
