# ADR0025: elementos del acceso editables en Studio

Fecha: 14 de octubre de2026. Incremento22, implementado para revisión.

## Decisión y alcance

El responsable autoriza continuar tras explicar la edición visual en tiempo real.
El primer alcance es bienvenida y tarjeta de entrada: título/descripción y nota
de bienvenida, con tamaño/fuente/color propios para cada título. Son elementos
concretos del acceso público; no modifican cursos, portada o cabeceras del LMS.
Los cinco ajustes generales del tema conservan su alcance institucional.

accessPage es un documento registrado con schemaVersion1, welcome/login y claves
permitidas. Textos es/en separados y nullable; null hereda el catálogo original
del idioma, sin traducir ni copiar el contenido de otro. Título160 caracteres,
descripción1200 y nota400; sin controles salvo salto de línea/tab en párrafos.
Todo es texto literal escapado por React, no HTML ni contenido ejecutable.

Título: tamaño compact/default/large, fuente inherit/expressive/humanist, color
hex completo o null. Fuente inherit usa el tema institucional; color null conserva
el grafito original. Los estilos son comunes a las traducciones de ese elemento.
El contraste se valida sin redondeo: bienvenida sobre el canvas actual y tarjeta
sobre blanco, mínimo4,5:1. Cambiar fondo debe seguir cumpliéndolo. No CSS, URL,
tipografía remota o valor de estilo libre. Tampoco límites de tamaño en píxeles
o campos arbitrarios en esta entrega; el registro puede ampliar propiedades.

## Integración y continuidad

Tema conserva schemaVersion2. Appearance admite accessPage opcional con su esquema
propio; StudioSettings combina los cinco ajustes y el documento, sin confundir el
contador de publicación con versiones de esquema. La proyección de tokens del tema
ignora los campos de acceso. studioSettingsOf normaliza configuraciones anteriores
con elementos que heredan los originales y crea copias, sin mutar defaults.

Migración20 añade access_page JSONB nullable en institution_appearance y concede
UPDATE solo de esa columna. No reescribe tema, borrador, revisión, fecha o contador
anteriores. Borradores/revisiones antiguos se adaptan al leer/recuperar en la app;
los snapshots históricos se conservan. Web/API nuevas se despliegan juntas tras
migrar. Una versión antigua que solo lea apariencia puede ignorar la extensión.

PATCH appearance anterior continúa aceptando sus cinco ajustes y conserva el acceso
vigente; puede rechazar un cambio de fondo que rompa el contraste de un título
publicado. Un cliente anterior de borrador que omita accessPage conserva la edición
de acceso de ese borrador, o la publicada si no existe. La web actual siempre envía
el documento completo. Un cliente antiguo no puede restablecer acceso por omisión.

Publicación y eventos/historial/vaciado siguen siendo una transacción y usan los
contadores/permisos ya existentes. Recuperar una revisión nueva incluye textos y
estilos; recuperar una previa sin elementos prepara herencia de los originales y,
al publicar, crea una nueva revisión. No modificar historial para migrarlo.

## Interfaz real

AccessWelcome y LoginCard usan useAccessCopy tanto en acceso publicado como en
lienzo. AccountAccess comparte esa resolución durante la carga inicial. Campos,
autocomplete, submit y destino seguro de autenticación conservados. No editar
etiquetas de contraseña/correo, botón Entrar, avisos de error, marca o navegación.

Seleccionar el título de bienvenida o los botones de edición abre sus controles;
radios en el panel ofrecen la misma elección por teclado. Textos se actualizan en
el iframe sin recargarlo; escoger idioma recarga solo su vista para mostrar esa
variante y los originales correspondientes, sin cambiar idioma de la interfaz.
Los estilos se agrupan en un detalle plegable. Vacío usa original; Restablecer este
elemento borra sus variantes es/en y estilo local, conservando el otro elemento.
Volver al diseño prepara defaults completos; solo Publicar aplica esos cambios.

Un documento inválido bloquea guardar/publicar y mantiene la última vista válida.
Guardar conserva borrador, salir pierde lo no guardado, Deshacer vuelve al último
estado guardado; mismas confirmaciones y protección contra conflictos del21.
La herencia no es una copia: un catálogo original actualizado cambia lo heredado.

## Autoridad, publicación y evolución

appearance:read/update siguen institucionales. No nuevo rol ni autoridad por estilo.
Lo publicado es público antes de entrar; esto se señala en el editor. Borradores e
historial siguen privados. Misma ruta de lienzo, política SAMEORIGIN/self exclusiva
y validación de origen/emisor/documento; no ampliar excepciones de encuadre.

Una institución por instalación; documento y referencias acotados por institution_id.
No multitenancy, composición de bloques, arrastre, editor CSS, estilos glass/gooey,
identidad subida o personalización de páginas académicas. Su incorporación requiere
registro/contexto/versionado/contraste propios, sin convertir diseño en permisos.

Más idiomas: ampliar catálogo y registro de locales del documento, con adaptador
que complete claves nuevas en null para documentos/revisiones previos. El JSON y
esquema propio evitan añadir una columna SQL por idioma o reconstruir datos; no
se implementa traducción automática, importación ni nuevos idiomas en esta entrega.

Pruebas y límites reales en entrega22 y development-journal.md. No garantía absoluta
de seguridad, auditoría completa de accesibilidad o soporte para todos los navegadores.
Revisar este incremento antes de añadir composición o CSS.

## Extensión pequeña: incremento23, alineación

El responsable autoriza continuar con algo pequeño. align es una propiedad opcional
registrada del título: start/center/end, compartida entre sus idiomas. Su omisión en
documentos anteriores equivale a start. La normalización crea el campo en la copia
en memoria; no reescribe la fila o la revisión histórica. El esquema de acceso sigue
en versión1: nueva propiedad opcional con comportamiento original por omisión.
Una aplicación anterior que valida exactamente tres claves no entiende documentos
nuevos con align; actualizar web/API juntas, no prometer compatibilidad de lectura
inversa. Un cliente que envía un documento completo anterior sin align prepara start.

La API acepta solo los valores registrados, rechazando CSS u otros valores. El
render compartido aplica text-align exclusivamente a h1/h2; párrafos, campos y arte
no se desplazan. start/end se resuelven según la dirección de escritura, preparando
RTL sin implementar nuevos idiomas o soporte RTL completo. Misma autoridad y
publicación; sin migración, nuevos permisos o dependencias. Restablecer el elemento
incluye start. Pruebas y límites en entrega23.

