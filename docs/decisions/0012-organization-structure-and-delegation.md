# ADR 0012: estructura libre y delegación por alcance

Fecha: 2026-10-10. Estado: estructura implementada para revisión; delegación diseñada, pendiente.

## Contexto

El responsable quiere admitir desde una dirección con docentes hasta decanatos,
carreras y equipos dentro de sectores. Elige «Organización: responsables y permisos
primero» antes de ampliar Studio. No imponer nombres, niveles ni categorías laborales.
Entregar incrementos reales y revisar cada uno antes de habilitar el siguiente.

## Decisión implementada en esta entrega

Añadir parent_id opcional a organizational_units: bosque de partes con nombres y
tipos propios, con identidad UUID estable y alcance institucional. Las partes ya
guardadas permanecen en el nivel principal. La FK compuesta impide padres ajenos;
un trigger evita ciclos y usa un bloqueo asesor por institución. El servicio toma
ese mismo bloqueo antes del bloqueo de fila para serializar cambios por HTTP.
Una escritura SQL directa concurrente puede ser abortada por detección de ciclo
o interbloqueo; nunca debe consolidar ambas aristas de un ciclo.

Listar hijos inmediatos con parent=root|UUID y cursor de 20 filas. Mantener el
listado plano sin filtro para compatibilidad y opciones del selector. Editar
ubicación exige organization:update y organization:reparent, sesión, origen y
versión válidos. Movimiento y evento before/after se confirman juntos. Omitir la
ubicación en un cliente anterior no la borra. Conservar descendientes y cursos.
No se vincula automáticamente un curso a una rama.

## Diseño acordado para el siguiente incremento, aún sin tablas ni API

Separar usuario, pertenencia institucional, perfil de permisos y asignación de
responsabilidad con alcance. «Director», «Decano» o «Coordinación» serán nombres
institucionales; no una jerarquía de privilegios fijada en código. Tiempo completo,
tiempo parcial y otras categorías describirán a la persona, sin conceder permisos.

Una asignación activa expresará institución, persona, capacidades explícitas y
alcance. Empezar por institución o una parte; incluir descendientes solo mediante
una decisión explícita. El servidor resolverá cada objeto y sus relaciones; un
campo del navegador no escogerá institución ni autoridad. Negar por defecto.

Delegar será una capacidad distinta de gestionar docentes. La concesión nueva
deberá estar cubierta por capacidades y alcance delegables del actor; no bastará
que pueda realizar esa acción. Prohibir autoascenso y concesiones fuera del límite.
Cambiar una plantilla no ampliará asignaciones existentes silenciosamente:
definir revisión, versión y auditoría antes de habilitar esa modificación.

Antes de aplicar herencia por descendientes, revisar cómo un movimiento altera
accesos. Reservar movimientos al control institucional, evaluar asignaciones
afectadas y revocar/revalidar accesos cuando corresponda. Probar carrera frente a
carrera, hermano frente a hermano, revocación y concurrencia con cuentas reales.
Los permisos de calificar seguirán siendo independientes y no se concederán por
ser administrador, director ni por editar apariencia.

## Consecuencias y límites

Esta entrega construye la estructura; no crea directores, docentes o estudiantes
ni simula su seguridad con una vista administradora. readSession sigue admitiendo
solo la pertenencia administradora. Antes de delegar: activar cuentas de forma
segura, definir revocación y evaluar autorización por objeto en todas las rutas,
incluidas las que hoy muestran toda la institución. No habilitar primero la UI.

Se mantiene una institución por instalación. institution_id y las FK preparan
evolución, pero no sustituyen un resolvedor autorizado ni pruebas de multitenancy.
No añadir tablas de cierre, motor genérico de políticas ni nuevos servicios todavía.
Studio continúa después: esquema visual versionado y modos sencillo/avanzado,
con permisos separados de organización y datos académicos.

Referencias de investigación: [OWASP, autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
y [Moodle, roles y permisos](https://docs.moodle.org/503/en/Roles_and_permissions).
Son referencias de conceptos, no evidencia de que Auluniva implemente Moodle ni
una certificación de seguridad.
