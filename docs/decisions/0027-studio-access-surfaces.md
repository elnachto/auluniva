# ADR0027: material, forma y espacios del acceso

Fecha: 15 de octubre de 2026. Incremento25; implementado para revisión.

## Alcance

El responsable autoriza continuar Studio después de composición por bloques.
Esta entrega permite ajustar la tarjeta del formulario y el espaciado del acceso:
material solid/glass, forma inherit/square/rounded, padding y gap con opciones
inherit/compact/generous. No estilos libres, cambio global del LMS ni otros materiales.

## Contrato y compatibilidad

AccessPage conserva schemaVersion1 e incorpora surface opcional. Cuando existe,
sus cuatro claves son obligatorias y exactas; solo admite las opciones registradas.
Omisión en documentos previos hereda solid e inherit para forma y espacios, sin
cambiar su aspecto original. Normalización crea copias; no reescribe filas o
snapshots históricos. Tema2 y composición mantienen sus contratos y permisos.

Materiales y formas afectan a la tarjeta de acceso y sus controles. Gap controla
la distancia entre bloques de esta página; padding controla el interior de la tarjeta.
La forma Original hereda los tokens institucionales. Restablecer estilo del acceso
prepara solo esos cuatro valores originales, conservando orden, contenido, títulos
y tema. Restablecer composición no borra estos ajustes de superficie. Volver al
diseño completo sigue restableciendo todo en el documento local.

Persistencia JSON, borrador, publicación y recuperación existentes guardan toda
la configuración. Sin migración, nueva dependencia o ampliación de grants.
API valida antes de escribir y mantiene transacción, versiones, origen, sesión,
bloqueo/revalidación y contexto institucional. El publicado sigue siendo público.
Web/API actuales se despliegan juntas: un cliente estricto anterior no lee el campo
nuevo; enviar un documento completo sin surface prepara el estilo original.

## Superficie y lectura

AccessLayout comparte atributos registrados y un token de opacidad confiable entre
lienzo y acceso real. No se proyectan valores CSS libres desde el documento.
El cristal es claro y estático: base blanca de opacidad0.94, tinte derivado del tema,
desenfoque18px cuando se admite y reflejo interior. El fondo nunca depende de una URL
institucional. Forma y separación se proyectan con tokens locales sin cambiar el
marco de Studio, la marca, el arte de bienvenida o la administración.

La opacidad y el fondo conservador de contraste se definen juntos en el contrato:
floor(255 \* 0.94) da #efefef. Incluso sobre negro, la base queda por encima de ese
umbral por canal. El tinte del tema es más claro. El título del formulario debe
cumplir4.5:1 contra ese fondo conservador, sin redondear. En sólido se mantiene el
fondo blanco previo; bienvenida conserva la validación contra su canvas. null
conserva el grafito original. Los textos secundarios #666 y controles blancos
permanecen legibles con esa base. No se ofrece ajuste libre de opacidad.

Un color válido en blanco puede ser rechazado al activar cristal; el editor conserva
última vista válida y bloquea guardar/publicar hasta corregirlo. No oscurecer colores
institucionales automáticamente. Contrato/API prueban ese cambio contextual.

Sin soporte de backdrop-filter, fondo blanco. prefers-reduced-transparency usa fondo
blanco sin desenfoque. Forced colors usa Canvas/CanvasText; las formas y el formulario
no desaparecen. Esas reglas están implementadas, pero no se simularon todas las
preferencias del sistema o navegadores. Movimiento/reducción de movimiento previos
se conservan; no hay nuevas animaciones automáticas. En móvil padding amplio baja
a24px y compacto a16px, sin reducir la altura de los campos.

## Evolución

Una institución por instalación; mismos alcances. CSS/código avanzado, nuevos
materiales, importación y otras páginas requieren un siguiente diseño y revisión.
Estos ajustes no constituyen aislamiento para ejecutar código institucional ni
autorización sobre personas, notas o contenidos. Resultados reales, archivos y
pasos de prueba en entrega25; no auditoría exhaustiva de accesibilidad/seguridad.
