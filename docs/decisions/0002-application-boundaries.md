# ADR 0002: aplicaciones y límites

Fecha: 2026-10-07.
Estado: aceptada por el responsable del proyecto.

## Decisión

Monorepositorio administrado con pnpm workspaces.
Next.js para presentación y entrada web; NestJS para operaciones del backend;
PostgreSQL como fuente principal de datos.

## Consecuencias

La web no recibe credenciales PostgreSQL ni accede directamente a la base.
La API valida entradas y autorización aunque la interfaz ya filtre acciones.
Contrato HTTP versionado bajo /api/v1.
Componentes visuales locales a apps/web hasta que otro consumidor los necesite.
Monolito modular con módulos implementados al existir un recorrido real.

## Alcance del incremento 01

HealthModule y DatabaseModule, pantalla de instalación y tokens de diseño.
Ningún módulo académico, cuenta de usuario o contenido de demostración.
Pruebas de integración HTTP mediante el ejecutor incluido en Node.js.
Vitest, Playwright, OpenAPI y CI se incorporarán al justificar su siguiente uso.
