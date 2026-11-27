# ADR0022: composición por curso y unidades reales

2026-10-11. Implementado para revisión del incremento19.

El responsable considera insuficiente la interfaz apilada y la personalización
actual. Autoriza primer paso: navegación por secciones, nombres/orden/visibilidad,
vista list/cards y unidades persistentes. No fingir módulos de notas/asistencia
o campos configurables inexistentes. CourseContent cambia a panel activo navegable.
Se reutilizan módulos actuales, tokens/controles/movimiento/tema/es/en.

Contrato de presentación esquema1 en @auluniva/appearance/course-layout, registro
compartido de cuatro componentes reales. Documento no acepta código ni autoridad.
Ocultar secciones es presentación, no confidencialidad; API no usa enabled como ACL.
Label vacío usa catálogo, label escrito es contenido institucional literal. Defaults
compatibles sin escritura en GET; primera sección visible como entrada. Editor
previsualiza lectura publicada sin acciones de escritura; guardar aplica composición.
Borrador visual local, cancelación sin persistencia y versiones para conflictos.

course:structure independiente por curso para organización y unidades. Migración17
amplía conjunto permitido sin dar capacidad a docentes existentes. Units se separan
de jerarquía académica, tienen UUID/orden/estado/versiones. Texto literal, borrador
por defecto, publicación/archivo reversibles. Lectura filtra publicados antes de
paginación; mover una posición intercambia vecinas y versiona ambas atómicamente.
Bloqueo institucional común, revalidación viva, FK institucionales/SQL limitado y
evento sin duplicar contenido/etiquetas. No eliminación/historia restaurable.

Curso común, no separación por grupo. Vínculo actividad/unidad futuro debe definir
visibilidad combinada antes de persistir relación. Campos configurables necesitan
tipos/versiones/valores/permisos; notas y asistencia mantienen dominios propios.
Studio completo, CSS, bloques libres, arrastre, adjuntos y multitenancy posteriores,
sin reconstruir IDs existentes ni conceder autoridad silenciosamente. API y web
coordinadas al migrar; contrato de tema2 conservado. Sin dependencias nuevas.

Diez pruebas HTTP/PostgreSQL nuevas y tres de contrato, más regresiones. Guía
course-structure.md, pruebas/limitaciones en diario y entrega19. Revisar antes de
implementar siguiente etapa; no garantía de ausencia absoluta de vulnerabilidades.
