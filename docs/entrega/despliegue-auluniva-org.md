# Publicar Auluniva en auluniva.org

La opción VPS está **desplegada** en https://auluniva.org desde el 27 de noviembre de 2026; la sección 6 registra lo hecho y los comandos de operación. Las secciones 1 a 4 describen la preparación general. La instalación debe contener únicamente datos ficticios.

## 1. Configuración común

1. Usa la rama revisada y el `pnpm-lock.yaml` actualizado. El servicio `migrate` aplica las migraciones antes de que arranque la API.
2. Copia `.env.production.example` a `.env.production`, fuera del control de versiones. Sustituye ambas contraseñas por valores aleatorios distintos, por ejemplo con `openssl rand -hex 32`. El script VPS lo hace automáticamente al crear un archivo nuevo.
3. Para una demo, usa estos valores; conserva tus contraseñas privadas:

   ```dotenv
   POSTGRES_DB=auluniva_demo
   POSTGRES_USER=auluniva_owner
   POSTGRES_PASSWORD=REEMPLAZAR_POR_HEX_ALEATORIO
   AULUNIVA_APP_PASSWORD=REEMPLAZAR_POR_OTRO_HEX_ALEATORIO
   NODE_ENV=production
   WEB_BIND_HOST=127.0.0.1
   WEB_PORT=3000
   WEB_ORIGIN=https://auluniva.org
   SWAGGER_ENABLED=false
   SETUP_TOKEN=
   ```

La demo pública usa exactamente `POSTGRES_DB=auluniva_demo`, igual que las dos plantillas de producción y el script VPS. El script comprueba el valor efectivo de Compose antes de iniciar servicios o migraciones y rechaza un entorno anterior con otro nombre. Cambiar la variable no crea una base nueva dentro de un volumen ya inicializado: para una demo nueva conserva los volúmenes anteriores y usa otro nombre de proyecto Compose, como se explica en la sección 4.

4. No expongas PostgreSQL ni la API directamente a Internet. `compose.prod.yaml` solo publica la web en loopback. El proxy o túnel es la entrada HTTPS.
5. La API ya exige un origen HTTPS en producción. Emite `__Host-auluniva_session` con `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` y sin `Domain`. El proxy conserva `Origin`; la API no necesita inferir seguridad de `X-Forwarded-Proto` para emitir la cookie.
6. `SWAGGER_ENABLED=false` es el valor de producción por defecto. Si el responsable decide publicar la documentación, cámbialo a `true` y recrea `api`. Habilitar Swagger no concede acceso a datos ni altera los permisos. [Uso de Swagger y Postman](api.md).

## 2. Opción VPS Ubuntu con Caddy

### Requisitos

- VPS Ubuntu compatible con Docker Engine, acceso SSH y permisos `sudo`.
- Dominio auluniva.org bajo tu control. Registro A hacia la IPv4 del VPS; configura AAAA solo si IPv6 también llega al servidor.
- Puertos TCP 80 y 443 accesibles, además del puerto SSH que uses. UDP 443 es opcional para HTTP/3. No expongas 3001 ni 5432.
- Una URL real del repositorio accesible desde el VPS. No se incluye una URL GitHub inventada: sustituye `URL_REAL_DEL_REPOSITORIO`.

### Preparación automatizada

1. Copia o clona el repositorio revisado en el VPS. Si necesitas Git:

   ```bash
   sudo apt-get update
   sudo apt-get install -y git
   git clone URL_REAL_DEL_REPOSITORIO auluniva-source
   cd auluniva-source
   ```

2. Revisa `deploy/vps-setup.sh`, `deploy/Caddyfile` y los dos Compose. El script instala Docker desde el repositorio oficial de Docker para Ubuntu si falta Docker/Compose, clona en el destino si no existe, genera contraseñas aleatorias y crea `.env.production` con permisos 600 únicamente si todavía no existe. No sobrescribe un `.env.production` anterior ni hace `git pull` automático en un clon existente.
3. Ejecuta, cuando decidas publicar:

   ```bash
   sudo bash deploy/vps-setup.sh URL_REAL_DEL_REPOSITORIO /opt/auluniva
   ```

   El script levanta la pila, ejecuta las migraciones mediante el servicio previo y siembra los datos demo. Requiere que el destino contenga esta entrega y que la base se llame `auluniva_*`. Está pensado para la demo; no para inicializar una institución con datos reales.

### Preparación manual equivalente

1. Dentro del clon de despliegue, prepara `.env.production` como en la sección 1.
2. Comprueba la composición y Caddy:

   ```bash
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production config --quiet
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production run --rm --no-deps caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   ```

3. Arranca y siembra:

   ```bash
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production up --build -d --wait
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
   ```

4. Comprueba servicios y certificados:

   ```bash
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production ps
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production logs --tail 80 caddy api
   curl --fail https://auluniva.org/api/v1/health/ready
   ```

5. Desde un clon con Node 24 y dependencias instaladas, valida el sitio con `pnpm demo:check https://auluniva.org`. El comando usa la cuenta estudiantil demo, consulta sus cursos y cierra la sesión de comprobación. Un fallo devuelve código 1.

6. Abre `https://auluniva.org`, inicia sesión con una cuenta demo, recarga una página privada y cierra sesión. En las herramientas del navegador verifica la cookie segura y que las peticiones privadas usan el mismo origen. Un `Origin` ajeno o la ausencia de `X-Auluniva-Client: web` debe producir 403 en una mutación. Las credenciales demo están en [cuentas-demo.md](../sprint/cuentas-demo.md).

### IP real de las personas detrás de Caddy

La API limita los intentos de acceso, activación, cambio de contraseña y restablecimiento por dirección (20 cada diez minutos). Detrás de Caddy, sin más ajustes, todas las personas tendrían la dirección del proxy y compartirían ese cupo.

`compose.vps.yaml` activa `TRUST_PROXY=true` en `api`. Con ello la API toma la dirección de `X-Forwarded-For`, confiando en **un solo salto**: la última dirección de la cabecera, que es la que escribe el proxy conectado directamente. Caddy descarta por defecto la `X-Forwarded-For` que envíe el navegador.

La variable está desactivada por defecto (admite `true` o `false`) y entonces la cabecera se ignora. Actívala solo si a la API se llega **únicamente** a través de tu proxy: si alguien puede conectarse directamente, podría inventar la dirección y esquivar el límite. No publiques el puerto 3001.

Si pones otro proxy o la red de Cloudflare **delante** de Caddy, la API verá la dirección de ese intermediario; hace falta configurar `trusted_proxies` en Caddy y comprobarlo antes de confiar en el límite. Comprobación tras desplegar: dos personas en redes distintas no deben compartir el bloqueo.

`compose.vps.yaml` amplía `compose.prod.yaml` mediante los dos argumentos `-f`, en ese orden. Caddy conserva la ruta `/api/*` hacia `api:3001`; el resto va a `web:3000`. No se elimina `/api` con `handle_path`. Los volúmenes `caddy_data` y `caddy_config` conservan el estado TLS; PostgreSQL y archivos conservan sus propios volúmenes.

## 3. Opción PC con túnel de Cloudflare con nombre

Esta opción publica el mismo Compose sin abrir puertos entrantes. La PC y `cloudflared` deben permanecer encendidos. Requiere que auluniva.org esté en tu cuenta de Cloudflare. No se ejecuta Caddy en esta opción.

1. Instala `cloudflared` siguiendo la [guía oficial](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/). Usa el ejecutable oficial para tu sistema.
2. Prepara `.env.production` con `NODE_ENV=production`, `WEB_ORIGIN=https://auluniva.org` y `POSTGRES_DB=auluniva_demo`. En la PC que ya tiene Auluniva en 3000/3001, usa **`WEB_PORT=3100`** para conservar esa instancia.
3. Levanta y siembra la pila. En PowerShell y Linux:

   ```bash
   docker compose -f compose.prod.yaml --env-file .env.production up --build -d --wait
   docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
   ```

4. Autentica el conector y crea el túnel con nombre. Estos comandos requieren tu aprobación y sesión en Cloudflare cuando los ejecutes:

   ```bash
   cloudflared tunnel login
   cloudflared tunnel create auluniva-org
   cloudflared tunnel route dns auluniva-org auluniva.org
   ```

   Si el dominio ya tiene un registro incompatible, revisa y cambia ese registro desde Cloudflare; no fuerces su reemplazo a ciegas. Apunta el UUID que devuelve `create`.

5. Crea el archivo **fuera del repositorio**, en `%USERPROFILE%\.cloudflared\config.yml` (Windows) o `~/.cloudflared/config.yml` (Linux):

   ```yaml
   tunnel: UUID_DEVUELTO_POR_CLOUDFLARED
   credentials-file: 'C:\Users\TU_USUARIO\.cloudflared\UUID_DEVUELTO_POR_CLOUDFLARED.json'
   ingress:
     - hostname: auluniva.org
       service: http://127.0.0.1:3100
     - service: http_status:404
   ```

   En Linux cambia `credentials-file` por la ruta absoluta `/home/TU_USUARIO/.cloudflared/UUID_DEVUELTO_POR_CLOUDFLARED.json`. Usa el mismo puerto que `WEB_PORT`. Nunca subas el JSON de credenciales ni `cert.pem` a Git.

6. Valida y ejecuta. Windows PowerShell:

   ```powershell
   cloudflared tunnel --config "$env:USERPROFILE\.cloudflared\config.yml" ingress validate
   cloudflared tunnel --config "$env:USERPROFILE\.cloudflared\config.yml" run auluniva-org
   ```

   Linux:

   ```bash
   cloudflared tunnel --config "$HOME/.cloudflared/config.yml" ingress validate
   cloudflared tunnel --config "$HOME/.cloudflared/config.yml" run auluniva-org
   ```

7. En esta opción deja `TRUST_PROXY` sin activar: la web reenvía las peticiones a la API y todas las personas comparten el límite de intentos por dirección. Verifica `https://auluniva.org/api/v1/health/ready`, acceso y cierre de sesión. El túnel apunta a la web, que reenvía `/api/v1` y `/api/docs` a la API interna. El tramo público usa HTTPS; el enlace HTTP local a loopback no justifica desactivar cookies seguras. No uses la IP local para iniciar sesión con configuración de producción.
8. Para mantenerlo tras reinicios, instala `cloudflared` como servicio siguiendo la [documentación de ejecución como servicio](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/local-management/as-a-service/). Prueba primero el comando en primer plano. Protege las credenciales con permisos del usuario del servicio.

## 4. Volver a sembrar y restablecer la demo

1. Para completar los datos demo que falten, vuelve a ejecutar el sembrado:

   ```bash
   docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
   ```

   En VPS añade `-f compose.vps.yaml` antes de `--env-file`.

2. Para restablecer el progreso antes de un ensayo, ejecutar explícitamente:

   ```bash
   docker compose -f compose.prod.yaml --env-file .env.production run --rm migrate node apps/api/scripts/reset-demo.mjs --yes
   ```

   En VPS añadir `-f compose.vps.yaml` antes de `--env-file`. Construir primero las imágenes de esta revisión. En desarrollo: `pnpm demo:reset --yes`, leyendo el propietario desde `apps/api/.env.migration`.

   El reinicio exige `--yes`, nombre de base `auluniva_*`, institución activa con código `demo` y únicamente las ocho cuentas demo conocidas. Rechaza cuentas ajenas o compartidas con otra institución. En una base vacía ya migrada inicializa la demo. Borra y vuelve a sembrar, en una sola transacción, tareas, cuestionarios, intentos, entregas, notas, categorías del libro y foros de los cursos `SIS-112`, `SIS-211` y `SIS-122`; también restablece las notificaciones de las cuentas demo. Renueva plazos, credenciales y accesos demo; Ana queda sin intentos consumidos y se conservan los intentos de ejemplo de otros estudiantes. Revoca sus sesiones: volver a iniciar sesión después. No elimina cursos adicionales, personalización, cuentas, materiales ni archivos físicos. Los adjuntos de ensayos pueden quedar almacenados sin vínculo; no es un limpiador de archivos. El límite de acceso por IP no se borra: si responde 429 tras muchos ensayos, esperar su ventana de diez minutos.

   El sembrado ordinario sigue siendo idempotente y no reinicia el progreso. Usar el reinicio únicamente en la instalación ficticia y durante una pausa de la demo; no equivale a restaurar una copia de seguridad institucional.

3. Para empezar con una demo totalmente nueva sin borrar la anterior, usa un proyecto Compose nuevo y conserva `POSTGRES_DB=auluniva_demo`. La base vive en el contenedor y volumen del nuevo proyecto. Guarda el archivo de entorno y nombre de proyecto anteriores, y detén el proyecto anterior sin `-v`. Ejemplo para VPS, durante una ventana de mantenimiento:

   ```bash
   docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production down
   docker compose -p auluniva-demo-nueva -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production up --build -d --wait
   docker compose -p auluniva-demo-nueva -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production run --rm migrate node apps/api/scripts/seed-demo.mjs
   ```

   El nombre de proyecto nuevo crea volúmenes nuevos. Conserva el nombre de proyecto y el archivo de entorno anterior para poder recuperarlo. No uses este procedimiento repetidamente como tarea programada: en VPS también crea estado TLS nuevo, sujeto a los límites del emisor de certificados.

4. Comprueba las tres cuentas de demo, un curso, un archivo, una entrega y las notas antes de anunciar el restablecimiento. No elimines volúmenes para resolver fallos locales.

### Contraseñas privadas de administración y docencia

Las contraseñas con las que se siembra la demo son fijas y figuran en el repositorio. En una instalación publicada mantén `PUBLIC_DEMO_ACCOUNTS=false` y, **inmediatamente después de sembrar, y de nuevo después de cada reinicio de la demo** (`reset-demo.mjs` vuelve a poner las contraseñas iniciales), cambia las de `admin@demo.auluniva.test` y `docente@demo.auluniva.test`. La persona responsable las teclea; no se pasan por chat, archivos ni argumentos de un comando.

Desde su equipo, en una terminal interactiva, ejecuta el comando **dos veces**, una por cuenta:

```bash
ssh -t -i ~/.ssh/auluniva_vps -p 22022 root@153.79.249.136 "cd /opt/auluniva && docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production run --rm migrate node apps/api/scripts/reset-password.mjs"
```

El comando lista las cuentas, pide el correo y la contraseña nueva dos veces (15 a 128 caracteres, no se muestra), cierra las sesiones de esa cuenta y anula sus enlaces de restablecimiento. Usa una contraseña distinta para cada cuenta y comprueba el acceso en `https://auluniva.org/acceso`. Las cuentas se entregan en privado.

Con `PUBLIC_DEMO_ACCOUNTS=true` la portada publica las tres contraseñas iniciales, incluida la de administración: no lo actives en esta instalación.

## 5. Actualizar y conservar evidencia

1. Haz copias privadas de PostgreSQL y del volumen de archivos; prueba la restauración en otra instalación.
2. Trae únicamente commits revisados, revisa variables/migraciones y vuelve a ejecutar `up --build -d --wait` con el mismo proyecto y archivos Compose.
3. Comprueba salud y sesión antes de dar la actualización por terminada. No publiques `.env`, tokens, logs con credenciales ni copias de datos reales.

## 6. Instalación en producción: auluniva.org

### Servidor

- Spaceship Standard 2: 2 vCPU, 4 GiB, Ubuntu 24.04.5, IP 153.79.249.136, usuario `root`.
- **SSH en el puerto 22022**, no en el 22. Solo con clave: contraseña desactivada en `/etc/ssh/sshd_config.d/00-auluniva.conf` (`PasswordAuthentication no`, `PermitRootLogin prohibit-password`). El archivo debe leerse **antes** que `00-custom.conf` del proveedor: en `sshd` gana el primer valor. No se tocaron `00-custom.conf` ni `/opt/starlight`.
- La contraseña de `root` se conserva para la consola web de Spaceship. La clave `~/.ssh/auluniva_vps` del equipo de despliegue no tiene frase de paso: añade una (`ssh-keygen -p -f ~/.ssh/auluniva_vps`) y registra una segunda clave de respaldo.
- `ufw`: entrada denegada salvo 22022/tcp, 80/tcp, 443/tcp y 443/udp. Docker publica puertos al margen de `ufw`; el Compose solo publica 80 y 443, y la web en loopback.
- 2 GB de swap en `/swapfile`. Docker 29.10.1 y Compose 5.8.1 desde el repositorio oficial.

### Lo hecho

- Código enviado con `git archive` (finales LF) a `/opt/auluniva`; el servidor no tiene clon ni credenciales del repositorio. Revisión en `/opt/auluniva/REVISION`: `a29a170`. No se usó `deploy/vps-setup.sh`.
- `.env.production` (permisos 600) con secretos generados en el servidor. `POSTGRES_DB=auluniva_demo`, `WEB_ORIGIN=https://auluniva.org`, `TRUST_PROXY=true`, `SWAGGER_ENABLED=true`, `PUBLIC_DEMO_ACCOUNTS=false`.
- Imágenes compiladas en el servidor, 36 migraciones aplicadas, demo sembrada (administración, docente, 6 estudiantes, 3 cursos).
- Certificados de Let's Encrypt para `auluniva.org` y `www`, válidos hasta el 25 de febrero de 2027; Caddy los renueva.
- `Strict-Transport-Security: max-age=31536000` en ambos nombres, sin `includeSubDomains` ni `preload` (commit `f832eb2`), comprobado desde fuera. **El repositorio ya tiene otro valor** (seis meses con `includeSubDomains`, commit `f430a18`) que todavía no está en el servidor: ver «HSTS: pendiente de aprobación».

### Comprobado desde fuera

- HTTPS válido. `http` redirige a `https` (308) y `www` al dominio principal (301) conservando la ruta.
- `/api/v1/health/ready`, `/api/docs` (139 operaciones) y OpenAPI responden; una ruta privada sin sesión da 401 y un `Origin` ajeno 403.
- Responden solo 80, 443 y 22022; no responden 22, 3000, 3001, 5432 ni 5433.
- Ni páginas, JavaScript, documentación ni OpenAPI contienen las contraseñas demo ni los correos de administración y docencia.
- Sin errores en los registros de `api` y `caddy`; contenedores con `restart: unless-stopped`.

### Pendiente o sin comprobar

- Cambiar las contraseñas de administración y docencia (sección 4) y entrar con la cuenta de estudiante: lo hace la persona responsable.
- No se reinició el servidor después de levantar la aplicación.
- En el servidor no se han probado la actualización, la vuelta atrás, el reinicio de la demo, la restauración ni la copia de respaldos con `scp`. Sí en el simulacro local descrito abajo.

### Comandos de operación

Entrar al servidor y definir el Compose (en cada sesión):

```bash
ssh -i ~/.ssh/auluniva_vps -p 22022 root@153.79.249.136
cd /opt/auluniva
C="docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production"
```

#### Estado, registros y reinicios

```bash
$C ps
$C logs --tail 100 -f api web caddy
curl -s http://127.0.0.1:3000/api/v1/health/ready
$C restart
$C up -d --wait
```

Los contenedores usan `restart: unless-stopped`: si el proceso principal cae, Docker los levanta solo. Un contenedor detenido a mano con `stop` no vuelve hasta que se inicie. La API arranca aunque la base no esté: responde 503 y se recupera cuando la base vuelve.

#### Respaldo

```bash
umask 077; mkdir -p /root/respaldos; marca=$(date +%F-%H%M)
$C exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > /root/respaldos/base-$marca.dump
$C exec -T api tar -cz -C /data/files . > /root/respaldos/archivos-$marca.tar.gz
ls -lh /root/respaldos
```

Copia ambos fuera del servidor con `scp -P 22022 -i ~/.ssh/auluniva_vps root@153.79.249.136:/root/respaldos/* DESTINO` y guarda aparte, en privado, `.env.production`. El respaldo contiene las contraseñas (como hash) y las sesiones del momento en que se hizo.

#### Restaurar sobre la instalación existente

No borra la base actual: la renombra. Sustituye `MARCA` por la del respaldo.

```bash
$C stop web api
ahora=$(date +%Y%m%d%H%M)
$C exec -T -e MARCA=$ahora postgres sh -c 'psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -c "ALTER DATABASE \"$POSTGRES_DB\" RENAME TO \"${POSTGRES_DB}_antes_$MARCA\"" -c "CREATE DATABASE \"$POSTGRES_DB\"" -c "GRANT CONNECT ON DATABASE \"$POSTGRES_DB\" TO auluniva_app"' < /dev/null
$C exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --exit-on-error' < /root/respaldos/base-MARCA.dump
$C run --rm --no-deps -T api tar -xz -C /data/files < /root/respaldos/archivos-MARCA.tar.gz
$C up -d --wait
```

Si `pg_restore` falla, no continúes: la base anterior sigue con el nombre `…_antes_`. Los archivos subidos después del respaldo permanecen en el volumen. La base renombrada ocupa espacio; elimínala solo cuando hayas comprobado la restauración.

#### Restaurar en una instalación limpia

En un servidor nuevo, con el código en `/opt/auluniva` y un `.env.production` (los secretos pueden ser nuevos):

```bash
$C build
$C up -d --wait postgres
$C exec -T postgres sh -c 'until pg_isready -h 127.0.0.1 -q; do sleep 1; done'
$C exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --exit-on-error' < /root/respaldos/base-MARCA.dump
$C run --rm --no-deps -T api tar -xz -C /data/files < /root/respaldos/archivos-MARCA.tar.gz
$C up -d --wait
```

Después de cualquier restauración las contraseñas son las del respaldo: **comprueba que las de administración y docencia no sean las iniciales** y cámbialas si lo son.

#### Actualizar

El servidor no usa `git pull`: se envía la revisión desde un clon. Haz antes un respaldo. Ejecutar en **Git Bash** (PowerShell corrompe el paquete al canalizarlo), con `main` ya actualizada:

```bash
V="ssh -i ~/.ssh/auluniva_vps -p 22022 root@153.79.249.136"
$V 'mkdir /opt/auluniva.nueva'
git -c core.autocrlf=false -c core.eol=lf archive main | $V 'tar -x -C /opt/auluniva.nueva'
git rev-parse main | $V 'cat > /opt/auluniva.nueva/REVISION'
$V 'cp -p /opt/auluniva/.env.production /opt/auluniva.nueva/ && mv /opt/auluniva /opt/auluniva.$(date +%Y%m%d%H%M) && mv /opt/auluniva.nueva /opt/auluniva'
$V 'cd /opt/auluniva && C="docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production" && $C build && $C up -d --wait --force-recreate'
```

El nombre de proyecto `auluniva-prod` está fijado en el Compose, así que se conservan base, archivos y certificados. Las migraciones nuevas se aplican solas.

#### Volver a la revisión anterior

En el servidor. Elige la carpeta con `ls -d /opt/auluniva.*`:

```bash
cd /opt
mv auluniva auluniva.retirada.$(date +%Y%m%d%H%M)
mv auluniva.MARCA auluniva
cd auluniva
$C build
$C up -d --wait --force-recreate
cat REVISION
```

Las migraciones **no se revierten**. La versión anterior arranca sobre la base ya migrada si las migraciones nuevas solo añaden tablas o columnas opcionales (comprobado con la de contraseñas). Si una migración cambia o elimina algo que la versión anterior usa, además hay que restaurar el respaldo previo a la actualización.

#### Reiniciar la demo

Durante una pausa:

```bash
$C run --rm migrate node apps/api/scripts/reset-demo.mjs --yes
```

Borra el progreso de la demo y **vuelve a poner las contraseñas iniciales**: repite inmediatamente el cambio de las de administración y docencia.

Si responde «La institución contiene cuentas ajenas a la demo», alguien creó una cuenta y el reinicio no cambia nada. La aplicación no permite eliminar cuentas: restaura sobre la instalación un respaldo anterior a esa cuenta y repite el reinicio. Conviene hacer un respaldo nada más sembrar y cambiar las contraseñas. La alternativa de la sección 4 (proyecto nuevo con `-p`) obliga a añadir ese mismo `-p` a **todos** los comandos de esta sección y no se ha probado.

### HSTS: pendiente de aprobación

Cambia la cabecera del servidor de un año sin subdominios a **seis meses con `includeSubDomains`**, sin `preload`. Antes de aprobarlo confirma que **todos** los subdominios de `auluniva.org` sirven HTTPS (o que no hay ninguno): los navegadores que visiten el sitio rechazarán HTTP en ellos durante seis meses. Sintaxis validada en local con Caddy 2.11.9.

En Git Bash, desde el clon:

```bash
V="ssh -i ~/.ssh/auluniva_vps -p 22022 root@153.79.249.136"
# 1. Solo lectura: las dos sumas deben coincidir
git show f832eb2:deploy/Caddyfile | sha256sum
$V 'sha256sum /opt/auluniva/deploy/Caddyfile'
# 2. Subir como archivo nuevo y validar
git show f430a18:deploy/Caddyfile | $V 'cat > /opt/auluniva/deploy/Caddyfile.nuevo'
$V 'cd /opt/auluniva && docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production run --rm --no-deps -T -v /opt/auluniva/deploy/Caddyfile.nuevo:/tmp/Caddyfile:ro caddy caddy validate --config /tmp/Caddyfile --adapter caddyfile < /dev/null'
# 3. Solo si dice «Valid configuration»: copia, sustitución y recarga sin cortar el servicio
$V 'cd /opt/auluniva && cp -p deploy/Caddyfile deploy/Caddyfile.anterior && cat deploy/Caddyfile.nuevo > deploy/Caddyfile && rm deploy/Caddyfile.nuevo && docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile < /dev/null'
# 4. Comprobar
curl -sSI https://auluniva.org | grep -i strict-transport
curl -sSI https://www.auluniva.org | grep -iE 'strict-transport|location'
```

Vuelta atrás: `$V 'cd /opt/auluniva && cat deploy/Caddyfile.anterior > deploy/Caddyfile && docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile < /dev/null'`. Une `f430a18` a `main` antes de la próxima actualización o se enviará el valor anterior.

### Simulacro local de operaciones (27 de noviembre de 2026)

Con `compose.prod.yaml` en proyectos separados (`auluniva-drill` en 3500 y `auluniva-drill-clean` en 3501), base `auluniva_demo`, `NODE_ENV=development` y sin Caddy ni TLS. No se tocaron las bases ni los contenedores de desarrollo.

| Ensayo | Resultado |
| --- | --- |
| Respaldo de base y archivos | Correcto |
| Actualización de `f1b1afc` a `f430a18` | Aplicó 1 migración; entrega y adjunto del estudiante intactos |
| Vuelta a `f1b1afc` sobre la base migrada | Arrancó, 0 migraciones aplicadas; datos intactos |
| Restauración en instalación limpia con secretos nuevos | Entran estudiante, docencia y administración; entrega presente y adjunto idéntico byte a byte |
| Reinicio de la demo | Borró la entrega y repuso la contraseña inicial de administración |
| Reinicio con una cuenta ajena | Rechazado sin cambiar nada |
| Restauración sobre la instalación existente | Datos recuperados, base anterior conservada; el reinicio volvió a funcionar |
| Caída del proceso de `api`, `web` y `postgres` | Cada uno volvió solo y sano en 6 o 7 segundos |
| `api` iniciada sin base | 503 y recuperación al volver la base, sin reiniciarla |
| Cabecera HSTS nueva con un Caddy temporal en HTTP | Presente en portada, API, documentación y redirección de `www` |

**No cubierto:** reinicio del servidor o del servicio Docker (afectaría a otros contenedores), Compose con Caddy y certificados, ni los comandos a través de SSH. El reinicio de la demo se ejecutó con el script de `demo:reset` dentro del contenedor, no con `pnpm demo:reset`, que usa la base de desarrollo.

Referencias oficiales: [Docker en Ubuntu](https://docs.docker.com/engine/install/ubuntu/), [combinación de Compose](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/), [HTTPS automático de Caddy](https://caddyserver.com/docs/automatic-https), [proxy de Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) y [túneles locales con nombre](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/create-local-tunnel/).
