# ADR 0010: primera personalización institucional persistente

Fecha: 2026-10-10. Estado: implementada para revisión del responsable.
El responsable autoriza continuar y prioriza la personalización.

## Decisión

Implementar tres ajustes reales: color principal, fuente de títulos y formas.
Reutilizar fuentes locales y tokens. Un paquete compartido puro evita divergencia
de validación entre API y web, con JavaScript ESM y tipos, sin framework adicional.
Mantener defaults aparte del tema guardado; schemaVersion y versión de edición
son conceptos distintos. No construir Studio, motor de plugins o editor de páginas.

Configuración por institution_id con permisos explícitos appearance:read/update,
campos permitidos y sesión revalidada. Resolución institucional del servidor.
Lectura pública explícita de campos visuales para acceso, sin historial ni datos
personales. Sin CSS/HTML/URLs o fuentes arbitrarias. Contraste con blanco de 4,5:1
mínimo sin redondeo; formas/fuentes de listas permitidas.

Bloqueo asesor por contexto autorizado serializa guardado inicial y posterior.
Comparar versión, guardar e insertar evento before/after con actor de sesión
en una transacción. Si falla evento, rollback. UPDATE SQL por columnas, sin DELETE.
No prometer auditoría inmutable frente a propietario o credenciales SQL de API.

SSR desde API de tema en acceso/administración, sin caché. Fallback seguro rotulado
si falla lectura. Proveedor React proyecta tokens dentro del LMS; la portada
pública no cambia. Borrador local con vista previa inmediata, guardar/cancelar,
descartar al salir. Restablecer defaults es otro borrador. Sesión y preferencias
de idioma permanecen separadas de apariencia; textos nuevos en es/en.

## Consecuencias

Configurar hoy tres ajustes no congela Studio: futuros campos requieren versiones,
migraciones, componentes registrados, validación y pruebas. Las pestañas abiertas
requieren recarga para obtener un tema guardado en otra; sincronización aplazada.
Logo institucional, layouts, módulos y fuentes adicionales pendientes.
Sin cambios académicos ni ampliación de permisos de notas. Una institución por
instalación; evolución del resolvedor y caché para varias sigue siendo trabajo futuro.

## Verificación

Quince pruebas nuevas (contrato 4, API 11), regresiones e idiomas, compilaciones y
revisión de borrador/cancelación en navegador. Resultado completo y pruebas pendientes
en docs/development-journal.md. Guardado real desde UI se revisa con el responsable.
