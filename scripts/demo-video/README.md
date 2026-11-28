# Video demo automatizado

Graba el recorrido de [el guion de demostración](../../docs/entrega/guion-demo.md) a 1920x1080 con Playwright (Chromium) y lo monta con ffmpeg en un MP4 H.264 (`veryfast`, CRF 23) con subtítulos incrustados y un `.srt` aparte. Solo trabaja contra la instalación local: se niega a usar un PostgreSQL que no esté en `127.0.0.1` o `localhost`.

## Requisitos

- Node y pnpm del repositorio, con `pnpm install` ya ejecutado.
- PostgreSQL local en marcha (`docker compose up -d`).
- `apps/api/.env`, `apps/api/.env.migration` y `apps/web/.env.local` configurados.
- `ffmpeg` en el `PATH`, o su ruta en `FFMPEG_PATH`.
- Puertos 3300 (web) y 3301 (API) libres.
- Playwright instalado fuera del lockfile, en una carpeta ignorada por Git. Solo la primera vez, desde la raíz:

```powershell
npm.cmd install --prefix video-out/herramientas playwright@1.65.1
```

```powershell
.\video-out\herramientas\node_modules\.bin\playwright.cmd install chromium
```

## Regenerar el video

```powershell
pnpm.cmd exec node scripts/demo-video/grabar.mjs
```

El script hace todo en orden y apaga sus servidores al terminar, también si falla:

1. Compila la API y la web (`--sin-compilar` reutiliza la compilación anterior).
2. Crea si falta la base `auluniva_claude_video`, aplica las migraciones, ejecuta `pnpm demo:reset --yes` y `seed-semestre.mjs`.
3. Levanta la API y la web en 3301 y 3300.
4. Graba los segmentos, los une y escribe el `.srt`.
5. Extrae un fotograma cada 30 segundos para revisarlos.

Tarda unos diez minutos. Usa una base propia porque `demo:reset` rechaza una base de desarrollo que tenga cuentas ajenas a la demo, y así no se borra nada de ella.

Para probar solo una parte, `--solo=docente,api` graba esos segmentos en `ensayo-parcial.mp4` sin tocar el video final. Para ensayar a mano la misma instancia, este comando la deja encendida hasta pulsar Ctrl+C:

```powershell
pnpm.cmd exec node scripts/demo-video/entorno.mjs
```

## Salida (`video-out/`, ignorada por Git)

| Ruta                | Contenido                              |
| ------------------- | -------------------------------------- |
| `auluniva-demo.mp4` | Video final                            |
| `auluniva-demo.srt` | Los mismos subtítulos del video        |
| `revision/`         | Un fotograma cada 30 segundos          |
| `partes/`           | Segmentos intermedios                  |
| `descargas/`        | CSV exportado durante la grabación     |
| `registros/`        | Salida de la API y la web              |
| `fallo-*.png`       | Captura del punto donde se interrumpió |

## Contraseñas

Se leen al ejecutar de [las cuentas demo locales](../../docs/sprint/cuentas-demo.md), o de `DEMO_CLAVE_ESTUDIANTE`, `DEMO_CLAVE_DOCENTE` y `DEMO_CLAVE_ADMIN` si están definidas. No están en el script, el campo se comprueba como enmascarado antes de escribir, la portada se levanta sin la sección de cuentas públicas y los errores se censuran antes de imprimirse.

## Variables opcionales

| Variable                | Valor por defecto        |
| ----------------------- | ------------------------ |
| `DEMO_VIDEO_BASE`       | `auluniva_claude_video`  |
| `DEMO_VIDEO_PUERTO_WEB` | `3300`                   |
| `DEMO_VIDEO_PUERTO_API` | `3301`                   |
| `DEMO_VIDEO_PLAYWRIGHT` | `video-out/herramientas` |
| `FFMPEG_PATH`           | `ffmpeg`                 |

`DEMO_VIDEO_BASE` debe empezar por `auluniva_`. Si cambias los puertos, compila de nuevo: la web fija la dirección de la API al compilar.

La API acepta 20 accesos por IP cada diez minutos y cada grabación usa tres. Tras muchos intentos seguidos, espera diez minutos.

## Notas del recorrido

- La pantalla de importación no tiene botón «Cancelar»: el video cancela vaciando las filas, y comprueba que no se creó ninguna cuenta.
- El CSV exportado se muestra como una tabla superpuesta construida con el archivo realmente descargado, no con una hoja de cálculo.
- SIS-215 sirve para mostrar unidades y materiales; la entrega, el cuestionario y las notas se muestran en Programación I, que es el curso con actividad sembrada.

## Archivos

| Archivo               | Función y tecnología                                          |
| --------------------- | ------------------------------------------------------------- |
| `grabar.mjs`          | Escenas del recorrido y ejecución completa (Node, Playwright) |
| `grabadora.mjs`       | Captura de pantalla, cursor humano, SRT y montaje (ffmpeg)    |
| `superposiciones.mjs` | Cursor, subtítulos, teclas y scroll suave (DOM)               |
| `entorno.mjs`         | Base local, reinicio de la demo y servidores (pg, Node)       |
