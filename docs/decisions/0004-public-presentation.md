# ADR 0004: presentación del proyecto y configuración de instancia

Fecha: 2026-10-10. Estado: implementada para revisión del responsable.

## Decisión

La raíz / presenta el proyecto Auluniva. /documentacion contiene la guía web y
/descargar informa sobre versiones y permite descargar una guía TXT real.
/instalacion conserva el registro institucional y las comprobaciones de servicios.
No hay un registro público de personas ni un login ficticio.

Mantener las rutas en apps/web durante esta iteración. La presentación pública
no consulta la base ni necesita la API. Una futura separación de despliegues
podrá reutilizar el contenido y componentes sin transportar el instalador.
Los permisos de bootstrap siguen comprobándose en NestJS; mover su ruta no
la convierte en privada ni sustituye las futuras sesiones de usuarios.

## Lenguaje visual

«Apertura viva», revisión del 2026-10-10 definida en STYLE_NAME.md: blanco,
cinabrio y grafito, títulos Bricolage Grotesque y lectura Hanken Grotesk.
Volúmenes SVG abiertos, profundidad y composición asimétrica. Sustituye la primera
propuesta «Claustro vivo» por petición del responsable. Sin monograma,
eyebrows, rayas decorativas o métricas inventadas.

La coreografía usa animaciones CSS nativas ligadas al scroll, sticky y un acento
de texto con transformación temporal. Soporte progresivo con @supports; contenido
visible sin timelines. Control global para apagar el movimiento, pausa del ciclo,
preferencia reducida y suspensión cuando la pestaña está oculta.
No añadir una biblioteca de animación ni controlar el scroll de la persona.

## Consecuencias

Esta iteración prepara presentación y recorridos de navegación; no implementa
cuentas, cursos, campus, hosting, Studio ni distribución pública. La guía descargada
y la guía web deben actualizarse juntas al cambiar requisitos de instalación.
La licencia y el repositorio público siguen pendientes. No ofrecer un ZIP ficticio.

Referencias y criterios de revisión visual en STYLE_NAME.md. Los resultados
ejecutados y las limitaciones se registran en docs/development-journal.md.
