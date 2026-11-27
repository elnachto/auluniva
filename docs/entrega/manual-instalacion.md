# Manual de instalación — Auluniva

Guía paso a paso para levantar **Auluniva** (LMS en Next.js + NestJS + PostgreSQL) desde cero en **Windows** y **Linux** en un entorno local de desarrollo o demostración.

---

## 1. Requisitos previos

| Herramienta | Versión requerida                                                                    | Verificación                                     |
| ----------- | ------------------------------------------------------------------------------------ | ------------------------------------------------ |
| **Node.js** | `>= 24.15.0 < 25` (pnpm selecciona Node `24.21.0` mediante `.npmrc`)                 | `node -v`                                        |
| **pnpm**    | `10.34.6` (definido en `packageManager` de `package.json`)                           | `pnpm -v` (en Windows PowerShell: `pnpm.cmd -v`) |
| **Docker**  | Docker Desktop (Windows) o Docker Engine + Compose v2 (Linux) con contenedores Linux | `docker compose version`                         |
| **Git**     | Cualquier versión reciente                                                           | `git --version`                                  |

> **Nota para Windows (PowerShell):** si la política de ejecución bloquea el script `pnpm.ps1`, usa `pnpm.cmd` en lugar de `pnpm` en todos los comandos de este manual.

---

## 2. Clonar el repositorio e instalar dependencias

### Windows (PowerShell)

```powershell
git clone <URL_DEL_REPOSITORIO> Auluniva
cd Auluniva
pnpm.cmd install
```

### Linux (bash)

```bash
git clone <URL_DEL_REPOSITORIO> Auluniva
cd Auluniva
pnpm install
```

---

## 3. Configurar archivos de entorno (`.env`)

Auluniva utiliza **cuatro** archivos de entorno (todos ignorados por Git). Cópialos desde sus plantillas `.env.example`:

### Windows (PowerShell)

```powershell
Copy-Item .env.example .env
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item apps\api\.env.migration.example apps\api\.env.migration
Copy-Item apps\web\.env.example apps\web\.env.local
```

### Linux (bash)

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/api/.env.migration.example apps/api/.env.migration
cp apps/web/.env.example apps/web/.env.local
```

### Contenido esperado de cada archivo

1. **`.env` (raíz — utilizado por `compose.yaml`)**

   ```env
   POSTGRES_DB=auluniva
   POSTGRES_PORT=5433
   POSTGRES_USER=auluniva_owner
   POSTGRES_PASSWORD=CHANGE_ME_OWNER_PASSWORD
   AULUNIVA_APP_PASSWORD=CHANGE_ME_APP_PASSWORD
   ```

   - El puerto local por defecto es `5433` para evitar conflictos con un PostgreSQL local en `5432`.

2. **`apps/api/.env` (servidor NestJS — rol de ejecución sin privilegios de superusuario)**

   ```env
   HTTP_HOST=127.0.0.1
   PORT=3001
   WEB_ORIGIN=http://127.0.0.1:3000
   DATABASE_URL=postgresql://auluniva_app:CHANGE_ME_APP_PASSWORD@127.0.0.1:5433/auluniva
   SETUP_TOKEN=
   ```

   - `AULUNIVA_APP_PASSWORD` en `.env` y la contraseña en `DATABASE_URL` deben coincidir.
   - `WEB_ORIGIN` debe coincidir exactamente con el origen del navegador (`http://127.0.0.1:3000`; no intercambiar `localhost` y `127.0.0.1`). En `NODE_ENV=production` exige `https://`.
   - Para habilitar el registro inicial manual en `/instalacion`, genera un `SETUP_TOKEN` aleatorio de **32 a 128 caracteres** (`[A-Za-z0-9_-]`):
     - **Windows (PowerShell):** `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
     - **Linux (bash):** `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
   - Opcional: `FILE_STORAGE_DIR` permite indicar el directorio donde se guardan los archivos subidos (por defecto `apps/api/storage/files`).

3. **`apps/api/.env.migration` (exclusivo para migraciones y pruebas — nunca lo carga la API)**

   ```env
   MIGRATION_DATABASE_URL=postgresql://auluniva_owner:CHANGE_ME_OWNER_PASSWORD@127.0.0.1:5433/auluniva
   ```

   - Debe usar el rol propietario (`POSTGRES_USER` y `POSTGRES_PASSWORD` de `.env`).

4. **`apps/web/.env.local` (aplicación Next.js)**
   ```env
   API_INTERNAL_URL=http://127.0.0.1:3001
   ```

---

Si vas a usar datos demo, antes del primer arranque cambia POSTGRES_DB a `auluniva_demo` en `.env` y el nombre de base al final de DATABASE_URL/MIGRATION_DATABASE_URL en los dos entornos de API. Sustituye los marcadores CHANGE_ME por contraseñas propias y coincidentes entre archivos. El sembrado rechaza la base predeterminada `auluniva`; no crees la demo sobre una instalación real.

## 4. Levantar PostgreSQL con Docker Compose

Asegúrate de que `infrastructure/postgres/init/001-app-role.sh` conserve finales de línea **LF** (no CRLF) antes del primer arranque, ya que Docker solo ejecuta ese script cuando el volumen `postgres_data` está vacío.

### Windows y Linux

```bash
docker compose up -d --wait
```

Comprueba que el contenedor `postgres` (`postgres:18.4`) esté saludable (`healthy`):

```bash
docker compose ps
```

---

## 5. Aplicar migraciones de base de datos

Las migraciones usan `node-pg-migrate` (`apps/api/scripts/migrate.mjs`), se ejecutan en transacción única con el propietario definido en `apps/api/.env.migration` y se registran en `public.schema_migrations`.

### Windows (PowerShell)

```powershell
pnpm.cmd db:migrate
```

### Linux (bash)

```bash
pnpm db:migrate
```

Salida esperada en una base nueva: `Migraciones aplicadas: 31.` (o el total vigente en `apps/api/migrations/`). Si ya estaban aplicadas, imprime `Migraciones aplicadas: 0.`.

---

## 6. Inicialización: cuenta inicial manual o datos de demostración

Puedes inicializar la instalación de dos maneras:

### Opción A — Registro manual de institución y primera cuenta administradora

1. Configura un `SETUP_TOKEN` válido (32–128 caracteres) en `apps/api/.env`.
2. Arranca la aplicación (ver sección 7).
3. Abre `http://127.0.0.1:3000/instalacion`.
4. Registra la institución (nombre y código) con `SETUP_TOKEN`.
5. Crea la primera cuenta administradora (contraseña de 15 a 128 caracteres).
6. Al terminar, borra `SETUP_TOKEN` de `apps/api/.env` y reinicia la API para cerrar el registro inicial.

### Opción B — Cargar datos de demostración (`db:seed:demo`)

El script `apps/api/scripts/seed-demo.mjs` es **idempotente** y, por seguridad, solo se ejecuta sobre bases cuyo nombre empiece por `auluniva_` (por ejemplo `auluniva_demo` o `auluniva_gemini`).

Crea:

- 1 institución (`Institución demo`), 1 cuenta administradora, 1 cuenta docente (Titular) y 6 cuentas estudiantiles.
- 3 cursos reales de Ingeniería de Sistemas (`SIS-112`, `SIS-211`, `SIS-122`) con unidades publicadas, materiales (PDF y enlace), tareas con distintos plazos y entregas, cuestionario con 6 tipos de pregunta e intentos enviados, categorías de calificación, foros (anuncios + consultas con hilo) y notificaciones.

```powershell
# Windows (PowerShell)
pnpm.cmd db:seed:demo
```

```bash
# Linux (bash)
pnpm db:seed:demo
```

Las credenciales de prueba están documentadas en [`docs/sprint/cuentas-demo.md`](../sprint/cuentas-demo.md):

- **Estudiante:** `ana.quispe@demo.auluniva.test` / `EstudianteDemo2026!`
- **Docente:** `docente@demo.auluniva.test` / `DocenteDemo2026!Auluniva`
- **Administración:** `admin@demo.auluniva.test` / `AdminDemo2026!Auluniva`

---

## 7. Ejecutar en modo desarrollo

### Windows (PowerShell)

```powershell
pnpm.cmd typecheck
pnpm.cmd build
pnpm.cmd dev
```

### Linux (bash)

```bash
pnpm typecheck
pnpm build
pnpm dev
```

### URLs locales principales

- **Portada pública:** `http://127.0.0.1:3000`
- **Registro inicial:** `http://127.0.0.1:3000/instalacion`
- **Acceso al LMS:** `http://127.0.0.1:3000/acceso`
- **Aula del estudiante:** `http://127.0.0.1:3000/aula`
- **Panel administrativo / docente:** `http://127.0.0.1:3000/administracion`
- **Salud de la API (readiness):** `http://127.0.0.1:3001/api/v1/health/ready`

---

## 8. Solución de problemas frecuentes

| Problema                                                        | Causa probable                                                                                          | Solución                                                                                                                                                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm : No se puede cargar el archivo pnpm.ps1` en Windows      | Política de ejecución de PowerShell restringida                                                         | Usar `pnpm.cmd` en lugar de `pnpm`.                                                                                                                                                                  |
| `No se pudieron aplicar las migraciones`                        | PostgreSQL detenido, contraseña incorrecta en `apps/api/.env.migration`, o puerto distinto al de `.env` | Verificar `docker compose ps` y comprobar que `MIGRATION_DATABASE_URL` usa `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_PORT`.                                                                   |
| Error `403` o fallo CSRF al iniciar sesión en `/acceso`         | Se abrió `http://localhost:3000` mientras `WEB_ORIGIN` está en `http://127.0.0.1:3000`                  | Abrir exactamente la URL configurada en `WEB_ORIGIN` (`http://127.0.0.1:3000`).                                                                                                                      |
| `001-app-role.sh` falló al inicializar el contenedor en Windows | Finales de línea CRLF en el script shell                                                                | Guardar `infrastructure/postgres/init/001-app-role.sh` con LF y recrear el volumen vacío (`docker compose down -v && docker compose up -d --wait`, **solo en desarrollo local sin datos valiosos**). |
| `db:seed:demo` rechaza ejecutarse                               | El nombre de la base no empieza por `auluniva_`                                                         | Usar una base dedicada de demo/pruebas (por ejemplo `auluniva_demo`) en `MIGRATION_DATABASE_URL` y `DATABASE_URL`.                                                                                   |
| Puerto `5433` o `3000`/`3001` ocupado                           | Otra instancia local usando el mismo puerto                                                             | Ajustar `POSTGRES_PORT`, `PORT`, `WEB_ORIGIN` y `API_INTERNAL_URL` en los `.env` y levantar Next.js con `--port <puerto>`.                                                                           |

---

## 9. Despliegue en producción con Docker Compose (`compose.prod.yaml`)

El repositorio incluye imágenes multi-etapa sin usuario root (`apps/api/Dockerfile` y `apps/web/Dockerfile` en modo `standalone`), `.dockerignore` para impedir la copia de secretos, y `compose.prod.yaml` con PostgreSQL, servicio previo de migración (`migrate`), API y Web con healthchecks y volúmenes persistentes (`postgres_prod_data` y `files_prod_data`).

### Paso 1 — Preparar variables de producción (sin commitear)

Copia `.env.production.example` a `.env.production` y reemplaza todas las contraseñas y el dominio HTTPS real:

```powershell
# Windows (PowerShell)
Copy-Item .env.production.example .env.production
```

```bash
# Linux (bash)
cp .env.production.example .env.production
```

Valores clave en `.env.production`:

```env
POSTGRES_DB=auluniva
POSTGRES_USER=auluniva_owner
POSTGRES_PASSWORD=<clave_fuerte_propietario>
AULUNIVA_APP_PASSWORD=<clave_fuerte_api>

NODE_ENV=production
WEB_BIND_HOST=127.0.0.1
WEB_PORT=3000
WEB_ORIGIN=https://auluniva.tu-dominio.edu
SETUP_TOKEN=<token_aleatorio_32_a_128_chars_solo_para_registro_inicial>
```

> **Importante:** con `NODE_ENV=production`, la API exige `WEB_ORIGIN` con esquema `https://` y emite cookies con `Secure` y prefijo `__Host-`. Coloca un proxy inverso TLS (Nginx, Caddy, Traefik o balanceador del proveedor) delante de `127.0.0.1:${WEB_PORT}`.
> Para una prueba local sin TLS (solo verificación en equipo local), puedes usar temporalmente `NODE_ENV=development` y `WEB_ORIGIN=http://127.0.0.1:<WEB_PORT>`.

### Paso 2 — Construir imágenes, migrar automáticamente y levantar servicios

El servicio `migrate` se ejecuta automáticamente cuando `postgres` está saludable y debe terminar con código `0` antes de que arranque `api`:

```bash
docker compose -f compose.prod.yaml --env-file .env.production up --build -d --wait
```

Comprueba que `postgres`, `api` y `web` estén `healthy` y que `migrate` haya salido limpiamente:

```bash
docker compose -f compose.prod.yaml --env-file .env.production ps
```

### Paso 3 — Verificar salud y usuario no root

```bash
curl http://127.0.0.1:3000/api/v1/health/ready
# Respuesta esperada: {"api":"available","database":"available","checkedAt":"..."}

docker exec auluniva-prod-api-1 whoami
docker exec auluniva-prod-web-1 whoami
# Salida esperada en ambos: node
```

### Paso 4 — Inicialización (cuenta inicial o demo)

- **Producción real:** abre `https://auluniva.tu-dominio.edu/instalacion`, registra la institución y el primer administrador con `SETUP_TOKEN`, luego vacía `SETUP_TOKEN` en `.env.production` y reinicia `api` (`docker compose -f compose.prod.yaml --env-file .env.production up -d api`).
- **Entorno de demostración (solo si `POSTGRES_DB` empieza por `auluniva_`):**
  ```bash
  docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
  ```

### Paso 5 — Detener servicios (conservando volúmenes persistentes)

```bash
docker compose -f compose.prod.yaml --env-file .env.production down
```

_(No uses `-v` en producción: eliminaría los volúmenes `postgres_prod_data` y `files_prod_data`.)_

---

## Si la administración pierde el acceso

Para estudiantes y docentes usa «Restablecer acceso» en la aplicación. Si nadie puede entrar como administración, quien opera el servidor cambia la contraseña por consola. Requiere acceso a las credenciales del propietario de PostgreSQL: protege ese acceso como la propia administración.

El comando lista las cuentas, pide el correo y la contraseña nueva dos veces (15 a 128 caracteres, no se muestra al escribirla), la cambia, **cierra todas las sesiones de esa cuenta**, anula sus enlaces de restablecimiento pendientes y reinicia los contadores de intentos de todas las cuentas. No crea cuentas ni activa las pendientes.

### Instalación local

Con PostgreSQL en marcha, las migraciones aplicadas y `apps/api/.env.migration` configurado, desde la raíz del repositorio:

```bash
pnpm admin:reset-password
```

Si la variable `MIGRATION_DATABASE_URL` ya está definida en la terminal, tiene prioridad sobre el archivo: comprueba a qué base apunta antes de continuar.

### Instalación con Docker Compose

Con la misma carpeta, los mismos archivos Compose y el mismo nombre de proyecto que usa la instalación:

```bash
docker compose -f compose.prod.yaml --env-file .env.production build migrate
docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/reset-password.mjs
```

En el VPS añade `-f compose.vps.yaml` antes de `--env-file` en ambos comandos. `build migrate` actualiza la imagen que contiene el comando. Ejecútalo desde una terminal interactiva; en la imagen no hay `pnpm`, por eso se llama con `node`. Si instalaste con otro nombre de proyecto, añade el mismo `-p`.

Después entra en `/acceso` y comprueba el acceso. Anota fuera del sistema quién hizo la recuperación y cuándo: este comando no deja un registro de auditoría.
