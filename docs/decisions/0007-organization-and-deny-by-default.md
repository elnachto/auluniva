# ADR 0007: primeras unidades y autorización cerrada

Fecha: 2026-10-10. Estado: implementada para revisión.
El responsable autoriza continuar con organización y pide controles firmes contra
accesos y cambios académicos indebidos. No se atribuye un fallo a un LMS ajeno.

## Decisión

Guardia NestJS global registrada con APP_GUARD. Cada método declara PublicRoute
o RequirePermission. Sin declaración se rechaza; tampoco se conceden permisos
desconocidos al administrador. Excepciones públicas limitadas a salud, identidad
institucional, estado inicial y bootstrap/acceso/cierre con sus controles propios.
No anotar un controlador completo como público: la guardia lee solo el método.

Tres permisos actuales: session:read, organization:read y organization:create.
No hay herencia automática de permisos para futuras notas. La sesión exige token,
vigencia, pertenencia administrativa y asociación de instalación en PostgreSQL.
Las mutaciones privadas exigen Origin y cabecera de cliente; sin CORS abierto.

Organizational_units tiene UUID, institution_id, nombre, código y tipo libre.
No hay padre ni dependencias obligatorias. La institución puede registrar varios
campus, facultades o denominaciones propias sin configurar una taxonomía rígida.
Curso, carrera/programa y oferta no se sustituyen por estas etiquetas. Relaciones
y tipos reutilizables se añadirán cuando tengan sus recorridos reales.

Listado de 20 unidades y cursor UUID, sin aceptar institution_id del cliente.
Detalle filtra objeto e institución: ajeno y desconocido responden igual (404).
Solo los tres campos de entrada se admiten. SQL parametrizado; texto se renderiza
literalmente en React, sin HTML institucional ejecutable.

Crear revalida la sesión en la conexión transaccional; unidad y evento se confirman
juntos. El evento conserva actor, institución, unidad, acción y fecha, sin copiar
correo, contraseña ni token. La API tiene INSERT de eventos, sin SELECT/UPDATE/DELETE.
Claves compuestas impiden asociar un actor o unidad de otra institución.
El propietario SQL puede alterar estos datos: no es un registro inmutable frente
a quien controla PostgreSQL ni una solución de auditoría externa completa.

La revocación bloquea solicitudes posteriores a ella. Una operación ya autorizada
que se solape con cierre/cambio de permisos puede concluir; no se promete cancelar
transacciones en curso. Para notas se definirá concurrencia, versión y control de
permisos dentro de la misma operación sensible antes de implementar escrituras.

Cabeceras de API sin caché, nosniff, DENY y no-referrer; web añade CSP parcial para
ancestros, objetos y base. No hay política completa de scripts con nonce todavía.
No se añade una plataforma de políticas ni un paquete para tres permisos.

## Evolución y límites

Una institución por instalación. Otra fila institucional se usa en pruebas, no
habilita selección ni aislamiento multitenant completo. Cambiar contexto requerirá
un resolvedor autorizado, referencias compuestas y pruebas en todos los módulos.
Edición, archivo, relaciones, otras cuentas y notas pendientes. OpenAPI se aplaza
al ampliar contratos; esta API conserva validación explícita de entradas/salidas.
docs/security.md registra amenaza, matriz, controles comprobados y pendientes.

## Referencias

- [OWASP: autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- [OWASP: autorización por objeto](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/).
- [NestJS: guardias y APP_GUARD](https://docs.nestjs.com/guards).
