# ADR 0005: primera cuenta administradora y sesiones

Fecha: 2026-10-10. Estado: aceptada para implementar el incremento 04.
El responsable aprobó la identidad SVG y autorizó aplicarla y continuar con cuentas.

## Contexto

La institución ya se registra una sola vez. Necesitamos un acceso real para
administrarla sin abrir un registro público ni construir todavía el campus.
Mantener una institución por instalación, con evolución documentada a varias.

## Decisión

Usuarios y pertenencias se guardan por separado. Users tiene UUID, nombre, correo
normalizado único y password_hash. Institution_memberships relaciona institución,
usuario y rol; inicialmente solo administrator. Añadir otros roles requerirá una
migración deliberada y sus operaciones autorizadas, sin columnas ni servicios vacíos.

Installation_settings conserva administrator_user_id, con clave foránea compuesta
hacia una pertenencia de su institución. Crear el primer administrador exige la
institución, SETUP_TOKEN, origen web y cabecera propia. Una transacción con bloqueo
asesor compartido con InstallationModule crea usuario, pertenencia y marca de cierre.
Dos solicitudes simultáneas solo crean una cuenta. La clave puede retirarse después
de ambos registros; no es contraseña personal y no autoriza sesiones ordinarias.

Contraseñas de 15 a 128 caracteres, sin recortar espacios; máximo 512 bytes UTF-8.
La web pide confirmación; el servidor valida los datos y rechaza propiedades ajenas.
Scrypt asíncrono de Node: N=32768, r=8, p=3, clave de 64 bytes y sal aleatoria de
16 bytes; maxmem=64 MiB. Formato scrypt-v1 versionado para poder evolucionar.
No se impone mezcla artificial de símbolos ni se guarda contraseña en texto.
Si el correo no existe, se deriva igualmente una contraseña ficticia; la respuesta
incorrecta es genérica. Esto reduce diferencias, sin garantizar tiempos idénticos.

Cada acceso crea 32 bytes aleatorios en base64url. Solo SHA-256 del token queda
en sessions, junto a institución, usuario y caducidad absoluta de ocho horas.
La clave foránea compuesta exige pertenencia. Lectura valida caducidad, rol e
institución activa. Reiniciar Nest no pierde sesiones; salir elimina la fila.
Un acceso correcto reemplaza la sesión previa del mismo navegador; otras sesiones
del usuario no se revocan automáticamente. Filas caducadas se limpian al acceder.

Cookie HttpOnly, SameSite=Lax, Path=/ y Max-Age=28800. En local auluniva_session,
sin Secure para HTTP; en producción \_\_Host-auluniva_session con Secure y sin Domain.
WEB_ORIGIN exige HTTPS en producción. No hay JWT, localStorage ni token en URL.
Los endpoints de identidad responden no-store; la cookie solo se emite en login
y se elimina en logout. El proxy Next transmite cookies y Set-Cookie.

Cada POST de identidad exige Origin exactamente igual a WEB_ORIGIN y
X-Auluniva-Client: web. No se habilita CORS. Esta cabecera es una comprobación
de solicitudes del cliente, no un token CSRF secreto; la combinación impide que
formularios de otros sitios o llamadas de navegador cross-origin ejecuten estas
mutaciones. Mantener esta comprobación al introducir nuevas operaciones privadas.

Auth_attempts guarda claves SHA-256 por correo e IP y una ventana de diez minutos.
Máximo diez intentos por correo y veinte por IP, contando accesos correctos y fallidos.
Contadores atómicos y persistentes; sobreviven al reinicio. La dirección se obtiene
del socket/req.ip, sin aceptar X-Forwarded-For arbitrario. Tras el proxy Next local,
los clientes pueden compartir IP y cuota: antes de publicar se debe definir el proxy
confiable y revisar las cuotas. No se afirma protección completa frente a abuso.

La API dispone de SELECT/INSERT sobre usuarios y pertenencias, operaciones mínimas
de sesiones y contadores y UPDATE solo de administrator_user_id. No puede cambiar
institution_id, contraseñas o roles con los permisos actuales. Migraciones usa el
propietario separado; no se borran volúmenes ni se ejecuta reversión automática.

## Aplicación web

/instalacion añade Tu primera cuenta. /acceso recibe correo y contraseña.
/administracion entrega una envoltura pública; sus datos personales solo llegan
desde GET identity/session autorizado por Nest. No es una protección basada solo
en ocultar controles. Cualquier futura operación académica debe comprobar sesión
y alcance en el servidor, con controles reutilizables al introducir esas operaciones.

AccountAccess consulta, reintenta, confirma contraseña y comunica estado y errores.
El panel relee al volver a la pestaña y retira el resumen al caducar; salir revoca
en el servidor antes de volver al acceso. No guarda credenciales o tokens en storage.

## Evolución y límites

Para varias instituciones, mantener usuarios y pertenencias; reemplazar singleton
por resolución de contexto autorizado, nunca confiar en un UUID recibido sin
comprobar pertenencia. Ampliar roles y permisos mediante migraciones y recorridos
reales. Email único global es una elección actual que debe revisarse si se incorporan
directorios independientes. No hay selector institucional ni multitenancy completo.

No se implementan recuperación/cambio de contraseña, MFA, verificación de correo,
invitaciones, registro de estudiantes, edición institucional, auditoría ni SSO.
No hay garantía de despliegue de producción: faltan proxy/HTTPS operativo, backup,
monitorización, política de seguridad y licencia. No presentar una release pública.
Scrypt-v1 permite una futura actualización deliberada de parámetros con migración
de hashes al acceder; todavía no hay migración automática de contraseñas.

## Verificación y referencias

Catorce pruebas aisladas de identidad y ocho institucionales ejecutadas; detalles
y revisión web real en docs/development-journal.md. Ninguna cuenta ficticia se
registra en la base habitual. La revisión humana del incremento queda pendiente.

- [Node.js: scrypt](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback).
- [OWASP: almacenamiento de contraseñas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- [OWASP: sesiones](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
- [OWASP: CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
