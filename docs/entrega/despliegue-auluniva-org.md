# Publicar Auluniva en auluniva.org

Preparación revisable: **no se ha ejecutado el despliegue, modificado DNS ni abierto puertos**. Elige una de las dos opciones. Las cuentas demo son públicas; esta instalación debe contener únicamente datos ficticios.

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

Referencias oficiales: [Docker en Ubuntu](https://docs.docker.com/engine/install/ubuntu/), [combinación de Compose](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/), [HTTPS automático de Caddy](https://caddyserver.com/docs/automatic-https), [proxy de Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) y [túneles locales con nombre](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/create-local-tunnel/).
