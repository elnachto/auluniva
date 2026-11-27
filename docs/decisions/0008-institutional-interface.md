# ADR 0008: separar la experiencia institucional de la presentación pública

Fecha: 2026-10-10. Estado: implementada para revisión del responsable.

## Problema

La administración aparecía dentro del menú y pie de la presentación pública.
Esto confundía el proyecto descargable con el uso de una instalación propia.
«Unidades» también resultaba ambiguo: en un LMS puede interpretarse como una
lección, aunque el modelo actual describe partes organizativas de una institución.

## Decisión

Mantener Next.js y las rutas existentes. Introducir InstitutionalShell y un
layout anidado para /administracion. /acceso comparte el marco con navegación
reducida. Usar la marca aprobada y tokens comunes con una composición de trabajo:
barra lateral, navegación activa, encabezado breve y contenido funcional.

La experiencia institucional tiene Inicio y Sedes y áreas. La página pública
conserva su presentación y se abre por un enlace explícito. No se añaden cursos,
cuentas, notificaciones o estadísticas simuladas. La vista actual es la del
administrador; estudiante y docente requieren sus módulos y permisos reales.

Mostrar «Sedes y áreas» en la interfaz. Conservar organizational_units y el
contrato HTTP: una sede, facultad, departamento o denominación propia es una
parte organizativa, no un curso, una asignatura ni una unidad didáctica.

## Alcance y seguridad

La envoltura es navegación estática sin datos personales ni sesión propia.
Los componentes conservan sus consultas autorizadas y caducidad, y NestJS
conserva el control por sesión, permiso e institución. No se mueven cookies ni
se añade un guardia de interfaz que pudiera confundirse con protección real.
Las rutas HTML sin sesión muestran el marco; su API privada debe seguir en 401.

No es una separación de procesos, dominios o distribuciones. Las dos experiencias
comparten apps/web y el layout raíz. Tampoco crea un instalador o release pública.
No se cambia PostgreSQL, permisos, migraciones ni relaciones institucionales.

## Evolución

Cuando exista una distribución, el artefacto institucional deberá servir acceso,
configuración inicial, administración y futuros recorridos de enseñanza con su
API. La presentación del proyecto podrá extraerse a una aplicación/despliegue
independiente, conservando marca, tokens y contratos existentes. La configuración
inicial tiene aún un marco público: completar su separación pertenece a esa
revisión de distribución. No se añade hoy infraestructura para dos despliegues.

El marco institucional admite sustituir tokens e identidad por instalación más
adelante. No se implementan LMS Studio ni selección de varias instituciones.

## Verificación

Resultados y límites en docs/development-journal.md; pasos manuales en
docs/testing.md. La revisión visual del responsable precede a nuevas funciones.

## Revisión20a · 2026-10-11

La captura del responsable muestra una barra de altura completa sin navegación
en /acceso. Access de InstitutionalShell deja de renderizar aside y usa marca
en encabezado con Preferencias; la navegación lateral de trabajo se conserva
para vistas autenticadas. Activación comparte esa entrada compacta; contenido
único centrado. Login usa bienvenida con arte decorativo y formulario real.
No cambiar API, cookies, credenciales, destinos por rol o comprobaciones de sesión.
Ver entrega20a y Apertura viva2.25; apariencia institucional continúa por tokens.
