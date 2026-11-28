# Rendimiento de Auluniva

Fecha UTC: 2026-11-28T05:31:21.100Z

Generador: win32 10.0.26300, x64, Node v24.21.0; AMD Ryzen 5 8500G w/ Radeon 740M Graphics , 12 CPU lógicas, 31.1 GiB RAM.

Destino: http://127.0.0.1:3400. Conexiones: 20. Duración solicitada: 15 s por ruta. HTTP/1.1, pipelining 1, rutas secuenciales, una sesión demo compartida.

Estado: completado sin errores HTTP o de conexión.

| Ruta                     | p50 ms | p95 ms | p99 ms |   req/s | Respuestas | Errores | Timeouts | HTTP distinto de 200 | Duración real s |
| ------------------------ | -----: | -----: | -----: | ------: | ---------: | ------: | -------: | -------------------: | --------------: |
| /api/v1/health/ready     |   8.58 |  14.11 |  21.17 | 2219.87 |      33290 |       0 |        0 |                    0 |           15.01 |
| /                        |  62.47 |  95.88 | 154.08 |  297.34 |       4460 |       0 |        0 |                    0 |           15.08 |
| /api/v1/courses          |  88.09 | 109.75 | 123.08 |  222.00 |       3330 |       0 |        0 |                    0 |           15.05 |
| /aula                    |  52.71 |  80.29 | 119.30 |  359.47 |       5392 |       0 |        0 |                    0 |           15.09 |
| /api/v1/courses/overview | 120.19 | 157.83 | 181.99 |  160.67 |       2410 |       0 |        0 |                    0 |           15.07 |

Percentiles de respuestas HTTP 200 observadas por el evento response de autocannon, con resolución de 0,01 ms y rango más próximo. No se sustituye p95 por p97,5. req/s incluye todas las respuestas; los timeouts son un subconjunto de errores.

Se hace una petición previa por ruta; no hay calentamiento sostenido. No se siguen redirecciones en la comprobación previa. El HTML de /aula no incluye la ejecución de JavaScript: por eso se mide además /courses/overview. No mide renderizado, usuarios concurrentes distintos ni escrituras. El equipo descrito es el generador; si el servidor es remoto, su hardware no se puede deducir. Compartir equipo con el servidor afecta los resultados.

Referencia de la API: https://github.com/mcollina/autocannon#instance-events

## Condiciones de esta medición

Medición del 28 de noviembre de 2026 sobre la rama `ronda12/api-calidad` con `main` integrado. No es una medición de auluniva.org.

- Pila local aislada `auluniva-perf` en Docker Desktop (Windows), con las imágenes de producción de `compose.prod.yaml`, sin Caddy ni TLS.
- La API se ejecutó con `NODE_ENV=development` porque en producción exige un origen HTTPS. La web se ejecutó en modo producción.
- Datos: semilla de demostración (6 estudiantes y 3 cursos). Con más datos las rutas de cursos serán más lentas.
- El generador y el servidor compartieron el mismo equipo, con otras aplicaciones de escritorio abiertas.

Para repetirla, con un archivo de entorno propio fuera de Git que fije `WEB_PORT=3400`, `WEB_ORIGIN=http://127.0.0.1:3400`, `NODE_ENV=development` y `POSTGRES_DB=auluniva_perf`:

```powershell
docker compose -p auluniva-perf -f compose.prod.yaml --env-file <archivo> up -d --build --wait
docker compose -p auluniva-perf -f compose.prod.yaml --env-file <archivo> run --rm --no-deps migrate node apps/api/scripts/seed-demo.mjs
pnpm.cmd perf:check http://127.0.0.1:3400 --connections 20 --duration 15
docker compose -p auluniva-perf -f compose.prod.yaml --env-file <archivo> down
```

`pnpm perf:check` reemplaza este archivo completo, incluida esta sección.
