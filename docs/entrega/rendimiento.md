# Rendimiento de Auluniva

Estado al 27 de noviembre de 2026: pendiente de medición real. No hay cifras de latencia ni capacidad verificadas para esta entrega.

La instalación de autocannon se intentó, pero pnpm no pudo descargar Node 24.21.0 por un error DNS (`ENOTFOUND nodejs.org`). No se ejecutó carga sobre la aplicación local ni sobre producción.

## Ejecutar en local

Desde la raíz del repositorio, con Node 24 y pnpm disponibles:

```powershell
pnpm.cmd add -Dw autocannon --save-exact
pnpm.cmd perf:check http://127.0.0.1:3400 --connections 20 --duration 15
```

La aplicación del Plan B debe estar previamente encendida y reiniciada. Para la instancia de desarrollo del clon, sustituir la URL por `http://127.0.0.1:3100` si ese es su puerto. No se inicia ni se detiene ningún servidor automáticamente.

La ejecución reemplaza este archivo con fecha UTC, sistema, CPU, RAM y versión de Node del generador, URL, parámetros, duración real por ruta, p50/p95/p99 en milisegundos, respuestas por segundo, errores, timeouts y estados distintos de 200. Devuelve código 1 si la ejecución queda incompleta o hay errores. No escribe la cookie ni la contraseña en el informe.

Se prueban secuencialmente cinco rutas: `/api/v1/health/ready`, `/`, `/api/v1/courses`, `/aula` y `/api/v1/courses/overview`. Las tres últimas usan una sesión de Ana Quispe que se cierra al terminar. Solo se realiza un login por ejecución. La contraseña demo puede indicarse con `DEMO_PASSWORD` sin guardarla en Git.

Por defecto usa 20 conexiones y 15 segundos por ruta: unos 75 segundos más las comprobaciones previas. Las URLs remotas se rechazan salvo `--allow-remote` explícito; las remotas requieren HTTPS. No ejecutar contra producción como ensayo habitual.

Los percentiles se calculan por rango más próximo sobre las respuestas HTTP 200 observadas en el evento `response` de autocannon, con resolución de 0,01 ms. No se sustituye p95 por p97,5. Referencia: [eventos de autocannon](https://github.com/mcollina/autocannon#instance-events).

La medición HTTP no ejecuta JavaScript ni representa usuarios distintos o escrituras concurrentes. Por eso se mide también la API de datos del inicio. No hay calentamiento sostenido ni garantía de capacidad institucional; comparar con el mismo despliegue, datos y parámetros. Si servidor y generador comparten equipo, ambos compiten por recursos. El hardware del servidor remoto requiere registrarse por separado.
