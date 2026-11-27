# Plan B: demostración local sin internet

## Preparación obligatoria antes del día de la presentación

Los tres comandos de emergencia funcionan con imágenes ya construidas y disponibles localmente. Construirlas por primera vez puede necesitar internet.

En el equipo de presentación:

1. Instalar y arrancar Docker con Compose v2.
2. Copiar `.env.production.example` a `.env.demo-local`, fuera de Git.
3. Reemplazar las dos contraseñas de ejemplo y configurar:

```
POSTGRES_DB=auluniva_demo
NODE_ENV=development
WEB_BIND_HOST=127.0.0.1
WEB_PORT=3400
WEB_ORIGIN=http://127.0.0.1:3400
SWAGGER_ENABLED=false
```

Conservar también POSTGRES_USER, POSTGRES_PASSWORD, AULUNIVA_APP_PASSWORD y SETUP_TOKEN de la plantilla, con valores locales apropiados.

El puerto 3400 evita interferir con la aplicación de desarrollo en 3000/3001. NODE_ENV=development se aplica a la API para permitir la cookie de sesión sobre HTTP local; las imágenes siguen siendo las construidas con los Dockerfiles de producción.

Construir y arrancar previamente:

```
docker compose -p auluniva-demo-local -f compose.prod.yaml --env-file .env.demo-local up --build -d --wait
```

Sembrar los datos demo con el segundo comando de emergencia y comprobar las tres cuentas. Desconectar internet y ensayar el recorrido completo. Mantener el mismo nombre de proyecto Compose para reutilizar imágenes y volúmenes.

## Emergencia: tres comandos

Desde la raíz del repositorio, con Docker encendido:

```
docker compose -p auluniva-demo-local -f compose.prod.yaml --env-file .env.demo-local up --no-build --pull never -d --wait
docker compose -p auluniva-demo-local -f compose.prod.yaml --env-file .env.demo-local run --rm --no-deps --pull never migrate node apps/api/scripts/seed-demo.mjs
start http://127.0.0.1:3400/acceso
```

Ejecutarlos en orden y continuar solo si el anterior termina bien. El segundo es idempotente: prepara los datos ausentes, pero no reinicia intentos ni elimina modificaciones anteriores.

## Si no arranca

```
docker compose -p auluniva-demo-local -f compose.prod.yaml --env-file .env.demo-local ps -a
docker compose -p auluniva-demo-local -f compose.prod.yaml --env-file .env.demo-local logs --tail 80 migrate api web
```

Si falta una imagen, el equipo no quedó preparado para trabajar sin internet. No intentar resolverlo borrando volúmenes. Para detener conservando los datos, usar `down` sin `-v`.

Estado: procedimiento preparado a partir del Compose del repositorio; pendiente de ejecución y ensayo sin conexión.
