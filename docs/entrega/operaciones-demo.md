# Ronda 10: operaciones de la demo

## 1. Reinicio para ensayos

En desarrollo, verificar el destino privado de `apps/api/.env.migration` y ejecutar:

```powershell
pnpm.cmd demo:reset --yes
pnpm.cmd demo:check http://127.0.0.1:3100
```

Sin `--yes` debe rechazar la operación. También rechaza una base fuera del prefijo `auluniva_`, una institución activa distinta de `demo` y miembros ajenos a las ocho cuentas documentadas. Una URL permitida se contrasta con `current_database()` antes de escribir, para no confiar solo en su texto. Usa el propietario de migraciones; no se amplían permisos del rol de la API.

El reinicio elimina y vuelve a sembrar las actividades de los tres cursos demo, incluidas sus tareas y cuestionarios para renovar plazos y configuración. Elimina los historiales de ensayo de esas actividades: ejecutar durante una pausa, antes de abrir las sesiones de presentación. La limpieza y el sembrado SQL comparten una transacción; se adquieren los bloqueos de instalación e institución. Conserva restricciones y triggers, cuentas, cursos adicionales, Studio, materiales y archivos físicos. Puede dejar archivos de adjuntos de ensayo sin vínculo; no es una operación de limpieza del disco. No restablece estructura o contenido de unidades editadas. No borra la cuota de login por IP; esperar diez minutos si se alcanza.

El estado base incluye entregas calificadas, ensayos pendientes del docente y notificaciones de ejemplo; no se pretende dejar todas las tablas vacías. Ana queda sin intentos de cuestionario y con su entrega diagnóstica de ejemplo. Las sesiones se revocan y las contraseñas demo se restablecen.

Docker, después de construir las imágenes de esta revisión y arrancar el Compose:

```powershell
docker compose -p auluniva-demo-local -f compose.prod.yaml --env-file .env.demo-local run --rm --no-deps migrate node apps/api/scripts/reset-demo.mjs --yes
```

Pruebas:

```powershell
node --test tests/repo/demo-reset.test.mjs
pnpm.cmd test:demo:reset:integration
```

La integración crea exclusivamente una base temporal `auluniva_test_<aleatorio>`, aplica migraciones, reinicia, modifica las notas y notificaciones, comprueba rollback, repite el reinicio y rechaza una institución ajena sin cambiar sus datos. Requiere un propietario autorizado a crear bases temporales. No ejecutarla con credenciales de producción.

## 2. Medición local

Con la instalación local del Plan B encendida en el puerto 3400:

```powershell
pnpm.cmd add -Dw autocannon --save-exact
pnpm.cmd test:ops
pnpm.cmd perf:check http://127.0.0.1:3400 --connections 20 --duration 15
```

El primer comando añade la dependencia de desarrollo al workspace y actualiza `package.json` y `pnpm-lock.yaml`; incluir ambos en el segundo commit. El script bloquea destinos remotos salvo consentimiento con `--allow-remote`. No lanza carga por importar sus funciones ni al ejecutar sus pruebas unitarias. El resultado reemplaza [rendimiento.md](rendimiento.md), incluso si la medición queda incompleta, y no publica credenciales. Las pruebas usan un generador y respuestas simuladas; no acreditan rendimiento real.

## Validación de esta entrega

- Compilación API ejecutada con el TypeScript instalado: correcta.
- Ocho casos nuevos de pruebas sin PostgreSQL: correctos. Revisión final de `tests/repo/*.test.mjs`: 23 casos correctos. ESLint de scripts y pruebas modificados, Prettier y `git diff --check` correctos. Ejecución directa con Node 24.13.0 disponible en el equipo; pnpm tiene configurado Node 24.21.0.
- Integración intentada: conexión rechazada por `EACCES 127.0.0.1:5433`, antes de crear una base temporal. No se afirma que el reinicio se haya verificado contra PostgreSQL.
- Instalación de autocannon bloqueada por DNS al descargar Node 24.21.0. Dependencia y lock pendientes del comando indicado; no se ejecutó carga real ni Docker.
- Git rechazó `pull` y la creación de `ronda10/ops` por permisos en `.git`. Los archivos están preparados en el clon; actualización, rama y commits pendientes de Nachus.

## Archivos del punto 1

| Archivo                                   | Función y tecnología                                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `apps/api/scripts/reset-demo.mjs`         | CLI y protección del reinicio; JavaScript ESM y SQL parametrizado.                                        |
| `apps/api/scripts/seed-demo.mjs`          | Sembrado reutilizable y restauración de credenciales dentro de la transacción; JavaScript ESM/PostgreSQL. |
| `tests/repo/demo-reset.test.mjs`          | Rechazos antes del borrado; JavaScript con node:test.                                                     |
| `tests/ops/demo-reset-postgres.test.mjs`  | Integración aislada, rollback y repetición; node:test/PostgreSQL.                                         |
| `package.json`                            | Scripts `demo:reset` e integración; JSON/pnpm.                                                            |
| `docs/entrega/guion-demo.md`              | Preparación del ensayo con reinicio; Markdown.                                                            |
| `docs/entrega/plan-b-demo.md`             | Reinicio confirmado en los tres comandos locales; Markdown.                                               |
| `docs/entrega/despliegue-auluniva-org.md` | Operación del reinicio en Docker/VPS y sus límites; Markdown.                                             |

## Archivos del punto 2 y cierre

| Archivo                            | Función y tecnología                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| `scripts/perf-check.mjs`           | Medición autenticada, percentiles y reporte; JavaScript ESM/autocannon.           |
| `tests/repo/perf-check.test.mjs`   | Destinos, percentiles, autenticación, errores y logout; JavaScript con node:test. |
| `docs/entrega/rendimiento.md`      | Estado pendiente y destino del informe generado; Markdown.                        |
| `package.json`                     | Scripts `perf:check` y `test:ops`; JSON/pnpm.                                     |
| `docs/entrega/operaciones-demo.md` | Comandos, inventario, resultados y límites; Markdown.                             |
| `docs/development-journal.md`      | Registro de continuidad de la ronda; Markdown.                                    |

## Commits para Nachus

Actualizar y crear rama antes de preparar los commits. Si Git avisa de archivos que serían sobrescritos, conservar los cambios y resolver el aviso antes de continuar:

```powershell
git pull origin main
git switch -c ronda10/ops
```

Punto 1: `package.json` tiene dos hunks separados. En `git add -p`, omitir el hunk de `perf:check`/`test:ops` y aceptar el de `demo:reset`/integración. Revisar `git diff --cached` antes del commit.

```powershell
git add apps/api/scripts/reset-demo.mjs apps/api/scripts/seed-demo.mjs tests/repo/demo-reset.test.mjs tests/ops/demo-reset-postgres.test.mjs docs/entrega/guion-demo.md docs/entrega/plan-b-demo.md docs/entrega/despliegue-auluniva-org.md
git add -p package.json
git diff --cached --stat
git commit -m "feat: reiniciar la demo con confirmacion y aislamiento"
```

Punto 2: instalar autocannon y ejecutar la medición local antes del commit para incluir su lock y el informe real.

```powershell
pnpm.cmd add -Dw autocannon --save-exact
pnpm.cmd perf:check http://127.0.0.1:3400 --connections 20 --duration 15
git add package.json pnpm-lock.yaml scripts/perf-check.mjs tests/repo/perf-check.test.mjs docs/entrega/rendimiento.md docs/entrega/operaciones-demo.md docs/development-journal.md
git diff --cached --stat
git commit -m "feat: medir rendimiento HTTP de la demo local"
```
