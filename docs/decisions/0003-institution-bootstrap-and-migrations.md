# ADR 0003: primer registro institucional y migraciones

Fecha: 2026-10-08. Estado: implementada dentro del incremento 02 autorizado.

## Decisión

Usar node-pg-migrate 9.0.0 (MIT), compatible con el Node del proyecto, para
versionar cambios PostgreSQL. Mantener consultas SQL parametrizadas con pg;
no introducir un ORM para dos tablas. Las migraciones se ejecutan explícitamente
con el propietario de la base, separado del rol limitado de la API.

Institution usa UUID generado por PostgreSQL, nombre, código público único y
fecha de creación. La tabla institutions no impone una única institución.
installation_settings contiene una única asociación con la institución de esta
instalación mediante una clave foránea; esa restricción pertenece a la instalación.
Los próximos datos académicos referenciarán institution_id. Aún no existen esos datos.

GET /api/v1/installation/institution publica solo identidad institucional pública.
La institución activa se resuelve en el servidor desde installation_settings,
sin confiar en un institution_id enviado por el navegador.

POST sobre esa misma ruta permite únicamente el primer registro. Requiere una
clave aleatoria SETUP_TOKEN del servidor mediante Authorization Bearer, comparación
constante de claves de igual longitud, validación y una transacción con bloqueo
de instalación. Las solicitudes simultáneas y los reintentos no crean duplicados.
Una vez registrada la institución, el endpoint rechaza otro registro con 409.
No hay todavía actualización, eliminación, cuentas, roles ni sesiones.

Si SETUP_TOKEN está vacío, se deshabilita la escritura inicial. No es una clave
de estudiante ni una sesión de administrador. Puede retirarse del entorno después
del registro. No se almacena en el navegador ni se devuelve desde la API.

## Consecuencias

El primer registro es real y se conserva entre reinicios. La API recibe permisos
SELECT e INSERT sobre las dos tablas, sin UPDATE, DELETE ni modificación de esquema.
Las credenciales de migración viven en .env.migration, que no carga el servidor.
No ejecutar migraciones automáticamente al iniciar la API.

La migración inicial no permite una reversión destructiva automática: se planifica
una migración correctiva o restauración según los datos existentes. Este incremento
no constituye una implementación de backup/restauración.

Para varias instituciones, evolucionar el resolvedor del contexto institucional
mediante pertenencias autorizadas o dominios, manteniendo los UUID y las relaciones.
La asociación por instalación es el valor predeterminado, no una frontera de seguridad
multitenant. Autorización por objeto y aislamiento siguen siendo trabajo futuro.

## Verificación

Ocho pruebas con una base PostgreSQL temporal comprueban migración repetible,
permisos SQL, lectura inicial, rechazo de claves, validación, concurrencia,
persistencia tras reiniciar API, múltiples filas institucionales y fallos de lectura.
La base de pruebas se crea y elimina; la base de Auluniva conserva sus datos.

Referencia técnica: [node-pg-migrate](https://github.com/salsita/node-pg-migrate/tree/v9.0.0).
