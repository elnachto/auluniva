# ADR0026: composición registrada del acceso en Studio

Fecha: 14 de octubre de 2026. Incremento24; implementado para revisión.

## Alcance autorizado

El responsable pide un avance grande después de revisar títulos y alineación.
La entrega añade composición del acceso real: distribución en una o dos columnas,
orden de bienvenida/formulario, orden y visibilidad de partes de la bienvenida
y hasta cuatro bloques adicionales de texto por idioma. Arrastre complementario
en panel y alternativa equivalente con botones. No se amplía a portada o aulas.

## Documento y conservación

AccessPage mantiene schemaVersion1 y añade composition opcional. Su omisión hereda
la disposición original. Si está presente, exige exactamente:

- layout: columns o stacked.
- order: permutación completa de welcome/login, sin duplicados.
- welcome: entre cuatro y ocho elementos con identidad única.
- loginDescription: booleano para la descripción del formulario.
- compactMobile: booleano para ocultar arte y nota en móvil.

Los cuatro elementos originales title/description/artwork/note deben estar presentes.
title siempre es visible. Cada uno conserva su identidad y visible booleano;
no admite CSS, HTML, tipo o propiedades extra. Los adicionales usan id text-UUIDv4,
visible y text con es/en nullable, 1200 caracteres por idioma, texto Unicode literal
sin controles salvo salto de línea/tab. Máximo cuatro; ID estable al mover/editar.
Un idioma vacío no muestra ese bloque; no copia automáticamente el otro idioma.
El texto inicial usa el catálogo del idioma de contenido seleccionado.

La normalización copia en memoria y completa composición en documentos anteriores.
No actualiza filas o snapshots históricos. Sin nueva migración o permiso SQL:
access_page y los borradores/revisiones JSON existentes guardan el documento completo.
Los contratos de tema y sus cinco ajustes conservan versión2 y alcance.
Web/API actuales se despliegan juntas. Clientes anteriores con validación estricta
no leen la nueva propiedad; enviar un documento completo sin composition restablece
la composición original, no debe interpretarse como una edición parcial de bloques.

Guardar, publicar, descartar, versionar y recuperar mantienen su transacción,
conflictos, sesión, revalidación tras bloqueo, contexto institucional y auditoría.
appearance:read/update siguen siendo los permisos institucionales; no hay grants
por sector implícitos, permisos de notas o nuevas cuentas. Lo publicado es público.

## Render y accesibilidad

AccessLayout comparte el mismo orden DOM entre acceso y lienzo. No usa CSS order
para fingir el movimiento. El primer bloque recibe h1 y el siguiente h2, también
durante la consulta de AccountAccess. Formulario siempre presente y operativo:
etiquetas, validación, autocomplete, submit, destino y errores no son bloques
editables. Arte opcional usa el SVG aprobado; no representa una nueva identidad.

AccessWelcome recorre el orden registrado y filtra ocultos; React escapa todos
los textos. Ocultar un elemento conserva su contenido. Simplificar en móvil tiene
precedencia sobre visibilidad del arte/nota en pantallas menores de52rem; apagarlo
permite mostrarlos. Otros textos no se ocultan automáticamente. Formulario visible
incluso si todo lo opcional se oculta. Apilado se limita a40rem; móvil usa una columna.

ReorderList compartido ofrece Antes/Después, foco al bloque movido y anuncio de
posición completo por idioma. El arrastre HTML nativo es complementario en escritorio;
solo acepta una operación iniciada por un handle de esa lista, nunca payload externo
o de la otra lista. Soltar coloca en la posición del bloque destino; no hay arrastre
libre sobre el lienzo. Añadir enfoca el textarea; eliminar devuelve foco a Añadir.
Panel más ancho, familias en dos columnas y bienvenida plegable reducen carga visual.
Controles comunes/tokens, es/en y Preferencias/movimiento reducido conservados.

Restablecer composición vuelve a orden/distribución/visibilidad originales y elimina
los bloques adicionales del documento local. Conserva textos y estilos originales
de los dos elementos. Se puede deshacer o recuperar desde historial si se publica.
No equivale a restablecer todo el tema.

## Evolución y límites

Una institución por instalación; no multitenancy completo. Registro puede incorporar
tipos/ubicaciones futuras con validación, permisos, adaptadores y render propios.
No código/CSS libre, URLs de imágenes o fuentes externas, HTML, importador/exportador,
formulario eliminable, campos privados, calificaciones o composición de todas las
páginas. La vista previa del mismo origen sigue siendo solo código de confianza de
la aplicación; no es un aislamiento para ejecutar estilos/código arbitrarios.
Arrastre táctil, lector de pantalla exhaustivo, todos los navegadores y RTL completo
no se dan por verificados. Resultados reales y pruebas en entrega24.
