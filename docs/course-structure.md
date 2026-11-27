# Aula modular y unidades de aprendizaje

Incremento19. Primer paso real de composición por curso, independiente del tema
institucional. No es Studio completo ni un editor de campos académicos.

## Cómo probarlo

1. Entra como administrador, crea o abre un curso y pulsa Personalizar aula.
2. Cambia el nombre de una sección, muévela con Subir/Bajar y elige Lista/Tarjetas
   para unidades. Marca las secciones que aparecen; al menos una debe quedar activa.
   El nombre vacío usa el catálogo es/en; el nombre escrito se conserva literalmente.
3. Observa la vista previa de lectura. Cancelar descarta el borrador local; Guardar
   organización aplica los cambios a ese curso. Recargar debe conservarlos. La
   primera sección visible abre por defecto al volver a entrar al curso.
4. En Unidades de aprendizaje → Nueva unidad escribe nombre y contenido. Guardar
   borrador conserva la unidad, sin mostrarla al estudiante. Publicada permite
   lectura; Archivada la retira sin borrar. Editar admite volver a borrador/publicada.
5. Usa Subir/Bajar en una unidad; recarga para comprobar orden e identidad. Se mueve
   un lugar entre todas las unidades, incluidas borradores/archivadas de gestión.
6. Ver como estudiante, o una cuenta matriculada, debe ver nombres/orden/vista
   guardados y solo unidades publicadas, sin edición. Probar es/en y320px/Escape.
   Flechas izquierda/derecha, Inicio/Fin recorren las secciones con teclado.
7. Si ya tienes docente activado, en Acceso docente al curso concede Organizar
   secciones y unidades del curso. Sin esa elección, editar presentación/anuncios/
   tareas no permite gestionar estructura. La migración no amplía concesiones previas.
8. Dos pestañas guardando la misma versión: la segunda debe exigir consulta.

Crear conserva registros reales; elige contenido de prueba que quieras mantener.
No hay borrado. No se añadieron los ejemplos de revisión a la instalación habitual.

## Composición y visibilidad

Registro compartido: overview, announcements, units, assignments. Cada bloque
existe una vez en el documento, con orden, label opcional hasta60 caracteres y
enabled. unitView es list/cards. Secciones se muestran como pestañas, con un panel
activo y módulos inactivos desmontados; sus paneles accesibles permanecen vacíos.
Vista previa usa contenido publicado y no contiene acciones de escritura de unidades,
anuncios o tareas. Guardar organización solo escribe composición, no publica contenido.
En escritorio, preview permanece junto al editor; móvil conserva flujo vertical.

Ocultar sección solo afecta navegación/presentación. No cambia autorización ni
estado de publicación: quien tiene acceso puede pedir contenido publicado a la API.
La configuración completa, incluidos nombres de secciones ocultas, se entrega a
lectores autorizados; no usar nombres como almacén de información confidencial.
Ocultar todas se rechaza; el borrador local vacío muestra ayuda sin romper preview.
Renombrar no cambia IDs, capacidad ni dominio: llamar Notas a Tareas no habilita notas.

## Permiso y persistencia

course:structure explícito para administración y concesión docente de ese curso.
Separa composición/unidades de course:update, announcement:manage y assignment:manage.
No concede personas, matrícula, notas, asistencia, apariencia institucional o
delegación. course:read exige curso concedido/matriculado; lectores y preview solo
unidades publicadas. Gestores incluyen borradores/archivadas. Una institución,
FK/contexto institucional y revalidación de sesión/objeto después del bloqueo común.

course_layouts: documento versionado esquema1, versión de edición y updatedAt.
Sin guardado, defaults de registro y versión0/fecha null, sin escribir al leer.
course_units: UUID estable, título2–160, contenido1–8000, estado, orden, versiones
y fechas. Texto Unicode literal, sin ejecutar HTML/Markdown. Página20 ordenada,
cursor del mismo curso/visibilidad; los privados no se usan como cursor de lectores.
Mover intercambia posiciones de vecinas dentro de transacción y cambia ambas
versiones para impedir sobrescritura de contenido obsoleto. No arrastre todavía.

Eventos atómicos con actor/contexto/orden/estados/versiones/campos, sin repetir
títulos, contenido, etiquetas o secretos. SQL limitado, sin mover contexto, borrar
filas o consultar/editar historia desde el rol de ejecución. No restauración de
versiones, retención automática o consola de auditoría. Dueño SQL/backend confiables.
Respuesta no confirmada o conflicto bloquea reenvío hasta consulta; Cancelar tras
escritura incierta también consulta. Cambio de pestaña puede perder contenido
no guardado; no autosave. Borrador de organización local; unidades borrador sí persistentes.

## API y contrato compartido

GET/PATCH /courses/:courseId/structure. PATCH: schemaVersion1/blocks/unitView/version;
GET añade updatedAt. GET/POST /courses/:courseId/units, PATCH /units/:id;
POST /units/:id/move con version/direction up|down. Queries after/publishedOnly=true
solo para listado. Campos extra, CSS, componentes arbitrarios o permisos rechazados.
Package @auluniva/appearance/course-layout centraliza registro, defaults, tipos y
validación pura para web/API. No cambia contrato2 del tema ni añade dependencias.

## Evolución

Unidades son temas/semanas/etapas del aprendizaje; no sedes o áreas organizativas.
Guardan texto y desde incremento20 admiten tareas vinculadas, con FK/contexto
y publicación combinada de unidad/actividad. Borrador/archivo de unidad restringe
lectura de tareas vinculadas también en la lista general. Sin adjuntos u otros
recursos todavía. Guía assignment-units.md.
Curso compartido sigue teniendo contenido común; no visibilidad privada por grupo.

Campos personalizados necesitarán definiciones tipadas/versionadas, validación,
valores persistentes, visibilidad/edición por ámbito y migraciones. No convertir
nota oficial en un campo libre sin reglas/auditoría. Recursos/nuevos módulos se
registrarán con permisos propios; ampliar esquema preservará labels/orden previos.
Disposiciones adicionales, bloques internos, drag/drop, identidad subida, CSS y
editor de código necesitan preview/publicación/reversión y controles propios.
Esta base no ejecuta scripts/CSS ni amplía autoridad por diseño. Multitenancy
requiere resolvedor autorizado/aislamiento; no está implementado.

Pruebas: pnpm.cmd test:course-structure. Resultados/inventario en entrega19.
