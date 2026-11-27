# Anuncios de cursos

Incremento16. Un anuncio es un mensaje de texto simple dentro de un curso.
No es tarea, entrega ni calificación. Un curso compartido por varios grupos
comparte sus anuncios; no hay mensajes privados por grupo todavía.

Quien consulta el curso ve sus anuncios publicados. Administración y docentes
con announcement:manage concedido a ese curso pueden publicar, editar y archivar
cualquier anuncio de ese espacio. course:update no incluye esta capacidad.
Las concesiones anteriores se conservan sin añadirla automáticamente.

Publicar crea el anuncio visible, sin borrador persistente ni correo. Editar
requiere versión vigente. Desmarcar Visible en el curso archiva sin borrar;
volver a marcarlo restaura su visibilidad con su fecha original de creación.
El listado de gestión incluye archivados; lectura y vista estudiante solo publicados.

## API y persistencia

- GET /api/v1/courses/:courseId/announcements requiere course:read; hasta20,
  más recientes primero por created_at/id descendentes. after es UUID de un anuncio
  del mismo curso; cursor inexistente/ajeno devuelve página vacía sin revelar contenido.
  publishedOnly=true limita a publicados también para gestores; otros valores se rechazan.
- POST misma ruta requiere announcement:manage por objeto; solo title/body.
- PATCH /:id requiere esa capacidad; title/body/active/version, sin mover contexto.
- Título2–160, mensaje1–8000 caracteres JS tras trim. Unicode literal, saltos en
  mensaje, sin controles invisibles de dirección ni HTML ejecutable.

La lectura filtra estado antes del límite. CoursesService.withCourseAccess
centraliza sesión actual, bloqueo institucional y relación autorizada dentro de
una transacción. El historial registra actor/contexto, campos cambiados, versiones
y estado, sin copiar texto anterior/nuevo. No ofrece recuperación de versiones.
FK institucionales compuestas y UPDATE SQL limitado; no borrar ni leer/alterar eventos
con el rol de ejecución. Propietario/backend confiables, sin RLS o multitenancy.

## Prueba manual

1. Abrir un curso como administrador y publicar una bienvenida.
2. Editar mensaje, recargar, comprobar persistencia.
3. Desmarcar Visible en el curso y guardar; abrir Ver como estudiante: no debe aparecer.
4. Restaurar visibilidad. Dar a una cuenta docente solo consulta: no debe ver botones
   de gestión ni archivados. En Qué puede hacer, añadir explícitamente anuncios
   a ese curso; ahora podrá gestionarlos, sin editar presentación si no tiene ese permiso.
5. Probar móvil, es/en, Escape, foco y dos ediciones sobre una versión: segunda409.

pnpm.cmd test:announcements usa una base temporal propia. No introducir datos de
terceros. Al fallar sin confirmación o recibir conflicto, reconsultar antes de
reintentar; no hay idempotencia de publicación, envío de correo, adjuntos, editor
enriquecido, borrado, consola de historial ni matrícula estudiantil.

Incremento18: cuenta estudiantil con matrícula activa lee solo publicados desde
/aula. No gestión ni directorio de compañeros; announcement:manage no se concede
por matrícula. La vista previa anterior sigue siendo distinta del acceso real.

Incremento19: Anuncios se muestra al abrir su sección registrada, con nombre/orden
configurables. Ocultar sección no archiva mensajes ni revoca lectura de publicados
en la API; announcement:manage sigue siendo independiente.
