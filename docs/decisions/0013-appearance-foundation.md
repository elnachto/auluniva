# ADR 0013: controles comunes y base ampliada de Apariencia

Fecha: 2026-10-10. Estado: implementado para revisión.

El responsable rechaza el control de movimiento permanente en cada cabecera,
el menú de idioma y la cápsula de ubicación; pide centralizar el diseño y avanzar
ahora con Apariencia. La delegación de Organización sigue pendiente.

## Decisión

Un botón Preferencias abre dialog modal nativo con idioma y movimiento personales.
Mantener preferencia existente, prioridad de movimiento reducido y pausa de ciclos
en segundo plano. No mezclarlo con el tema de la institución. Cierre explícito,
Escape y retorno de foco nativos. Idioma usa ChoiceField compartido con Apariencia:
radio HTML, fieldset/legend y etiquetas visibles; evitar reconstruir teclado y
selección con un listbox propio para grupos de dos/tres opciones.

LocationPath representa antecesores accionables y nivel actual con nombres,
sin superficies anidadas. Los nombres institucionales no se traducen. Opciones
de destino numerosas mantienen select nativo, paginación y foco existentes;
su menú del sistema no se ha reemplazado por un selector personalizado.

workspace-controls.css es la fuente de controles/patrones comunes y consume
tokens de packages/appearance. workspace.css queda para composición específica,
workspace-motion.css para entradas/respuestas. Muestras del editor consumen
esa misma proyección. No introducir dependencia de editor/arrastre todavía.

Contrato 2 agrega canvas (white/warm/mist) y spacing (comfortable/compact).
Fondos claros fijos conservan legibilidad; no son colores arbitrarios de texto.
La densidad ajusta paneles, filas y grupos sin reducir altura táctil de controles.
Guardado comparte autorización institucional, origen, bloqueo, revisión y evento
atómico existentes. Solo se amplía GRANT UPDATE a las dos columnas nuevas.

Migración 8 agrega mist/comfortable equivalentes a la instalación anterior,
actualiza schema_version a 2 y conserva color/fuente/formas/revisión/fecha.
Eventos antiguos siguen en su esquema. Peticiones anteriores que omiten los
campos conservan el estado vigente dentro de la transacción, evitando un reset.
La web actual requiere respuesta 2; desplegar web y API juntas tras migrar.

## Límites y verificación

No hay CSS libre, bloques, editor de código, publicación independiente, historial
restaurable por UI, identidad subida, sincronización del tema entre pestañas o
multitenancy. No ampliar permisos de personas ni notas junto al tema.

Cinco pruebas de contrato y trece API/PostgreSQL, incluyendo migración sobre tema
previo, persistencia de campos nuevos y escrituras de cliente anterior. Pruebas
de idioma/disponibilidad, tipos y compilaciones; UI con cuenta temporal en
localhost, sin sobrescribir tema real. Detalle y pendientes en entrega y diario.

Referencias usadas para los controles nativos:
[MDN: dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)
y [MDN: radio](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/radio).

## Revisión20b · 2026-10-11

Navegar Grupos/Periodos deja de usar ChoiceField de configuración. WorkspaceTabs
común sirve planificación y aula: IDs locales, paneles ARIA, teclado y montaje
solo activo. Selección automática por flechas conserva el comportamiento del aula;
las consultas siguen asíncronas/abortables y muestran carga, sin prefetch de todos
los módulos o garantía de latencia instantánea. Revisar activación manual si la
latencia en despliegue dificulta la navegación. Base: [W3C Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
No certificación de accesibilidad. Radios nativos siguen siendo opciones de tema.

ApertureArtwork comparte el arte aprobado entre login/cabeceras/Inicio, con tokens
y movimiento común. Marco muestra nombre institucional autorizado. La renovación
no modifica tema guardado, contratos, API, autoridad o datos. Primer Studio
propuesto en studio-roadmap.md, pendiente de revisión antes de implementarlo.
