# ADR0030: inicio personal con datos autorizados

Fecha: 16 de octubre de 2026. Incremento28; pendiente de revisión del responsable.

El responsable aprueba la composición del mockup HTML y pide integrarla y mejorar
el inicio tomando Moodle como referencia. Rechaza expresamente los puntitos
decorativos en el encabezado y la frase «Tu espacio académico». El punto del SVG
de identidad sigue siendo parte de la marca aprobada.

## Alcance de esta entrega

Inicio de /administracion y /aula: saludo, cursos con búsqueda por nombre/código,
favoritos, ordenación, tarjetas/lista y paginación; cuenta lateral, fechas de tareas
y accesos de gestión filtrados por permiso. Misma composición para estudiante,
docente y administrador, con datos y acciones autorizados. Sin porcentajes de
aprendizaje ni reportes de notas, asistencia o entregas inexistentes. No pretende
equivalencia completa con Moodle ni sustituye las pantallas de gestión académica.

GET courses/overview tiene permiso course:read. La sesión se revalida tras el
bloqueo compartido institucional en CoursesService. Las tres consultas SQL usan
parámetros y filtran institución, grants activos o matrícula efectiva antes de
proyectar, contar o paginar. Se ordena por lower(name/code),id; solo esa elección
cerrada del servidor se interpola. Cursor UUID se resuelve dentro del conjunto
elegible; uno ajeno/inexistente no permite enumeración. q hasta120 caracteres,
favoritos hasta100 UUID y claves estrictas. El listado anterior sigue compatible.

La agenda incluye hasta5 fechas de tareas publicadas y sin unidad o con unidad
publicada, desde hoy UTC, ordenadas por fecha/id. Incluye todos los cursos
autorizados, independientemente de búsqueda/favoritos/página. Es una fecha de
calendario orientativa y abre el curso, no una hora de cierre o una notificación
de entrega pendiente. No incluye instrucciones ni datos de otros integrantes.
Administrador ve los cursos institucionales, docente sus grants, estudiante sus
matrículas. Revocaciones vuelven a evaluarse en cada solicitud.

## Preferencias y apariencia

Favoritos y tarjetas/lista se guardan en localStorage por institución y usuario.
Solo identificadores UUID y vista, sin datos personales o credenciales; formato1,
límite de tamaño, validación y valores predeterminados ante corrupción. Si falla
el almacenamiento, la UI explica que quedan en memoria. No se sincronizan entre
dispositivos. El servidor vuelve a filtrar los UUID recibidos: preferencia no es
autoridad. No se introducen escrituras académicas, tablas o permisos nuevos.

Estilo Apertura viva2.34, tokens y ChoiceField compartidos, textos tipados es/en,
fechas Intl sin traducir contenidos. Orden/presentación plegables y panel inferior
en móvil. Cada área renderiza datos por separado de su presentación para poder
integrarse después en Studio. El inicio todavía no tiene arrastre, edición CSS
o registro de bloques de Studio; hereda el tema institucional publicado actual.

## Referencias y evolución pendiente

Se consultaron las páginas oficiales [Dashboard](https://docs.moodle.org/en/Dashboard),
[Course overview](https://docs.moodle.org/en/Course_overview) y
[Timeline](https://docs.moodle.org/en/Timeline_block). Sus ideas se adaptan al
dominio existente; no se copió código, contenido privado ni identidad de la UCB.

Pendientes: preferencias personales sincronizadas; calendario con zona horaria
institucional y horas; recientes/ocultos; filtros pasado/en curso/futuro cuando
estén definidos los ciclos de curso; avisos y progreso con eventos reales;
reportes de entregas/notas/asistencia; fotos de curso; bloques de inicio editables
en Studio. Integrantes por grupo continúa pendiente y no se modifica en esta
entrega. Una institución por instalación, con relaciones ya acotadas al contexto.
