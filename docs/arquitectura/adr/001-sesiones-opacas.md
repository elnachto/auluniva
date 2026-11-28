# ADR 001 — Sesiones opacas en lugar de JWT

Estado: decisión implementada, documentada para la entrega académica. Una institución activa por instalación.

## Contexto

La aplicación es un LMS web del mismo origen y necesita revocar el acceso sin esperar a que caduque un token autónomo. La autorización puede cambiar al suspender cuentas o retirar concesiones de curso.

## Decisión

Usar un token opaco aleatorio de 32 bytes. PostgreSQL conserva su hash SHA-256, usuario, institución y vencimiento; el token no contiene roles ni datos personales. La API comprueba el estado de sesión y los permisos en servidor. Cerrar sesión elimina la fila, de modo que una petición posterior ya no puede autenticar con esa sesión; esto no cancela retroactivamente una petición que ya fue autorizada.

En producción la cookie se llama `__Host-auluniva_session`, con `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` y sin `Domain`. En HTTP local se usa `auluniva_session` sin Secure. No se guardan tokens en localStorage ni se incluyen en URLs. El navegador sí conserva un secreto de sesión en su cookie; “nada sensible en el cliente” significa no exponer contraseñas persistidas, hashes ni información de autorización dentro de un token legible por JavaScript, no la ausencia absoluta de datos privados en el navegador.

## Alternativa y consecuencias

Un JWT autónomo puede ser útil para otros consumidores, pero revocarlo antes del vencimiento requiere una estrategia adicional. Aquí se prioriza la revocación inmediata de futuras solicitudes y el control central. El costo es una consulta al estado de sesión y dependencia de PostgreSQL. HttpOnly reduce acceso desde JavaScript, pero no elimina XSS ni sustituye CSRF: las mutaciones verifican Origin y una cabecera propia.

## Evidencia

- `apps/api/src/modules/identity/identity.security.ts`: hash, aleatoriedad, cookie y origen.
- `apps/api/src/modules/identity/identity.service.ts`: login, readSession y logout.
- `apps/api/src/modules/identity/access.guard.ts`: uso de sesión y política explícita.
- `apps/api/migrations/1791648000000-identity.js`: tabla sessions y privilegios.
- `apps/api/test/identity.test.mjs`: pruebas de autenticación y cierre de sesión; no reejecutadas en esta ronda documental.

## Referencias

- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html): estado de sesión en servidor, identificadores impredecibles y protección de cookies. Es una referencia de diseño, no una certificación de cumplimiento.
- [ADR histórico 0005](../../decisions/0005-administrator-and-sessions.md).
