# Apariencia institucional

## Incremento27: Deshacer y Rehacer

El panel conserva hasta50 pasos locales. Deshacer vuelve al ajuste anterior y
Rehacer lo recupera; una nueva edición tras Deshacer reemplaza la rama futura.
Importar, restablecer o recuperar una publicación son acciones recuperables.
Guardar conserva los pasos; publicar, descartar, consultar estado o recargar
empiezan otro historial. Volver al borrador guardado/publicado conserva la acción
anterior de restablecimiento, ahora diferenciada del paso a paso.

Atajos fuera de campos: Ctrl/Meta+Z y Ctrl/Meta+Mayús+Z o Ctrl+Y. Escribir dentro de
campos conserva Deshacer nativo. No se guardan pasos entre sesiones ni se envían
en el archivo exportado. Leer ADR0029 y entrega27; revisión visual pendiente.

## Incremento26: reutilizar un diseño

Studio → Importar y exportar descarga el tema y el acceso del editor, incluidos
los textos es/en y cambios locales válidos. Archivo JSON de hasta128KiB; no es un
backup de cuentas o cursos. Elegir archivo valida primero y Probar en el editor
lo prepara en el lienzo. Cancelar conserva el diseño actual. Si hay cambios locales
se indica que serán reemplazados; puedes exportarlos antes.

Importar no guarda ni publica. Guardar borrador lo conserva; Publicar crea otra
revisión por el recorrido existente. Deshacer recupera el borrador/publicado del
destino, no las ediciones locales previas a la importación. Formatos desconocidos,
campos ajenos o contraste insuficiente se rechazan. No CSS/JS libre ni activos de
marca en el archivo. ADR0028 y entrega26 reúnen contrato y pruebas vigentes.
Incremento25, 15 de octubre de 2026. Contrato de tema: versión2; Apertura viva2.31.

## Interfaz vigente: Studio

Apariencia abre Studio: edición por familias globales y vista real del acceso,
con escritorio/móvil. El cambio local afecta solo al lienzo; Guardar borrador lo
conserva para retomarlo sin cambiar la instalación. Publicar aplica el borrador
guardado con confirmación y crea una revisión. Historial permite preparar una
versión anterior, guardarla y publicarla como revisión nueva. Un borrador compartido
por institución, con contador propio/base publicada y conflictos explícitos.
Consultar estado o salir pierde cambios locales; el borrador guardado permanece.
Deshacer vuelve al borrador guardado o al publicado. Descartar es compartido y pide
confirmación. Ahora también permite editar textos bilingües y estilos de los dos
títulos del acceso. Guía actual, pruebas y archivos en
[entrega22](deliveries/22-studio-access-elements.md); decisiones en ADR0024/0025.
El pequeño incremento23 añade alineación Inicio/Centro/Final para cada título,
desde Estilo de este título. Solo se aplica al título seleccionado; texto y campos
conservan su alineación. Se guarda/publica con el documento existente, sin migración.
Guía y archivos en [entrega23](deliveries/23-studio-heading-alignment.md).

Composición añade orden real de bienvenida/formulario, distribución en una o dos
columnas, partes opcionales y hasta cuatro textos adicionales es/en. Se mueven
en panel por arrastre o Antes/Después y se publican con el documento existente.
Formulario y títulos no se pueden ocultar. Simplificar en móvil controla arte y
nota; vacío en un texto adicional no muestra ese idioma. Restablecer composición
elimina los textos adicionales del documento local y conserva los textos/estilos
originales editados. Sin migración o dependencia nueva. Guía vigente y archivos en
[entrega24](deliveries/24-studio-access-composition.md), decisiones en ADR0026.

Estilo del acceso añade sólido/cristal, forma original/recta/redondeada, espacio
interior y separación entre bloques. Son ajustes de esta página; Superficies sigue
controlando el tema general. Forma/interior/material afectan al formulario. Cristal
exige contraste de título más conservador y mantiene última vista válida si falla.
Restablecer estilo conserva composición, contenido y títulos. Se guarda/publica con
el mismo documento, sin migración. Guía actual en
[entrega25](deliveries/25-studio-access-surfaces.md), decisión ADR0027.

Las secciones siguientes conservan el contrato y la evolución anteriores. El botón
Guardar que aplicaba directamente y Cancelar pertenecen a la interfaz previa.

## Interfaz anterior: incrementos07 y10

Administración → Apariencia. Color principal #RRGGBB, fuente de títulos entre
Bricolage y Hanken ya instaladas, formas redondeadas o suaves, fondo blanco/marfil/
niebla y espaciado amplio/compacto. Opciones visibles con radios nativos, sin menús
del sistema para estas elecciones cortas. La lectura permanece
en Hanken. Cambios se previsualizan solo en la pantalla actual hasta guardar.
Cancelar consulta de nuevo; salir descarta el borrador. Cambiar idioma lo conserva.
«Volver al estilo de Auluniva» prepara valores predeterminados: también exige Guardar.

Guardar afecta acceso y administración de la instalación. Otra pestaña abierta
conserva su tema hasta recargar o volver a montar el marco; no hay sincronización
global en tiempo real. El logo del proyecto permanece aprobado; subir identidad
institucional, layouts, módulos y tipografías adicionales son trabajo posterior.
La portada pública no se convierte en la web de la institución en este incremento.

## Contrato

packages/appearance es un paquete real compartido por web/API: defaults,
validación, cálculo de luminancia sRGB, contraste con blanco y proyección de tokens.
JavaScript ESM más declaraciones TypeScript, sin biblioteca nueva. schemaVersion
identifica la estructura (2); version controla ediciones (0 antes de guardar).
No confundir versión de esquema, versión de registro y futuros temas publicados.

GET /api/v1/appearance es público explícito: devuelve solo campos visuales,
schemaVersion, version y updatedAt. Es necesario para el acceso previo al login.
No devuelve ID institucional, actor, correos, sesiones ni historial.
GET /api/v1/appearance/manage exige appearance:read; PATCH /api/v1/appearance
exige appearance:update, sesión, origen y cabecera propia. Solo permite brandColor,
headingFont, corners, canvas, spacing y version. No acepta una institución desde el navegador.
La octava migración añade valores iniciales equivalentes al tema anterior, conserva
color/fuente/formas, revisión y fecha y no reescribe eventos históricos del esquema 1.
Una petición del editor anterior puede omitir canvas/spacing: conserva los valores
actuales dentro de la misma transacción. La web actual exige respuesta de esquema 2;
web y API deben desplegarse juntas tras aplicar la migración.

Bloqueo asesor por institución y comparación de versión dentro de una transacción
serializan primer guardado y cambios posteriores. Un evento guarda before/after y
actor de sesión; un error del evento revierte todo. 409 VERSION_CONFLICT pide
cancelar/consultar, nunca sobrescribe automáticamente. Un fallo de red también
bloquea repetir el guardado hasta consultar: la respuesta perdida podría corresponder
a una escritura confirmada. Rol SQL sin DELETE ni lectura/edición del historial.
Dueño SQL y credenciales directas de API siguen dentro de la frontera de confianza.

## Accesibilidad y seguridad

Color hex completo, contraste mínimo sin redondear de 4,5:1 con blanco.
Hover oscurecido y tinte mezclado hacia blanco; pruebas comprueban combinaciones.
No es una auditoría completa WCAG ni garantía de accesibilidad de módulos futuros.
Fuentes, formas, fondos y espaciados tienen listas permitidas. Fondos claros y
superficies blancas conservan las parejas de lectura; compactar no reduce controles
por debajo de 44 px. No hay CSS libre, URLs, HTML,
scripts, plugins ni fuentes remotas del usuario. React proyecta solo tokens conocidos.
La configuración no modifica permisos, estructura académica ni autenticación.

Servidor Next lee solo la API, sin acceso a PostgreSQL. Sin caché para este primer
alcance. Fallos de lectura conservan tema seguro con aviso de falta de confirmación;
el editor requiere lectura autorizada antes de guardar. No almacenar tema en una
cookie como autoridad: PostgreSQL contiene el valor institucional.

## Ampliar

Añadir campo al contrato, tipos, validación, migración y traducciones es/en; definir
default para registros existentes y nueva schemaVersion si cambia estructura.
Separar preferencias personales de tema institucional cuando existan.
Layouts/módulos deberán usar componentes registrados con permisos propios.
Archivos de identidad necesitarán su recorrido seguro de almacenamiento/validación;
no admitir SVG ejecutable o URL externa solo para acelerar esa etapa.
Para varias instituciones, sustituir resolvedor de instalación por contexto autorizado,
acotar caché y referencias; el modelo por institution_id reduce cambios pero no
implementa multitenancy. Nuevos colores de superficies/texto requieren revisar cada
pareja de contraste, no reutilizar sin más la prueba sobre blanco.

## Evolución hacia Studio

El responsable pide conservar una evolución amplia: hojas de estilo propias,
composición de páginas y movimiento de sus elementos, además de temas y módulos.
Los cinco ajustes actuales no son el alcance definitivo de la personalización.
Los cursos y el inicio consumen tokens; contenido, disposición y permisos son
responsabilidades separadas, para poder cambiar diseño sin migrar datos académicos.

El editor de páginas deberá guardar un esquema versionado de bloques/componentes
registrados, su orden y disposición, validando entradas y permisos en servidor.
CSS institucional necesitará permiso específico, alcance de selectores al LMS,
vista previa/publicación/reversión y revisión de URLs/importaciones, recursos,
estados accesibles y riesgo de ocultar información o controles. No basta aceptar
una cadena en themeTokens. No habilitar scripts arbitrarios con una hoja de estilo.
Estas son decisiones pendientes de diseño e implementación; hoy no se admiten
CSS personalizado ni edición de posiciones. No iniciar Studio en el incremento 08.

## Studio: dirección ampliada, todavía pendiente

Tras elegir Organización primero, el responsable prioriza ahora Apariencia y
la centralización de controles; la delegación no se da por completada. Conserva el objetivo de una
personalización mucho más amplia que color, fuente y formas. No restringir su
diseño futuro a los cinco ajustes actuales. Dos modos sobre el mismo documento
versionado, sin duplicar configuraciones incompatibles:

| Modo     | Recorrido previsto                                                                                                 | Persistencia prevista                              |
| -------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| Visual   | Elegir superficies/tipografía, mover bloques, configurar módulos y disposición; opciones con nombres comprensibles | Esquema validado de tema y composición             |
| Avanzado | Editar configuración declarativa y CSS con errores localizados y vista previa; importar/exportar                   | El mismo esquema y una hoja institucional revisada |

Orden futuro, con revisión del responsable entre entregas: mejorar primero la
composición predeterminada del LMS, ampliar tokens reales, añadir bloques
registrados y su disposición, y luego configuración avanzada/CSS. Mostrar una
vista previa con tamaño escritorio/móvil y cambios sin publicar. Guardar borrador,
publicar una versión y restaurar una anterior serán operaciones diferentes,
con permisos y auditoría. Las personas sin conocimientos técnicos deberán poder
configurar el espacio sin abrir un editor de código.

El documento visual deberá validar componentes registrados, propiedades, límites
y accesibilidad en servidor; nombres y contenidos institucionales no se traducen
automáticamente. No guardar fuente JavaScript ejecutable junto al tema. La hoja
CSS requiere análisis propio: selectores, recursos externos, @import, fuentes,
URLs y reglas que puedan ocultar controles o información. Una regex o un token
no son aislamiento suficiente. Diseñar una previsualización aislada antes de
habilitar CSS libre y definir el alcance sobre la interfaz publicada; la hoja de
una institución no debe alterar formularios del proyecto ni autoridad académica.

Editor de código, librería de arrastre y paquetes de CSS quedan por elegir cuando
haya una operación concreta. No se ha añadido ninguna de esas dependencias.
Mover elementos no moverá usuarios, cursos o permisos. Cada esquema tendrá
versión y migraciones; el diseño predeterminado seguirá Apertura viva, con
profundidad, composición y movimiento que se pueda desactivar. STYLE_NAME.md
registra que la valoración visual del LMS continúa pendiente.

## Pruebas actuales

pnpm.cmd test:appearance: cinco pruebas de contrato y trece HTTP/PostgreSQL en
base temporal separada. Regresiones: test:identity, test:organization,
test:institution, test:i18n y test. Pasos manuales en docs/testing.md.
Guardado desde el navegador en la institución real queda a elección del responsable.

## Una fuente para controles y tokens

packages/appearance proyecta colores, fuentes, radios, fondo y densidad. No guardar
CSS por pantalla. workspace-controls.css define botones principales/secundarios,
campos, selección, diálogos, rutas y densidad de los patrones existentes;
workspace.css conserva composición específica y workspace-motion.css movimiento.
ChoiceField se reutiliza en Apariencia e idioma; LocationPath en la organización.
Las muestras consumen la misma proyección de tokens. Los selectores con muchas
opciones, como Mover, conservan HTML select y su paginación, con estilo compartido;
no se ha construido un listbox personalizado para sustituir su menú nativo.

Preferencias agrupa idioma y movimiento personales sin guardar tema institucional.
Dialog modal nativo, botón de cierre, Escape y retorno de foco. La portada conserva
su control propio. No hay sincronización del tema institucional entre pestañas.
Las superficies elegibles son fondos del espacio, no colores arbitrarios de texto.
CSS propio, fuentes subidas y composición de bloques siguen pendientes.

Referencias: [W3C: contraste mínimo](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
y [OWASP: autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## Prioridad actual y libertad futura

El responsable retoma organización y permisos en el incremento 11. Se conserva
el tema centralizado actual; los formularios de responsables usan sus controles
y tokens. Studio posterior deberá permitir composición libre, formas cuadradas,
glass/gooey y CSS institucional, con modo visual y editor avanzado. Son objetivos,
no opciones habilitadas todavía. No acoplar el diseño de Apertura viva a permisos
ni a reglas del dominio. El alcance y aislamiento de CSS se resolverán antes de
permitir ejecutarlo. Revisar la etapa de responsables antes de avanzar.

## Composición por curso desde incremento19

Personalizar aula añade orden/nombres/secciones visibles y vista lista/tarjetas de
unidades con documento persistente por curso. No reemplaza el tema institucional
ni exige appearance:update: course:structure es capacidad independiente. Registro
compartido en @auluniva/appearance/course-layout, esquema1/defaults/validación/tipos.
Preview real de lectura y cancelación; Guardar aplica configuración versionada.
No CSS/JS, bloques arbitrarios, campos académicos, drag/drop, historial restaurable
o Studio completo. Ocultar en diseño no revoca permisos. Guía course-structure.md.

Revisión20b: cabeceras, bienvenida, navegación y pestañas consumen los mismos
tokens/controles. Cambiar color/formas/fuente en preview cambia también cabecera
y arte compartido; Cancelar conserva el tema publicado. No nuevas opciones ni
contrato persistente. Studio puede proponerse como siguiente incremento con
lienzo autorizado, borrador/publicación/versiones y restauración. Alcance propuesto
en [studio-roadmap.md](studio-roadmap.md), aún no implementado.

## Incremento22: textos y estilos de elementos

Bienvenida y Tarjeta de entrada permiten editar título/descripción; bienvenida
incluye nota. Elegir Texto en cambia el idioma de la vista previa, no de la interfaz.
Vacío usa el original de ese idioma. Estilo de este título abre tamaño, fuente y
color específicos; la fuente puede heredar el tema. Un título propio no modifica
los títulos del LMS. Contraste contextual en canvas/blanco, validado por la API.

Mismo borrador/publicación/historial del21. Restablecer este elemento prepara sus
textos y estilos originales para ambos idiomas, conservando el otro. Volver al
diseño prepara todos los defaults. Recuperar versión conserva su documento completo;
un snapshot previo sin elementos usa herencia. No CSS/bloques/libertad de fuente o
pixels todavía. Guía y archivos en entrega22, decisiones en ADR0025.
