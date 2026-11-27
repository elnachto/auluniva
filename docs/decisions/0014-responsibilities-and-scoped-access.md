# ADR 0014: responsables y permisos por área

Fecha: 2026-10-10. Estado: implementado para revisión del incremento 11.

## Decisión

Separar identidad, pertenencia, cargo visible y asignación. El administrador
institucional invita una cuenta nueva y le asigna un área existente, un cargo
libre y acciones explícitas: organization:read, organization:update y
organization:create. Consultar es obligatorio; editar y crear son independientes.
Crear requiere incluir descendientes. Ningún nombre de cargo concede permisos.
No imponer campus, decanato o carrera como niveles obligatorios.

La pertenencia staff no es un permiso global. La guardia utiliza las capacidades
de asignaciones activas; Organización comprueba además cada objeto. Las consultas
filtran antes de paginar; las raíces visibles se calculan desde el alcance
autorizado y ocultan el padre que quede fuera de él. No enumerar ramas ajenas,
personas, invitaciones o historial a responsables. UUID inaccesible e inexistente
devuelven el mismo error. Institution_id siempre procede de la sesión vigente.

Los permisos globales del administrador son una lista explícita, sin comodines.
Solo él gestiona responsables y mueve áreas. Cursos, apariencia, personas y
futuras notas no se conceden por ser staff ni por un cargo académico. La base
admite varias asignaciones por cuenta; esta UI empieza con una cuenta nueva y
una asignación. Vincular una cuenta existente o definir plantillas no se implementa.

## Activación y sesiones

Invitación aleatoria de 32 bytes, hash SHA-256 persistido, duración 72 horas y un
solo consumo. El administrador recibe el enlace una vez y lo comparte en privado;
no se envían correos automáticamente. La cuenta pendiente tiene un hash scrypt
aleatorio inutilizable y activated_at nulo: no puede iniciar sesión. La persona
elige su contraseña mediante /activar#token; el fragmento se retira de la URL
tras leerlo y no se transmite en la ruta al servidor. Recargar requiere reabrir
el enlace original. No hay consulta pública de identidad mediante la invitación.

Validación de origen/cabecera, límites por dirección/token y respuestas genéricas
preceden a la activación. Una función SQL estrecha, SECURITY DEFINER con esquema
explícito y search_path pg_catalog, valida invitación, institución activa,
pertenencia staff pendiente y asignación activa; contraseña, pertenencia, consumo
y evento se confirman juntos. EXECUTE no es público. El rol API conserva la
prohibición de UPDATE general de contraseñas y roles. La función es una autoridad
confiable de backend, no una protección ante la toma de sus credenciales SQL.

Reemitir requiere revisión vigente y cuenta pendiente activa; rota el token y
anula el anterior. No sirve para cambiar contraseñas de cuentas activadas.
Revocar expira la invitación pendiente; al perder la última asignación se borran
las sesiones de esa cuenta. Restaurar acceso no recupera esas sesiones y requiere
nueva entrada; una cuenta pendiente restaurada necesita una invitación nueva.
Con otras asignaciones activas, la sesión conserva solo los alcances restantes.

## Concurrencia y movimientos

Versiones evitan sobrescribir asignaciones obsoletas. Un bloqueo asesor por
institución serializa asignación, activación, revocación y escrituras de áreas.
Lecturas de Organización usan su variante compartida. Después de adquirir el
bloqueo se vuelve a leer la sesión y sus asignaciones: una operación ya confirmada
antes de revocar permanece; las siguientes se rechazan. Los eventos son atómicos
y no contienen contraseñas, enlaces, tokens ni correos.

Mover se bloquea si el subárbol contiene responsables activos o si el origen o
destino está dentro de un alcance heredado. Primero revisar/revocar y luego mover;
restaurar constituye una decisión explícita sobre la nueva ubicación. Es una
regla conservadora de esta etapa, sin pantalla de análisis de impacto todavía.
Los descendientes nuevos heredan cuando la asignación lo declara expresamente.

## Evolución y límites

Una institución por instalación; relaciones compuestas preparan evolución, sin
implementar multitenancy. Al incorporar pertenencias de cuentas existentes,
aceptar una asignación no deberá cambiar la contraseña global: esta activación
se utiliza únicamente para cuentas nuevas. Validar la identidad reutilizada y su
aceptación antes de vincularla a otra institución. Después de revisar este recorrido: cuentas docentes,
categorías laborales libres y gestión de personas dentro del alcance. Delegar
autoridad será otro permiso, limitado por capacidades y alcance delegables; no
se habilita ahora. Matrículas y calificaciones necesitan políticas propias.

Studio se retoma después. Apertura viva es la apariencia predeterminada, no un
techo: prever composición, formas cuadradas, glass, gooey, fuentes y CSS con
modos sencillo/avanzado, vista aislada y publicación versionada. No se habilita
CSS ejecutable o libre en este incremento. Apariencia nunca autoriza datos.

MFA, recuperación, invitación por correo, cuentas existentes, auditoría consultable,
eliminación/retención y revisión independiente siguen pendientes. Resultados
ejecutados y pruebas manuales en la entrega 11 y el diario. Ninguna suite demuestra
ausencia total de vulnerabilidades.

Referencias: [OWASP: autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
y [OWASP: tokens de recuperación](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
