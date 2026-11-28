# Guía de contribución y flujo Git (Git Flow)

Este repositorio organiza el desarrollo mediante **Git Flow** y mensajes de commit bajo **Conventional Commits** para mantener un historial trazable entre desarrollo, entregas académicas y producción.

## 1. Estrategia de ramas (Git Flow)

| Rama | Propósito | Sale de | Se integra en |
| --- | --- | --- | --- |
| `main` | Producción y entregas estables etiquetadas. Nunca recibe commits directos sin revisión. | — | — |
| `develop` | Integración continua del siguiente incremento. | `main` | `release/*` |
| `feature/*` | Nueva funcionalidad o mejora acotada (ej. `feature/foros-curso`). | `develop` | `develop` |
| `release/*` | Preparación de entrega, versión, documentación y ajustes menores (ej. `release/1.0.0`). | `develop` | `main` (con tag) y `develop` |
| `hotfix/*` | Corrección urgente sobre producción (ej. `hotfix/cookie-host-prefix`). | `main` | `main` (con tag) y `develop` |

## 2. Conventional Commits

Todos los commits siguen el formato:

```text
<tipo>(<alcance>): <descripción breve en imperativo>
```

Tipos habituales:

- `feat`: nueva funcionalidad visible para usuarios o API.
- `fix`: corrección de un defecto o vulnerabilidad.
- `docs`: documentación, guías, rúbrica o diagramas.
- `refactor`: mejora interna sin cambiar el comportamiento externo.
- `test`: nuevas pruebas o ajustes de suites.
- `ci`: cambios en `.github/workflows/` o automatización.
- `chore`: mantenimiento, dependencias o scripts auxiliares.

Ejemplos:

```text
feat(quizzes): add server-side timer and attempt limit enforcement
fix(files): block draft submission attachment downloads for reviewers
docs(entrega): add UCB rubric traceability matrix
```

## 3. Comandos de ejemplo

### Nueva funcionalidad (`feature/*`)

```bash
git checkout develop
git pull origin develop
git checkout -b feature/mi-funcionalidad

# ... trabajar y confirmar cambios ...
git add <archivos>
git commit -m "feat(modulo): describir el cambio"

git checkout develop
git pull origin develop
git merge --no-ff feature/mi-funcionalidad
git branch -d feature/mi-funcionalidad
```

### Preparación de entrega (`release/*`)

La versión **1.0.0** se publica con la etiqueta **`v1.0.0`** directamente desde **`main`** siguiendo el flujo `release/*` (con sus notas en [docs/releases/v1.0.0.md](docs/releases/v1.0.0.md)).

```bash
git checkout develop
git pull origin develop
git checkout -b release/1.0.0

# Ajustes finales de documentación o versión
git commit -m "chore(release): prepare 1.0.0"

git checkout main
git pull origin main
git merge --no-ff release/1.0.0
git tag -a v1.0.0 -m "Auluniva v1.0.0"

git checkout develop
git merge --no-ff release/1.0.0
git branch -d release/1.0.0
```

### Corrección urgente en producción (`hotfix/*`)

```bash
git checkout main
git pull origin main
git checkout -b hotfix/corregir-sesion

git add <archivos>
git commit -m "fix(identity): corregir revocación de sesión"

git checkout main
git merge --no-ff hotfix/corregir-sesion
git tag -a v1.0.1 -m "Hotfix v1.0.1"

git checkout develop
git merge --no-ff hotfix/corregir-sesion
git branch -d hotfix/corregir-sesion
```

## 4. Verificación antes de integrar

Antes de abrir un Pull Request o integrar a `develop` / `main`:

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
```

En Windows PowerShell, usar `pnpm.cmd` si la política de ejecución bloquea `pnpm.ps1`. Nunca incluir credenciales reales ni archivos `.env` en los commits.
