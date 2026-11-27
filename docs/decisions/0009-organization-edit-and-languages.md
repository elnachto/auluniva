# ADR 0009: edición versionada y base de idiomas del LMS

Fecha: 2026-10-10. Estado: implementada para revisión del responsable.
El responsable autoriza continuar y exige preparar varios idiomas desde ahora.

## Edición

PATCH por ID con organization:update explícito para el administrador. El cuerpo
admite solo nombre, código, tipo y versión positiva que abrió el cliente. Contexto
institucional, actor, ID y fecha proceden del servidor. No se permite mover una
unidad a otra institución ni editar created_at. No hay borrado o archivo todavía.

Cuarta migración: version (inicial 1), updated_at (existentes conservan created_at)
y cambios en eventos. No altera nombres, códigos, tipos o sesiones existentes.
Privilegio SQL UPDATE por columnas, sin UPDATE de identidad/institución ni DELETE.

La transacción revalida sesión y permiso, selecciona fila por institución/ID con
FOR UPDATE, compara versión, actualiza e incrementa versión. Un conflicto devuelve
409 VERSION_CONFLICT sin guardar el borrador. Dos ediciones de la misma versión
producen un guardado y un rechazo. La unicidad de código se conserva por institución.
Ajeno e inexistente comparten 404; validación y CSRF siguen en servidor.

Evento unit.updated con actor, institución, unidad, fecha y before/after de campos
y versión. Un fallo de auditoría revierte la edición. Es historial privado en
PostgreSQL, sin consola pública. Dueño SQL y credenciales directas de API pertenecen
a la frontera de confianza: no se promete inmutabilidad o auditoría contra ellos.
Revocación sigue bloqueando solicitudes posteriores, no operaciones ya autorizadas
en curso. Este permiso no habilita notas ni sustituye sus futuros controles.

La interfaz reutiliza el formulario al editar; acciones guardar/cancelar, foco y
errores explícitos. Borrador sin recargar para cambiar idioma. Conflicto bloquea
guardar hasta cancelar y abrir una versión actual; no se reintenta sobre otra versión.

## Idiomas

Catálogos es/en tipados y proveedor local React, sin nueva dependencia. Claves
funcionales y frases completas con parámetros, errores almacenados como claves,
fechas Intl y contenido del usuario sin traducción automática.

Elección explícita en cookie de lectura validada; después Accept-Language y español
como fallback. No es autenticación. SSR institucional con lang/dir; documento,
metadata, salto al contenido y título ajustados al idioma. Acceso/administración
pasan a renderizado dinámico por las APIs asíncronas de cookie/cabeceras de Next.

Se conserva navegación sin prefijos de idioma en estas rutas privadas. La web
pública, instalación y textos legales siguen en español. docs/i18n.md guía futuras
traducciones, mensajes con cantidades, regiones, zona horaria y RTL. No se añaden
idiomas incompletos o selectores ficticios; tampoco se traduce contenido institucional.

## Verificación y revisión

17 pruebas de organización (incluyendo cinco nuevas de edición), regresiones de
identidad/institución, cuatro de idiomas, disponibilidad y compilaciones aprobadas.
Cuarta migración aplicada sin reiniciar volumen. Verificación HTTP de SSR bilingüe.
La inspección automática de navegador quedó bloqueada por protocolo de página
interna de error tras el reinicio; guardado desde UI, foco y móvil nuevos pendientes.
No iniciar otro incremento antes de la revisión del responsable.
