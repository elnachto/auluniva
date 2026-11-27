# API: Postman y Swagger

## Postman

1. Importa [auluniva.postman_collection.json](auluniva.postman_collection.json), formato Collection v2.1. Contiene 73 solicitudes principales agrupadas por módulo.
2. Define `baseUrl` con el prefijo `/api/v1`, por ejemplo `http://127.0.0.1:3000/api/v1`. `webOrigin` debe ser exactamente el `WEB_ORIGIN` de la API. En producción usa `https://auluniva.org`.
3. Cambia `email` y `password` por las cuentas de la instalación. Los valores iniciales son la cuenta administradora demo, pública y solo apta para datos ficticios. Mantén activo el cookie jar de Postman.
4. Ejecuta **Iniciar sesión**. La API responde `signedIn: true` y `Set-Cookie`. Postman conserva la cookie en su jar; el script también guarda `sessionCookie` para inspección. No se añade manualmente otro encabezado Cookie, para evitar duplicados.
5. CSRF no usa token independiente: cada solicitud incluye `Origin: {{webOrigin}}` y `X-Auluniva-Client: web`. La cookie de producción es `__Host-auluniva_session`, solo se transmite por HTTPS.
6. Consulta cursos/unidades/actividades y copia sus IDs en las variables de colección. Las solicitudes de creación de curso, unidad y tarea guardan su ID; los borradores guardan `submissionId`. Usa siempre las versiones vigentes (`assignmentVersion`, `submissionVersion`, `unitVersion`). `accountId` representa una cuenta docente o estudiantil según el endpoint; no es el ID de usuario.
7. Ejecuta solicitudes **individualmente**. La colección reúne roles diferentes y operaciones definitivas; no constituye un flujo automático de evaluación. Cambia de sesión para entregas/intentos propios del estudiante. Para crear cuestionarios, publica el cuestionario y asigna preguntas antes de iniciar el intento.
8. Archivos usa `Body > binary`, no multipart; elige un archivo local. `x-file-name` es el nombre codificado como `encodeURIComponent`; `x-file-purpose` admite `material`, `submission` o `general`. El servidor comprueba contenido real y permisos. Para adjuntar a una entrega, usa archivos propios con propósito `submission` sobre un borrador propio.
9. Las importaciones masivas de los ejemplos usan `dryRun: true`. Revisa la respuesta y cambia a `false` solo para aplicar el lote. CSV se interpreta en la web; la API recibe filas JSON.
10. Finaliza con **Cerrar sesión**. Vacía valores privados, contraseñas y `sessionCookie` antes de exportar o compartir tu copia de la colección.

Errores relevantes: 400 entrada inválida, 401 sesión inexistente/caducada, 403 permiso u origen denegado, 404 contexto no accesible y 409 conflicto de versión/estado. Los permisos se aplican tanto en controlador como en servicios; conocer una URL no concede acceso.

## Swagger

- Desarrollo: `SWAGGER_ENABLED=true` por defecto. Abre `http://127.0.0.1:3000/api/docs` desde el origen web. Cambia 3000 si tu web usa otro puerto.
- Producción: apagado por defecto. Habilita `SWAGGER_ENABLED=true` explícitamente en `.env.production` y recrea API si el responsable decide publicarlo.
- OpenAPI JSON: `/api/docs/openapi.json`; YAML: `/api/docs/openapi.yaml`.
- La interfaz agrupa controladores con etiquetas de módulo y marca la autenticación por cookie en rutas privadas. Los cuerpos principales tienen ejemplos extraídos de la colección; los contratos siguen validándose en código, no mediante Swagger.
- **Probar** envía `X-Auluniva-Client: web`. Inicia sesión mediante el endpoint de identidad para que el navegador guarde la cookie HttpOnly; no se pega en Autorizar. `Origin` lo establece el navegador.
- La API directa también sirve `/api/docs` cuando está habilitada, pero **Probar debe usarse desde el origen web** para que `Origin` coincida con `WEB_ORIGIN`. No se amplió CORS ni se relajó CSRF para acomodar Swagger.
- Activar Swagger hace pública la descripción de rutas; no omite comprobaciones de sesión ni permisos de negocio.

## Comprobaciones locales

```bash
pnpm --filter @auluniva/api build
pnpm --filter @auluniva/api exec node --test test/swagger.test.mjs test/swagger-http.test.mjs
node --test tests/repo/*.test.mjs
```

Las pruebas de OpenAPI construyen la aplicación y el documento sin consultar PostgreSQL. Las pruebas del repositorio contrastan rutas/cuerpos principales de Postman con el código y verifican enlaces locales. No sustituyen ejecutar los requests contra una instalación viva.

La prueba HTTP arranca procesos API en puertos efímeros con una URL de base ficticia y no consulta PostgreSQL. Si el entorno deniega TCP con EACCES se marca omitida; ejecútala en una terminal normal para verificar 200/404 de Swagger y 403 de CSRF.
