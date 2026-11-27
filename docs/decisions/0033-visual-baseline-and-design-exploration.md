# ADR0033: prohibiciones visuales y comparación antes de integrar

2026-10-17, cierre2026-10-19. Prohibiciones adoptadas por petición expresa del responsable;
las dos direcciones se compararon antes de la primera integración30b descrita abajo.

## Motivo y decisión

El responsable identifica como genérica la combinación de pasteles/grises,
iniciales e iconos en cuadrados redondeados. Revisamos la composición real29a:
la acumulación de superficies, radios y sombras resta jerarquía. No consideramos
estos recursos una prueba de autoría de IA ni una prohibición universal de diseño.

STYLE_NAME.md2.39 contiene reglas vinculantes para el diseño base de Auluniva.
Prevalecen sobre indicaciones históricas contradictorias, sin simular que ya se
corrigieron todos los componentes existentes. Mantener marca Apertura, controles,
accesibilidad y preferencias de movimiento. La personalización institucional
puede elegir otras expresiones; estas reglas no recortan el alcance de Studio.

Explorar primero Integrantes con idénticos datos ficticios y acciones de muestra:
Apertura editorial (fuentes actuales, superficie de curso grafito, lista abierta)
y Académica editorial (Source Serif4/Source Sans3, navegación grafito, curso sin
contenedor). No elegir ni publicar una alternativa automáticamente durante30a.

## Aislamiento y reutilización

HTML/CSS/JS en docs/mockups; servidor Node de revisión en127.0.0.1:4180 con lista
cerrada de archivos. Sin proxy, DB, cookies, cuentas, matrículas o llamadas a API.
Solo GET/HEAD; rutas ajenas404 y escrituras405. Textos en catálogos tipados es/en
existentes, filtrados por prefijo designPreview. Se escapan al renderizar HTML;
el cliente actualiza mediante textContent. Datos de muestra no se traducen.

Fuentes y SVG aprobados se sirven desde sus archivos existentes; no se instalan
paquetes ni se reemplaza el logo. Las fuentes conservan sus licencias SIL OFL1.1
en los paquetes instalados. Sin CDN o servicio externo. La maqueta no es un tema
importable de Studio; la integración requerirá tokens y componentes compartidos.

## Referencias y límites

Investigación de la conversación previa: [MIT: tipografía](https://brand.mit.edu/typography),
[MIT: color](https://brand.mit.edu/color) y
[Stanford: tipografía](https://identity.stanford.edu/design-elements/typography/).
Se toman principios de jerarquía y contraste, no su marca o composiciones exactas.

No cambia API, contratos, permisos, CSS de producción o tema guardado. No pretende
una auditoría completa del LMS ni certifica accesibilidad. Pruebas ejecutadas y
límites se registran en entrega30a y diario. Esperar revisión antes de integrar.

## Continuación30b · 2026-10-19

Tras entregar la comparativa, el responsable indica «sigue». Se explicita como
supuesto tomar Apertura editorial, previamente recomendada, y limitar la primera
integración a Integrantes. No se registra como elección expresa de la alternativa
ni aprobación de renovar todo el marco. Entregar para revisión antes de ampliarlo.

GroupMembers comparte MemberIdentity entre lista y formularios; retira iniciales,
iconos decorativos y cápsulas. group-members.css compone con los tokens actuales;
workspace-motion excluye estas filas del hover elevado, conservando entradas y
Preferencias. No cambia el contrato de tema, permisos, API o datos. La ayuda del
curso aclara la independencia entre pertenencia y matrícula. Entrega30b documenta
las pruebas ejecutadas; la envoltura general queda pendiente de otra revisión.

## Continuación30c · 2026-10-19

Ante otra indicación de continuar, extender la dirección a Periodos y grupos.
Introducir workspace-records.css para centralizar filas abiertas y controles de
acciones con Integrantes, retirando duplicados de group-members.css. El movimiento
común excluye workspace-record-row de la elevación al hover; conserva entradas,
diálogos y Preferencias. La cabecera académica deja de repetir el arte decorativo;
no se altera la portada, marca o envoltura de otras secciones.

Mostrar relaciones que ya proyecta la API (asignatura, periodo y curso) como
dl/dt/dd; estado textual. Fechas mantienen Intl/UTC para días de calendario.
Catálogos es/en y nombre accesible específico al abrir un curso. Las acciones,
formularios, condiciones de permisos y versiones permanecen; sin API, migración
o contrato de Studio nuevo. Entrega30c registra pruebas y revisión pendiente.

## Continuación30d · 2026-10-19

Continuar con Asignaturas usando la base editorial. Generalizar las clases de
nombre, metadatos y pie en workspace-records.css; Planificación adopta los mismos
nombres sin modificar consultas o acciones. Estado y fecha de actualización se
separan de nombre/código/descripción. time mantiene la fecha localizada existente.

Descripciones extensas (umbral de longitud280) usan details/summary nativo con
texto traducido, sin recortar el contenido guardado o ejecutar HTML. Cortas a la
vista; ninguna descripción ficticia al faltar contenido. Campos, permisos y
contratos de creación/edición siguen intactos. No persistir apertura del details
ni presentarla como composición configurable en Studio. Entrega30d registra límites.

## Continuación 30e · 2026-10-19

El responsable solicita una maqueta de clase desde la perspectiva del estudiante,
con contenido, imágenes y actividades. Preparar un HTML separado en el servidor
loopback de maquetas, no contenido ficticio en la institución ni otra ruta pública
del LMS. Apertura editorial con lectura central, índice y acompañamiento lateral;
propuesta para revisar antes de integrar mediante componentes y tokens de Studio.

Dos fotografías históricas de NASA se almacenan localmente para que la muestra
no dependa de imágenes remotas. Conservar fichas y créditos en assets/CREDITS.md;
no atribuirlas a Auluniva ni relicenciarlas como material original GPL. No implican
respaldo de NASA. Texto didáctico y docente ficticios, escritos para este ejemplo.

Interfaz y muestra didáctica es/en en catálogos tipados; fechas Intl/UTC. La doble
versión del ejemplo no introduce traducción automática del contenido institucional.
Práctica con retroalimentación y respuesta escrita solo en memoria, sin persistencia,
red de aplicación, carga de archivos, matrícula o calificación. GET/HEAD de recursos
locales y descarga de una guía TXT; sin sesiones o base de datos. El servidor envía
solo las claves del mockup solicitado, conservando la propuesta de Integrantes.

No se añade un motor nuevo ni se afirma que estos bloques ya sean configurables
en Studio. La integración real necesitará mantener el modelo de contenidos,
permisos y progreso persistente. Entrega 30e registra las verificaciones y el
bloqueo de la vista previa integrada, sin atribuir pruebas visuales no ejecutadas.

## Continuación 30f · 2026-10-19

El responsable valora la ausencia de recursos genéricos, pero observa la maqueta
seca y vacía respecto a Auluniva. Refinar la misma propuesta: introducción de
lectura cinabrio junto a fotografía, jerarquía tipográfica más marcada, opciones
de práctica con límites interactivos y tarea en grafito. No añadir tarjetas de
relleno, avatares de iniciales, iconos en baldosas o una nueva fuente. Mantener
el contenido, las dos imágenes y la separación respecto a datos institucionales.

Comenzar la lectura es un enlace al contenido, traducido en es/en. Navegación
izquierda e índice marcan ubicación con aria-current según la posición de lectura;
no simulan finalización. Lectura y práctica siguen siendo estados temporales de
muestra. Entradas y respuesta leve de fotografía solo con movimiento permitido.
Sin otra biblioteca, acceso de red de aplicación, persistencia, API o contrato
Studio. Integrar después de revisar esta composición con el responsable.

La pestaña abierta por el responsable permitió probar la propuesta sin repetir
el intento bloqueado anterior. Entrega 30f documenta las comprobaciones realmente
ejecutadas, corrección del título inglés móvil y límites pendientes.
