# ADR0034 · Integrar Apertura editorial en la lectura del curso

19 de octubre de2026. Incremento31, para revisión del responsable.

## Decisión

Tras revisar la maqueta30f, el responsable autoriza integrar su dirección visual
en el aula real conservando funciones existentes. Aplicarla a CourseDetail con
studentAccess o studentPreview: mismo CourseWorkspace/Content, mismas unidades,
anuncios, tareas y endpoints. No convertir la práctica ilustrativa o el borrador
en funciones reales ni copiar fotografías de muestra a todos los cursos.

classroom-reading.css centraliza tipografía, composición y superficies, consumiendo
los tokens institucionales de color/fuente/radios/densidad. No nuevo contrato,
publicación de tema, migración o biblioteca. Continúan las preferencias compartidas
de movimiento y sus límites del sistema. No ampliar esta revisión a la gestión.

## Navegación y composición

WorkspaceTabs admite orientación vertical opcional; horizontal sigue siendo el
valor por defecto. CourseContent la elige solo para la lectura real y desde72rem
del viewport. En escritorio la lista aparece a la derecha del panel; en anchos
menores, arriba. Flechas arriba/abajo o izquierda/derecha según orientación,
Inicio/Fin y foco del tab activo. El DOM conserva navegación antes del contenido.

La presentación ofrece Explorar con el nombre institucional literal. Abre Unidades
si está habilitada, o la primera sección habilitada distinta de presentación; si
no existe destino, omite la acción. El foco pasa al panel activado. No cambia el
orden/visibilidad guardados ni convierte ocultar una sección en autorización.

readingLayout se separa de studentPreview: el borrador del editor de composición
conserva su disposición existente y su lectura publicada, sin activar la columna
lateral en un lienzo estrecho. Estado seleccionado sigue siendo local, no guardado.

## Seguridad, contenido y límites

La API conserva sesión, institución, matrícula/grant, filtros de publicación y
visibilidad combinada tarea/unidad. No cambia ninguna capacidad. La lectura no
ofrece edición aunque la cuenta administradora tenga permisos. La gestión sigue
usando sus componentes y controles existentes.

Contenido institucional literal, sin traducción automática o HTML ejecutable.
La variante de texto introductorio de Unidades y la acción Explorar usan catálogos
es/en. Fechas siguen el formateador existente. No nombres docentes inferidos,
medidores de progreso, notas ficticias, imágenes editables o entregas nuevas.

El plan posterior debe incorporar esas funciones con persistencia y permisos
propios. La recreación del semestre del responsable en la UCB queda como una
validación integral futura, sin hacer de esa estructura un modelo obligatorio.
Pruebas y límites de esta integración en entrega31 y diario.
