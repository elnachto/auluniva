# ADR 0018: identidad docente y concesiones por curso

Fecha:2026-10-11. Estado:implementado para revisión del incremento15.

## Decisión

Separar directorio, identidad, adscripción y concesión. TeachingModule guarda
teaching_accounts vinculados explícitamente al UUID del registro y pertenencia
staff. Invitación a usuario nuevo, sin inferir identidad del correo de contacto.
Confirmación humana institucional y activación de token privado, sin prometer
verificación de correo. No reutilizar cuentas existentes ni modificarles clave.
Relación admite varias adscripciones de una identidad, con UI de vinculación futura.

Concesiones teaching_grants a cursos concretos: course:read obligatorio y
course:update opcional. Lectura incluye preview; edición actual solo presentación
(nombre/descripcion), con versión y evento atómico. Código, asignatura, permisos,
notas y actividades no se incluyen. Administración configura teaching:read/manage;
responsables no obtienen estos permisos por teacher:manage ni por cargo.

Concesión al curso completo. Independencia de grupos y jerarquía permite cursos
sin periodos o pensum; compartir curso implica contenido compartido. No introducir
alumnado, notas o entregas antes de separar sus ámbitos y definir visibilidad.
Asignación docente por grupo posterior, sin cambiar curso ni ampliar concesiones
silenciosamente. Role templates versionadas y delegación limitada descritas en
permissions.md, pendientes de implementación.

## Seguridad y compatibilidad

Migration13 con FKs institucionales, eventos append-only para rol de ejecución,
actualización limitada a estado/versión o capacidades, función de activación
SECURITY DEFINER estrecha, search_path pg_catalog y EXECUTE no público. Guarda
hash de token;72horas; un consumo; reemisión solo pendiente; CSRF y límites antes
del hash de contraseña. Función no cambia clave si usuario tiene pertenencia
activada. Propietario y backend son confiables; no habilita RLS.

Identity une capacidades de responsabilidades/concesiones activas; agregado de
sesión no sustituye comprobar objeto. Cursos list/read/update ahora revalidan
sesión tras bloqueo institucional común y filtran cursos antes de paginar. SQL
parametrizado y errores no enumeradores. Versiones y eventos atómicos.
Desactivar cuenta/perfil/concesión retira permisos dependientes en solicitudes
siguientes; última adscripción/responsabilidad revocada elimina sesiones.
Responsabilidades no eliminan sesión si queda acceso docente y viceversa.
Restaurar puede reactivar concesiones conservadas, pero no sesiones eliminadas.

Preservar permisos previos y contenido al migrar. Ninguna nueva autoridad staff
por migración; administrador recibe capacidades explícitas. SQL API ahora actualiza
solo presentación/versiones de cursos, sin código/contexto. created_at intacto;
updated_at de cursos anteriores se inicializa al migrar y no reconstruye historia.
Una institución por instalación; contextos preparados, multitenancy pendiente.

## Validación y límites

14 pruebas nuevas de invitación, ámbitos, versiones, SQL, revocación concurrente,
varias adscripciones y responsabilidades; regresiones registradas en diario.
Apertura viva2.19 usa componentes/tokens existentes, es/en y teclado/móvil.
Sin MFA, recuperación, correo verificado, UI de cuentas existentes, rol-builder,
delegación, eliminación/retención, auditoría consultable, actividad/nota o revisión
independiente. No prometer ausencia absoluta de fallos. Revisar antes de continuar.
