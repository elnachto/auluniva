# Diario de desarrollo

## 2026-10-07 — Propuesta y guía del incremento 01

### Acuerdos

Una institución por instalación con evolución institucional documentada.
Next.js, NestJS y PostgreSQL. Monorepositorio pnpm. Desarrollo manual.
Revisión del resultado antes de pasar a la siguiente etapa.
Personalización mediante tokens desde la primera pantalla.

### Qué existe realmente

Guía completa de código entregada fuera de la carpeta del proyecto.
Este documento, cuando sea copiado, forma parte de la implementación manual.
No se ha ejecutado la aplicación ni se han comprobado sus pruebas funcionales.

### Entorno observado

Node.js 24.13.0, pnpm 10.34.6, Git 2.55.0, Docker 27.3.1.
Docker Compose 2.30.3. El motor Linux de Docker no respondió.
Actualización de Node 24 y arranque de Docker pendientes.

### Archivos

Al completar la copia manual, existirán los archivos enumerados en la guía.
pnpm-lock.yaml se generará con pnpm install y debe conservarse en Git.

## 2026-10-08 — Implementación asistida del incremento 01

### Cambio autorizado por el responsable

El asistente crea los archivos. Cada implementación incluye instrucciones de
prueba y un resumen de una línea por archivo con su función y tecnología.
Se mantiene la revisión del incremento antes de pasar al siguiente.
La preferencia anterior de copia manual queda reemplazada por este acuerdo.

### Qué existe realmente

Web Next.js, API NestJS y configuración PostgreSQL en Docker Compose.
Pantalla de instalación con consulta real a la API, comprobación de PostgreSQL,
estados de error y botón para repetir. Tokens de diseño y accesibilidad inicial.
Documentación de arquitectura, decisiones, inventario y pruebas.
Todavía no existen institución persistida, usuarios, cursos ni módulos académicos.

### Ajustes durante la verificación

- Node global 24.13.0 se conserva; pnpm descarga y usa 24.21.0 para el proyecto.
- NestJS 12 usa ESM: se corrigieron package.json, configuración NodeNext e importaciones.
- Next.js actualizó los tipos y JSX y generó apps/web/AGENTS.md; se conserva ese archivo.
- Existe otro PostgreSQL escuchando en 5432. Auluniva usa 5433, configurable,
  y no modifica esa instalación existente.
- Se generó pnpm-lock.yaml y se prepararon los tres archivos locales de entorno.

### Resultados ejecutados

| Comprobación                                        | Resultado                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| pnpm install                                        | Aprobada; pnpm 10.34.6 y Node del proyecto 24.21.0.                                 |
| pnpm typecheck                                      | Aprobada en ambas aplicaciones, también tras generar los tipos Next.js.             |
| pnpm build                                          | Aprobada en ambas aplicaciones.                                                     |
| docker compose config --quiet                       | Aprobada.                                                                           |
| Web y API en desarrollo                             | Arrancan en 127.0.0.1:3000 y :3001.                                                 |
| Pruebas con EXPECTED_DATABASE_STATUS=unavailable    | Tres aprobadas, cero fallos.                                                        |
| Botón de comprobación                               | Actualiza la hora y los estados reales en el navegador.                             |
| API detenida                                        | La interfaz muestra ambos estados sin confirmar; no atribuye el fallo a PostgreSQL. |
| API reiniciada                                      | La interfaz vuelve a mostrar servicio disponible y base no disponible.              |
| Teclado                                             | Foco visible y enlace «Ir al contenido» lleva el foco a main-content.               |
| Pantalla a 320 px                                   | Sin desbordamiento horizontal; 305 px útiles y 305 px de contenido.                 |
| Zoom de 200 %                                       | Pendiente.                                                                          |
| Conexión sana, rol SQL y recuperación de PostgreSQL | Pendientes por fallo de Docker; no se declaran probados.                            |

### Bloqueo del entorno

Docker Desktop 4.36.0 intentó arrancar y falló al retirar un socket temporal:
`removing stale socket ... userAnalyticsOtlpHttp.sock: The file cannot be accessed by the system`.
El motor Linux no ofrece su canal de conexión; docker compose up -d --wait falla.
La revisión automática rechazó el intento de reiniciar Docker y eliminar ese
socket con el mensaje «blocked by policy», sin aportar un motivo más específico.
No se aplicó esa reparación ni se borraron datos, volúmenes o configuraciones.
Las pruebas con la base no disponible cubren el fallo, no una conexión sana.

### Entrega y continuidad

Resumen por archivo: docs/files.md. Pasos reproducibles: docs/testing.md.
Captura visual guardada fuera del repositorio en
C:\Users\Pc-s\.codex\outputs\auluniva\01-instalacion-2026-10-08.jpg.
Web y API quedaron activas para la revisión local; PostgreSQL de Auluniva no arrancó.
Resolver el arranque de Docker, verificar PostgreSQL y revisar con el responsable
antes de implementar cualquier funcionalidad siguiente.

## 2026-10-08 — Revisión visual y recuperación de Docker

### Solicitud del responsable

Reportó tres pruebas aprobadas con EXPECTED_DATABASE_STATUS=unavailable.
Pidió resolver la base no disponible y mejorar la estética: retirar el monograma A,
usar colores académicos y una fuente menos geométrica. Se revisa el mismo incremento;
no se introducen funcionalidades académicas nuevas.

### Reparación del entorno

Docker estaba cerrado; el único archivo de su carpeta temporal run era el socket
antiguo userAnalyticsOtlpHttp.sock. Renombrar el archivo falló por acceso del sistema.
Se verificaron las rutas y se conservó el directorio temporal completo, sin borrar,
como C:\Users\Pc-s\AppData\Local\Docker\run.backup-auluniva-20261008.
Docker recreó run y el motor 27.3.1 arrancó correctamente.
No se cambiaron datos, volúmenes, distribuciones WSL ni configuraciones.
La reparación evita la eliminación rechazada en el intento anterior.

PostgreSQL 18.4 arrancó con un volumen nuevo, rol auluniva_app y puerto local 5433.
El PostgreSQL existente del equipo que usa 5432 no se modificó.
El rol de la API se verificó sin superusuario, creación de bases/roles o replicación.

### Cambios visuales

Nombre Auluniva sin monograma ni logo provisional. Paleta de azul tinta, marfil,
granate y un acento ocre discreto. Source Serif 4 para títulos y Source Sans 3
para lectura y controles, servidas localmente con Fontsource 5.3.0 (OFL-1.1).
Distribución de dos columnas en escritorio y una columna en móvil.
Mensajes y estados accesibles conservados; la nota de alcance va después de las conexiones.

### Verificación

- Comprobación de tipos aprobada y nueva compilación web aprobada.
- Tres pruebas HTTP aprobadas con PostgreSQL conectado.
- Tres pruebas HTTP aprobadas tras detener PostgreSQL.
- Tres pruebas HTTP aprobadas tras reiniciarlo, con el mismo volumen.
- Interfaz: servicio y base muestran Disponible al repetir la comprobación.
- Fuentes cargadas y ausencia de monograma confirmadas en navegador.
- A 320 px no hay desbordamiento horizontal (305 px útiles y de contenido).
- A 1280 px se comprueba distribución de dos columnas y ausencia de desbordamiento.
- Navegación por teclado y salto al contenido comprobados.
- Nueve combinaciones de texto verificadas con contraste mínimo 5.66:1.
- Zoom de 200 % y valoración visual del responsable siguen pendientes.

Se dejan web, API y PostgreSQL activos para la revisión. Captura fuera del repositorio:
C:\Users\Pc-s\.codex\outputs\auluniva\01-academico-2026-10-08.jpg.
No avanzar a otra funcionalidad hasta revisar este resultado con el responsable.

## 2026-10-08 — Formas acogedoras y vista de personalización

### Solicitud del responsable

Eliminar permanentemente etiquetas pequeñas en mayúsculas encima de títulos y
rayas decorativas al lado de texto o tarjetas. Usar formas redondeadas y una
presentación que comunique la esencia personalizable de Auluniva.
Solicitó un elemento que alterne entre estilos. Se incorpora esa vista en esta
revisión sin introducir el siguiente módulo académico.

### Implementación

Portada «Auluniva, a tu manera», superficies cálidas, radios amplios y sombras
suaves. Sin rayas decorativas, separadores ni etiquetas en mayúsculas.
Se conserva el foco visible para navegación por teclado.

Dos archivos nuevos: presentation-themes.ts con presets tipados reutilizables y
theme-preview.tsx con muestra ilustrativa, rotación de 6.5 segundos, pausa y selección.
Biblioteca, Horizonte y Arcilla varían paleta, fuentes, radios y distribución.
La elección manual queda fija hasta reproducir; no se guarda entre recargas.
Movimiento reducido desactiva rotación y transición; la pestaña oculta y el puntero
sobre la muestra pausan el temporizador. La muestra no presenta datos académicos reales.
La gestión de conexiones continúa consultando API y PostgreSQL debajo de la muestra.

### Verificación ejecutada

- Tipos de ambas aplicaciones y nueva compilación web aprobados.
- Tres pruebas HTTP de conexión aprobadas con PostgreSQL disponible.
- Selección manual de los tres estilos y variación de tipografía/distribución comprobadas.
- Elección Arcilla permanece tras esperar más de un ciclo; reproducir vuelve a rotar.
- Controles de reproducción y pausa comprobados en navegador.
- A 320 px: 305 px de contenido y de área útil en los tres estilos, sin desbordamiento.
- La muestra mide 428 px de alto en los tres estilos a ese ancho.
- A 1280 px: 1265 px de contenido y de área útil, sin desbordamiento;
  la muestra conserva 448 px de alto en los tres estilos.
- Selección con Enter comprobada: foco, estado seleccionado y anuncio accesible.
- Bordes superior/lateral de tarjetas, mensajes y nota: 0 px; etiquetas con
  text-transform uppercase en párrafos y títulos del contenido: cero.
- Contraste mínimo de las combinaciones de texto de los presets: Biblioteca 5.28:1,
  Horizonte 5.28:1 y Arcilla 4.83:1.
- Prueba específica con preferencia de movimiento reducido activada y zoom de 200 % pendientes.

Las preferencias quedan registradas en AGENTS.md. Pasos en docs/testing.md;
resumen por archivo en docs/files.md. No avanzar a otra etapa antes de revisar.

Captura de esta revisión fuera del repositorio:
C:\Users\Pc-s\.codex\outputs\auluniva\01-personalizacion-2026-10-08.jpg.

## 2026-10-08 — Acento animado, sin maqueta de aula

El responsable aclaró que quería un único elemento de texto llamativo que
transformara sus formas, materiales y fuentes. No pidió una vista previa del
espacio académico ni un selector de temas predeterminados. El resto de la
presentación se mantiene aprobado provisionalmente.

Se reemplaza ThemePreview por CustomizationAccent y se retira
presentation-themes.ts. La frase «Tu forma de aprender» se transforma en un ciclo
CSS de 18 segundos: geometría cuadrada con letra monoespaciada, formas gooey
con Source Sans 3 y material glass con Source Serif 4. El filtro SVG une las
formas orgánicas; backdrop-filter produce la translucidez. No se agregan dependencias.

Pausa y reanudación conservan el punto de la animación, incluida una transición
intermedia. Se pausa al ocultar la pestaña; movimiento reducido tiene una
composición estática mediante CSS y el control desactivado mediante React.
El lector de pantalla recibe la frase una sola vez, sin anunciar los cambios.

Verificación ejecutada:

- Comprobación de tipos de ambas aplicaciones y compilación web aprobadas.
- Tres pruebas HTTP aprobadas con PostgreSQL disponible.
- En navegador se observan las etapas cuadrada, orgánica y glass, con distintas
  fuentes; se confirma backdrop-filter de 14 px y transiciones intermedias.
- Pausa comprobada: geometría, color y opacidades idénticos en dos observaciones
  separadas; todos los textos muestran animation-play-state paused.
- Reanudar mediante Enter devuelve el control a «Pausar animación».
- A 320 px: contenido y área útil de 305 px, sin desbordamiento; las tres capas
  de texto miden 213 px de ancho y no desbordan. Área animada de 304 px de alto.
- Inventario actualizado: 48 archivos, sin entradas inexistentes ni omisiones.
- Movimiento reducido activado, ocultación de pestaña y zoom al 200 % pendientes
  de prueba específica; sus mecanismos se implementaron, no se declaran verificados.

Captura fuera del repositorio:
C:\Users\Pc-s\.codex\outputs\auluniva\01-acento-animado-2026-10-08.jpg.
Web, API y PostgreSQL quedan funcionando para revisar este ajuste.
No se inicia el siguiente incremento.

## 2026-10-08 — Incremento 02: primer registro institucional

El responsable aprobó el acento visual, pidió más variedad y autorizó continuar
con el siguiente incremento. Se implementa nombre y código institucional reales,
con migraciones y una operación inicial protegida. No se empieza otro incremento
después de esta entrega.

### Lo que existe

node-pg-migrate 9.0.0 (MIT) instalado y primera migración aplicada a la base local,
sin sustituir ni borrar su volumen. Esquema auluniva con institutions e
installation_settings. UUID institucional generado en PostgreSQL y asociación
de instalación validada con clave foránea. La tabla admite varias instituciones;
la instalación usa una asociación. Aislamiento multitenant sigue pendiente.

InstallationModule permite leer identidad pública y realizar el primer registro.
La escritura requiere SETUP_TOKEN aleatorio de 32 bytes, preparado en apps/api/.env.
El token no se devuelve al navegador. Las credenciales del propietario se guardan
en apps/api/.env.migration y no las carga el servidor. La API conserva rol limitado
con SELECT e INSERT, sin edición, eliminación ni modificación de esquema.

Transacción y bloqueo evitan duplicados en solicitudes concurrentes. El formulario
guarda nombre y código, muestra errores, permite volver a consultar y presenta
la identidad persistida después de guardar. No hay todavía cuentas ni sesiones.
La base habitual se deja sin institución: el responsable introducirá sus datos reales.

### Variedad visual

Se amplía el acento a seis transformaciones en un ciclo de 36 segundos, con
papel, relieve suave y contraste expresivo además de cuadrado, gooey y glass.
Fuentes locales y de sistema con alternativas disponibles; ninguna descarga nueva
de tipografía. No se introduce un selector de temas ni una maqueta de aula.
La página mantiene las formas redondeadas y la ausencia de rayas decorativas.

Se consultaron [materiales de Fluent 2](https://fluent2.microsoft.design/material)
y [formas de Material 3](https://m3.material.io/styles/shape/overview-principles)
como referencias; las variantes CSS son propias y no se copian componentes.

### Pruebas ejecutadas

- Primera migración aplicada a la instalación: una migración.
- Ocho pruebas aprobadas en una base PostgreSQL temporal propia, eliminada al
  terminar: migración repetible, permisos SQL, estado vacío, rechazo de claves,
  validación, creación concurrente sin huérfanos, persistencia al reiniciar API,
  tabla con varias instituciones, integridad referencial y fallos de consulta.
- Tres pruebas HTTP del incremento 01 siguen aprobadas.
- Comprobación de tipos y compilación de ambas aplicaciones aprobadas.
- API directa y proxy web devuelven 200 con institution: null antes del registro.
- Formulario con clave incorrecta muestra «La clave de instalación no es válida»,
  sin guardar datos; se limpian los campos de prueba mediante recarga.
- Etiquetas e instrucciones se separan para evitar nombres accesibles duplicados.
- A 320 px: 305 px de contenido y área útil, entradas de 233 px y seis capas
  de texto de 213 px sin desbordamiento.
- En escritorio se observan las seis etapas y sus distintas familias tipográficas
  a lo largo de un ciclo, con 1265 px útiles y de contenido, sin desbordamiento.
- Contraste de texto de los nuevos estados: papel 5.94:1, relieve 6.60:1,
  expresivo 8.07:1. No se afirma conformidad WCAG completa.
- Inventario: 60 archivos, sin omisiones ni entradas inexistentes.

El guardado desde el formulario con los datos reales queda para revisión del
responsable; la operación API y su persistencia sí se ejecutaron en la base aislada.
Movimiento reducido activado, ocultación de pestaña y zoom al 200 % conservan
su prueba específica pendiente. Backup/restauración, autenticación, edición,
campus y cursos no se han implementado.

Captura: C:\Users\Pc-s\.codex\outputs\auluniva\02-institucion-2026-10-08.jpg.
Web, API y PostgreSQL quedan activos. Pasos en docs/testing.md, inventario en
docs/files.md y decisiones en ADR 0003. Revisar este incremento antes del siguiente.

## 2026-10-10: arranque para revisión del responsable

Se inicia la web y la API con `pnpm dev`. Docker Desktop vuelve a fallar al
eliminar el socket temporal `userAnalyticsOtlpHttp.sock`, con el mensaje
«The file cannot be accessed by the system». Un reinicio por sí solo no lo resuelve.
Con Docker detenido, se verifica la ruta y se renombra únicamente su carpeta
temporal `C:\Users\Pc-s\AppData\Local\Docker\run` a
`run.backup-auluniva-20261010`, conservándola como respaldo. Docker recrea la
carpeta al arrancar. No se borran volúmenes ni se cambian configuraciones globales.
Esta recuperación local no constituye una solución permanente al fallo de Docker.

PostgreSQL queda saludable tras `docker compose up -d --wait`. La portada responde
200, la disponibilidad responde 200 con API y base disponibles, y la consulta
institucional responde 200 con `institution: null`. Las tres pruebas HTTP pasan
con la base no disponible y vuelven a pasar después de recuperarla. No se repiten
las ocho pruebas institucionales ni la compilación: no cambia el código.

Se solicita abrir la vista previa en el panel de Codex; la herramienta devuelve
`queued`. La URL local verificada es http://127.0.0.1:3000/.
Queda pendiente revisar y registrar la institución real antes del siguiente
incremento: primera cuenta administradora y sesiones. No se implementa esa etapa.

## 2026-10-10: incremento 03, presentación pública «Claustro vivo»

El responsable solicita investigar primero, dar vida a la presentación mediante
scroll y definir un estilo persistente. Se consultan Moodle Downloads, el caso
The New School de Pentagram y documentación primaria de WebKit, MDN y W3C.
Referencias y criterios completos en STYLE_NAME.md; composición y paleta propias.

La raíz pasa a presentar el proyecto. Se añaden navegación a Proyecto,
Personalización, Documentación y Descargas, y la ruta /instalacion para los
componentes existentes de disponibilidad y registro institucional. La portada
no consulta la API. ADR 0004 registra estos límites. No se introduce otro despliegue,
autenticación, registro público de personas ni descarga ficticia del LMS.

Claustro vivo usa papel cálido, oliva, terracota y amarillo, tipografía editorial
y pliegos que se despliegan con timelines CSS. Un pliego sticky acompaña tres
capítulos en escritorio; en móvil se mantiene una columna. Se conserva el acento
de seis transformaciones. Hay control global para volver a una composición
estática, pausa local del ciclo, preferencia reducida y suspensión de animaciones
en pestaña oculta. Todo el contenido es visible antes de activar los efectos.
La serif cursiva también se sirve localmente. No se añaden dependencias.

Documentación explica el alcance real y el primer registro. Descargas ofrece
auluniva-guia-local.txt e informa de que no existe todavía release pública.
La licencia y el repositorio público siguen pendientes. La guía web y la guía TXT
deben mantenerse coherentes cuando cambien las instrucciones de instalación.

### Verificación ejecutada

- Comprobación de tipos y compilación de ambas aplicaciones aprobadas.
- Next genera estáticamente /, /documentacion, /descargar y /instalacion.
- Las cuatro rutas y el TXT responden 200. TXT servido como text/plain UTF-8.
- Tres pruebas HTTP de disponibilidad aprobadas con PostgreSQL disponible,
  después de detener dev para compilar y volver a arrancar ambas aplicaciones.
- Navegación real en el navegador: Personalización, Documentación, Descargas
  y Mi instalación. Repetición de la comprobación de servicios correcta.
- Descarga real en Downloads/auluniva-guia-local.txt: SHA-256 coincide con el recurso.
- Timelines soportadas en el navegador de prueba. La matriz del pliego cambia
  al desplazar la página, y el pliego acompaña el segundo capítulo.
- Control global: data-motion=off, animaciones del acento y pliego en none.
  Activación posterior comprobada. Pausa local: animation-play-state=paused.
- Salto al contenido activado con Enter: foco en main-content.
- Anchuras comprobadas: 305 px útiles en viewport 320, 375 px en viewport 390
  y 1239 px en escritorio; sin desbordamiento en las vistas revisadas tras corregir
  los extremos de papeles girados. Documentación, Descargas e Instalación revisadas
  a 320 px; las entradas conservan 225 px útiles. Override de viewport retirado.
- Consola de navegador sin errores en la revisión final.
- Contraste calculado: tinta/fondo 10.29:1, secundario/fondo 5.30:1,
  terracota/fondo 5.43:1, texto/botón 9.17:1 y texto grande/arcilla 4.10:1.
  No equivale a una auditoría completa ni cubre todos los fotogramas del acento.
- Inventario: 69 entradas; sin rutas inexistentes ni omisiones de los archivos
  web y decisiones revisados.

La preferencia reducida está implementada, pero su activación desde el sistema,
la suspensión al ocultar pestaña, el zoom de 200 % y un navegador sin timelines
conservan pruebas específicas pendientes. No se repiten las ocho pruebas de
persistencia porque el backend y sus consultas no cambian; tampoco se registra
una institución real. El responsable debe revisar diseño y ritmo del scroll.

Captura: C:\Users\Pc-s\.codex\outputs\auluniva\03-claustro-vivo-2026-10-10.jpg.
Web, API y PostgreSQL activos. Se entrega esta iteración para revisión;
no se avanza a la primera cuenta administradora.

## 2026-10-10: revisión visual del incremento 03, «Apertura viva»

El responsable pidió sustituir la tipografía y paleta anteriores, usar más blanco
y construir composiciones con mayor presencia. Se investigaron Bricolage Grotesque
en el sitio de su diseñador, Fontsource y la identidad flexible de MIT Media Lab
en Pentagram antes de implementar. Referencias completas en STYLE_NAME.md.

La nueva base usa blanco, grafito y cinabrio. Se sustituyen Source Serif 4 y
Source Sans 3 por Bricolage Grotesque Variable y Hanken Grotesk Variable 5.3.0,
con archivos locales WOFF2 y licencias SIL OFL 1.1 comprobadas en los paquetes.
El texto de portada pasa a «Aprender. A tu manera.» y se conserva el nombre sin logo.

IdentitySculpture reutiliza aperturas gruesas SVG con espesor, gradientes de luz,
perspectiva y un disco. No representa una función académica ni un configurador.
El despliegue al scroll usa --apertura-hero y --apertura-story, con contenido
siempre visible. La pausa global también detiene el disco. Se conservan las seis
expresiones de la frase, adaptadas a la paleta, y su pausa local.

Se corrigieron extremos de las piezas giradas sin ocultar el desbordamiento de
la página. En móvil se conserva la proporción del SVG; no se estira según la
altura del bloque. Se sincronizan arquitectura, ADR, inventario y guía de pruebas
con el estilo actual. También se corrige una instrucción antigua de pruebas que
todavía situaba el formulario institucional en la portada.

### Verificación ejecutada

- pnpm.cmd typecheck y pnpm.cmd build aprobados en ambas aplicaciones.
- Tres pruebas HTTP aprobadas con PostgreSQL disponible tras reiniciar dev.
- /, /documentacion, /descargar, /instalacion, guía TXT y readiness responden 200.
- Navegación real entre las rutas, con títulos y fuentes nuevas.
- Fuentes cargadas: Bricolage en h1 y Hanken en body, comprobadas en el navegador.
- La matriz de transformación de la escultura y el frontal cambia con el scroll;
  el navegador admite animation-timeline. No se captura el desplazamiento.
- Pausa local: data-paused=true y animation-play-state=paused.
- Control global: data-motion=off y animaciones de escultura, disco y acento en none;
  activación posterior comprobada.
- Portada revisada en viewport 320 y 390 px, incluyendo composición y capítulos:
  305 y 375 px útiles, respectivamente, sin scroll horizontal en vistas comprobadas.
- Documentación, Descargas e Instalación revisadas a 320 px: 305 px útiles sin
  desbordamiento. En Instalación aparecen servicio y base disponibles; no se
  registra una institución ficticia. Override de viewport retirado.
- Escritorio: 1239 px útiles y scrollWidth de 1239. Consola final sin errores.
- Contraste calculado: grafito/blanco 15.33:1, secundario/blanco 5.74:1,
  cinabrio/blanco 5.11:1, secundario/tinte 5.17:1 y cinabrio/tinte 4.61:1.
  No equivale a una auditoría completa ni verifica todos los estados del acento.
- Inventario: 70 entradas, todas con archivo existente.

Movimiento reducido activado desde el sistema, suspensión en pestaña oculta,
zoom de 200 % y navegador sin timelines conservan pruebas específicas pendientes.
No se repiten las ocho pruebas institucionales: el backend y consultas no cambian.
La revisión humana de tipografía, composición y ritmo sigue pendiente.

Captura: C:\Users\Pc-s\.codex\outputs\auluniva\03-apertura-viva-2026-10-10.jpg.
Web y API quedan activas en desarrollo; PostgreSQL conserva su volumen.
No se avanza al siguiente incremento antes de revisar esta entrega.

## 2026-10-10: propuesta de marca vectorial «Apertura»

El responsable aprobó el diseño Apertura viva y solicitó una marca visual,
logo y variantes entregados como SVG. Se crea una apertura redondeada inclinada
con un punto independiente; conserva el lenguaje de portada sin usar una inicial.
Nombre en Bricolage Grotesque 750, opsz 48, wdth 100, con kerning y -0.045 em.
Se entregan marca principal, blanca, monocromática, símbolo, nombre y lámina SVG.

Todas las letras visibles se convierten en trazados, incluidos los textos de
la lámina. No se genera PNG, JPG ni imagen raster para esta entrega.
tools/build-brand.py conserva la geometría y permite regenerar los seis recursos
desde las fuentes locales. docs/brand.md documenta construcción, variantes,
tamaños recomendados, accesibilidad y edición; STYLE_NAME.md referencia la marca.
El encabezado conserva el nombre: la aplicación de esta identidad se revisa
después de evaluar los archivos. No se inicia autenticación ni otra etapa del LMS.

### Verificación ejecutada

- Generador ejecutado con fontTools 4.66.1, Brotli 1.2.0 y HarfBuzz 0.56.3;
  instalados en una carpeta temporal de edición, sin cambiar el entorno global.
- Los seis SVG se analizan como XML válido y contienen title y desc.
- Verificación de ausencia de image, script, foreignObject, text y referencias
  externas; todas las palabras visibles están trazadas. Ningún glifo inexistente.
- Segunda generación sin cambios produce hashes SHA-256 idénticos en los seis SVG.
- Los seis recursos responden HTTP 200 como image/svg+xml. Sus respuestas
  coinciden con el contenido de los archivos locales en la comprobación inicial.
- Marca principal y lámina revisadas visualmente en el navegador. La lámina
  permite ver marca blanca sobre grafito, monocromática, paleta y tamaños de símbolo.
- Lámina ajustada al ancho del visor: scrollWidth=1239 y clientWidth=1239.
- Un intento de viewport de 160 px fue limitado por el navegador a 240 px;
  no se declara comprobado el uso de la marca a 160 px en una interfaz real.
  Se retiró el override y se dejó la lámina vectorial abierta para revisión.
- Inventario: 78 entradas; ninguna ruta inexistente.

No se recompila Next ni se repiten pruebas de API para recursos SVG estáticos;
el código de las aplicaciones, las dependencias web y PostgreSQL no cambian.
Impresión, incorporación a navegación y tamaños mínimos en su contexto real
quedan para revisión posterior. Documentación textual disponible además de la lámina.

## 2026-10-10: incremento 04, identidad aplicada y primer acceso

El responsable aprueba la marca SVG «Apertura» y autoriza integrarla y continuar
con el siguiente paso. BrandLink reutiliza la marca principal en encabezado y pie;
el layout referencia el símbolo como favicon. No se alteran los seis SVG aprobados.
Se agrega Entrar a la navegación, manteniendo Apertura viva, tokens, blanco,
grafito, cinabrio y tipografía local. No se cambia la coreografía de portada.

IdentityModule implementa primera cuenta administradora, acceso y cierre de sesión.
Migración 1791648000000 añade usuarios, pertenencias, sesiones y contadores;
la asociación inicial exige pertenencia a la institución activa. Scrypt versionado,
sal aleatoria, cookie opaca y hash del token en PostgreSQL. Caducidad absoluta de
ocho horas, cierre por eliminación de la sesión y rotación al volver a entrar.
Validación de origen/cabecera, errores genéricos y cuotas persistentes de intentos.
No se abre registro público ni se agregan roles o módulos académicos vacíos.

La web ofrece Tu primera cuenta debajo del registro institucional, /acceso y
/administracion. La envoltura HTML del panel es pública; solo la API autorizada
entrega datos personales. El panel vuelve a consultar al recuperar foco y retira
el resumen al caducar. Password y clave no se guardan en localStorage.
Guías web/TXT, arquitectura, ADR 0005, estilo, marca y roadmap actualizados.

### Verificación ejecutada

- pnpm.cmd test:identity: catorce pruebas aprobadas en PostgreSQL temporal.
  Estado inicial, permisos mínimos, origen/clave, validación, creación concurrente,
  hashes, acceso incorrecto, cookie y token, pertenencia ajena, rotación, reinicio,
  caducidad, logout, HTTPS/flags de producción y cuotas persistentes.
- pnpm.cmd test:institution: ocho pruebas aprobadas con las dos migraciones.
- pnpm.cmd typecheck: web y API aprobadas; comprobación final sin errores.
- pnpm.cmd build: web y API aprobadas después de los cambios de código y estilos.
  Next compila /, /instalacion, /acceso, /administracion, /documentacion y /descargar.
- Revisión real de navegador con API 3009 y base temporal, proxy Next 3000:
  contraseña incorrecta rechazada; acceso correcto muestra usuario e institución;
  recarga conserva sesión; logout y visita directa dejan de mostrar datos privados.
- Segunda base temporal con institución y sin cuenta: contraseñas diferentes
  muestran error; corrección permite guardar; formulario desaparece y el registro
  cerrado persiste al recargar. La cuenta creada desde el formulario entra al panel.
- Viewport 320 px: navegación y formulario de acceso legibles; foco visible en
  correo. Ancho útil 305 px y scrollWidth 305, sin desbordamiento horizontal.
  Marca medida 160 × 40.28125 px. Se agrega espacio entre campos tras esta revisión.
  No se repite captura móvil después del ajuste de espaciado.
- Escritorio: marca 190 × 47.828125 px en encabezado y pie; ambos usan el mismo
  SVG aprobado. DOM del icono referencia /marca/simbolo.svg.
- Primera vista temporal se inició con stdin cerrado por la herramienta; no admitió
  cierre interactivo. Se identificó y detuvo exclusivamente su proceso; se verificó
  su nombre auluniva*test_d9ae7df423e7, distinto de la base habitual, y cero conexiones,
  y se eliminó solo esa base. Segunda vista en terminal interactiva se cerró con
  terminar, ejecutando la limpieza prevista. No quedan bases auluniva_test*\*.
- Se detuvo el servidor web de revisión y se restauró pnpm.cmd dev sin override:
  proxy vuelve a API 3001. No se modificaron archivos .env reales.
- pnpm.cmd db:migrate: una migración nueva aplicada en la base habitual; ambas
  registradas. Volumen conservado. No se registró institución ni usuario ficticio.
- pnpm.cmd test: tres pruebas de disponibilidad aprobadas con servicios habituales.
  Setup devuelve institutionConfigured=false, administratorConfigured=false,
  setupEnabled=true; institución null y PostgreSQL disponible.
- Inventario: 92 entradas, sin duplicados ni rutas inexistentes.
- Portada con marca revisada y abierta para el responsable.
  Captura: C:\Users\Pc-s\.codex\outputs\auluniva\04-identidad-acceso-2026-10-10.jpg.

### Límites y siguiente revisión

Creación de la institución real y cuenta real quedan a cargo del responsable desde
la interfaz. No se afirma que sus registros existan. Mantener SETUP_TOKEN hasta
crear ambos; después puede retirarse sin afectar acceso. No hay recuperación,
cambio de contraseña, MFA, verificación de correo ni edición institucional.

El límite IP puede compartirse tras el proxy local; revisar confianza de proxies y
cuotas antes de publicar. Cookie Secure/\_\_Host- y validación HTTPS se comprobaron
a nivel de API, no en un despliegue HTTPS real. No se certifica accesibilidad completa,
zoom 200 %, favicon en todos los navegadores, backup/restauración ni producción.
Movimiento reducido conserva implementación previa, sin nueva prueba de sistema.

Web, API y PostgreSQL quedan activos en local. No se inicia organización académica
hasta revisar el resultado y las pruebas de este incremento con el responsable.

## 2026-10-10: GPLv3 o posterior y avisos del proyecto

El responsable está fuera de casa y aplaza probar institución y cuenta; solicita
términos, privacidad, servicio y licencia. Se continúa solo este complemento.
Al consultar su preferencia responde que quiere el modelo de Moodle, uso abierto
para cualquiera y créditos. Se interpreta como GPLv3 o posterior, se explica su
alcance y se aplica GPL-3.0-or-later al material original, sin publicar repositorio.

LICENSE conserva el texto completo de GPLv3 y la web ofrece una copia idéntica.
GNU no respondió desde el equipo; el primer intento no produjo archivo válido.
Se obtiene el texto íntegro del repositorio oficial SPDX y se verifica antes de
copiarlo; no se utiliza el mensaje de éxito del intento fallido como evidencia.
Los tres package.json declaran SPDX y README registra la concesión y alcance.
Código, scripts, documentación y SVG originales quedan bajo esa concesión;
dependencias y fuentes conservan sus avisos. No se realiza registro legal o de marca.

Se añaden /terminos, /privacidad y /licencia con LegalDocument común, índices y
enlaces en el pie. Apertura viva conserva tipografía, paleta y composición;
avisos redondeados, fecha normal y texto sin animaciones. Términos y Privacidad
describen desarrollo local y tienen noindex hasta revisar operador/despliegue.
No hay aceptación contractual, SLA, contacto ficticio, certificación ni formulario nuevo.

Privacidad se redacta desde la implementación: institución pública, cuenta,
hashes de contraseña/sesión, cookie de ocho horas, contadores con hashes correo/IP,
limpieza oportunista y falta de edición/eliminación de cuenta. No se promete
anonimato de hashes, eliminación automática inmediata, analítica inexistente o
cumplimiento general. El operador deberá definir contacto, plazos y procedimientos.

Fuentes Bricolage y Hanken conservan copias completas de sus LICENSE, servidas
localmente; THIRD_PARTY_NOTICES.md es un aviso inicial de fuentes, no auditoría total.
docs/licensing.md y ADR 0006 registran alcance, autoría y límites. Se corrigen
referencias actuales a licencia pendiente en guías, descargas, estilo y arquitectura.
Decisiones y entradas históricas se conservan como historia.

### Verificación ejecutada

- pnpm.cmd typecheck: web y API aprobadas.
- pnpm.cmd build: ambas aprobadas; las tres rutas nuevas se prerenderizan estáticas.
- Navegador real: entrada desde el pie a Licencia; navegación relacionada a
  Privacidad y Términos. Índice de créditos desplaza a la sección correcta:
  creditTop=31.6875 px. Ninguna ancla local rota en Licencia y Privacidad.
- Revisión visual de Licencia en escritorio, Privacidad y Términos en móvil.
  Viewport 320 px: las tres rutas tienen clientWidth=scrollWidth=305 px;
  no hay desplazamiento horizontal de la página. Override retirado al terminar.
- Términos y Privacidad: metadata robots confirmada como noindex, follow.
- Los tres avisos descargables responden 200, text/plain; charset=UTF-8.
  Cuerpo HTTP idéntico al archivo local y al original correspondiente.
  GPL SHA-256 fb981668c18a279e285fc4d83fba1e836cc84dd4daa73c9697d3cfd2d8aca6e0.
  Bricolage 923f4ddf0fd39f9b7794ab0df7332f3d95dc43e8ad7ec2289d6d9e8491177f51.
  Hanken f45f60ca871850c58d8dc9c973bd6fcad40c137e9d037172b961e8ca68c87ef7.
  No se declara probada la interacción de guardar un archivo desde el navegador.
- Metadatos GPL de raíz, web y API coherentes. Inventario: 103 rutas existentes,
  sin duplicados. Búsqueda de referencias actuales a licencia pendiente corregida.
- Dev detenido antes de build y reiniciado al terminar. pnpm.cmd test: tres
  comprobaciones de disponibilidad aprobadas. Backend de cuentas y esquema no
  cambian; no se repiten las 14 pruebas de identidad ni las ocho institucionales.
- Captura de revisión: C:\Users\Pc-s\.codex\outputs\auluniva\04-licencia-y-avisos-2026-10-10.jpg.
  Se deja Licencia y créditos abierta; servicios locales siguen activos.

### Pendientes

El responsable revisará cuenta y estos documentos al volver. Falta identificar
titulares/colaboradores nominales y operador legal, contacto y jurisdicción;
adaptar condiciones y revisión jurídica antes de recibir usuarios externos.
No se certifica cumplimiento ni registro de derechos o marca. Inventario completo
de licencias de una distribución, publicación de fuente y contribución pendientes.
Prueba manual con teclado y zoom 200 % no ejecutada en este complemento.

La licencia conserva avisos y libertades al distribuir; no obliga a mantener el logo
en cada campus ni a publicar toda modificación privada o servicio por red. Este
alcance se explica al responsable, diferenciando GPL de AGPL y de marca.
No se avanza a organización académica antes de la revisión humana pendiente.

## 2026-10-10: ritmo de lectura y separación de acciones

El responsable confirma que ve su institución y cuenta reales, comprende el
alojamiento por instalación y señala dos bloques demasiado juntos: título y
párrafos de Términos, y explicación y botón de cierre en Administración.
Se confirma Bricolage Grotesque Variable para títulos y Hanken Grotesk Variable
para lectura y controles; no se cambia la tipografía, cuya alternativa se pospone.

presentation.css aplica --space-4 entre bloques consecutivos de documentos y
tarjetas de descargas, y --space-6 antes del botón final de administración.
El alcance por contenedor evita alterar la portada y sus animaciones.
STYLE_NAME.md registra el ritmo; testing.md explica la revisión y roadmap.md
actualiza el avance confirmado sin dar por probado el recorrido manual pendiente.

### Verificación ejecutada

- Navegador real: Términos tiene 16 px entre título y primer párrafo y entre
  párrafos. Administración tiene 24 px antes de Cerrar sesión. Medidas verificadas
  tanto en escritorio como con viewport de 320 px.
- En ambas rutas clientWidth=scrollWidth: 1265 px en escritorio y 305 px útiles
  con viewport de 320 px. Sin desbordamiento horizontal; override retirado.
- Documentación y las dos tarjetas de Descargas: 16 px entre título y contenido.
- pnpm.cmd build: web y API aprobadas, incluida comprobación TypeScript de Next.
  Dev se detiene antes de compilar y se reinicia después.
- Tras reiniciar web/API y recargar Administración, la sesión cargada conserva
  la institución y el resumen. La primera observación inmediata del botón ocurrió
  antes de resolver la consulta; la verificación final espera su presencia visible.
  No se pulsa Cerrar sesión ni se modifica ningún registro o credencial.
- pnpm.cmd test: tres pruebas de disponibilidad aprobadas tras reiniciar.
- Captura: C:\Users\Pc-s\.codex\outputs\auluniva\04-espaciado-2026-10-10.jpg.
  Términos queda abierto y los servicios locales permanecen activos.

No se añaden pruebas que repliquen estas reglas CSS ni se repiten las suites de
identidad e institución: no cambia su implementación. Zoom 200 % y revisión
humana del espaciado siguen pendientes. Se propone campus y unidades académicas
flexibles como siguiente incremento; no se implementa antes de revisar este.

## 2026-10-10: incremento 05, organización y seguridad por defecto

El responsable aprueba continuar y exige seguridad firme contra accesos y cambios
de notas indebidos. Se consulta OWASP sobre autorización por objeto y comprobación
de permisos en cada solicitud, y NestJS sobre guardias globales. No se accede ni
se afirma haber diagnosticado el LMS universitario mencionado.

Se implementa una guardia global con políticas explícitas por método. Rutas sin
declaración y permisos desconocidos se deniegan incluso a administradores. Tres
permisos actuales; ninguna concesión automática para notas futuras. Sesión vigente,
pertenencia, institución activa y origen de mutaciones se validan en el servidor.

OrganizationModule crea, lista (20 por página con cursor) y consulta unidades con
nombre, código institucional y tipo libre. No hay jerarquía, edición o borrado.
Crear revalida sesión dentro de su conexión transaccional y guarda un evento con
actor, institución, objeto y fecha; su fallo revierte la unidad. SQL limitado y
claves compuestas protegen las relaciones. No hay multitenancy ni notas todavía.

La web incorpora /administracion/organizacion, formulario, lista, estados vacíos,
mensajes y paginación. Texto literal, tokens y Apertura viva; relee al volver y
retira datos al caducar o perder acceso. API/web añaden cabeceras de seguridad y
web una CSP parcial (ancestros, objetos y base; no scripts). Se actualizan alcance,
guías y descripción de datos en páginas informativas. Modelo/pendientes en
docs/security.md; decisión en ADR 0007 e inventario de entrega separado.

### Pruebas ejecutadas

- Typecheck aprobado tras corregir una incompatibilidad TypeScript de la firma
  sobrecargada pg.query al usar la conexión transaccional para leer la sesión.
- pnpm.cmd test:organization: 12 aprobadas. Acceso anónimo/falso, rutas sin política,
  permiso desconocido, CSRF, campos extra, IDs ajenos, sesión de otra institución,
  duplicados/concurrencia, rollback de auditoría, privilegios SQL, referencias
  cruzadas, texto literal, paginación, caducidad, pérdida de rol, revocación y
  creación por servicio sin sesión. Todo en una base temporal eliminada al terminar.
- Regresiones: 14 de identidad y 8 institucionales aprobadas. La comprobación de
  migraciones institucionales se actualiza a tres. Bases temporales eliminadas.
- pnpm.cmd audit --prod: no reporta vulnerabilidades conocidas; no constituye
  revisión completa, pentest ni comprobación de dependencias de desarrollo.
- Compilación inicial y final aprobadas (API, web y TypeScript de Next). La final
  incluye actualizaciones de guías y avisos. No se repiten suites sin más cambios
  backend después de sus resultados aprobados.
- Navegador sobre fixture aislada: entrada real, estado vacío, creación de campus,
  recarga persistente, tipo personalizado, rechazo de código duplicado, Tab de
  Nombre a Tipo, cierre y retirada de unidades. Texto <b> se muestra literal:
  cero nodos b dentro de títulos. Dos unidades solo en la base temporal.
- Organización: clientWidth=scrollWidth=1265 px en escritorio; a viewport 320 px,
  ambas medidas 305 px. Override retirado. Zoom 200 % no ejecutado.
- Primera fixture detenida para habilitar --localhost; segunda usa otro host de
  cookie y no reemplaza la sesión real de 127.0.0.1. Ambas confirman limpieza.
  La sesión ficticia se cierra desde UI; web temporal se detiene y proxy se retira.
- pnpm.cmd db:migrate: una migración aplicada a la instalación habitual, sin borrar
  datos ni volúmenes. Dev normal reiniciado; la cuenta real mantiene sesión y la
  lista habitual sigue vacía: no se añadieron registros ficticios.
- pnpm.cmd test: tres pruebas de disponibilidad aprobadas al terminar.
- Web devuelve nosniff, DENY, no-referrer y CSP parcial. GET de unidades vía proxy
  sin cookie responde 401. La API directa también verifica cabeceras en la suite.
- Inventario actualizado: 117 archivos existentes, ninguno duplicado o ausente.
  Entrega con una línea por cada uno de los 39 archivos creados/modificados en
  docs/deliveries/05-organization-and-security.md.
- Capturas fuera del proyecto: 05-organizacion-aislada-2026-10-10.jpg y
  05-organizacion-real-2026-10-10.jpg en C:\Users\Pc-s\.codex\outputs\auluniva.
  Se deja Organización de la instalación habitual abierta y dev activo.

### Límites y revisión pendiente

Revisión humana de crear una unidad real, persistencia y cierre/reentrada pendiente.
No hay relaciones, edición, cursos, notas, MFA, recuperación, CSP de scripts,
alertas o historial de auditoría visible. El propietario SQL puede alterar eventos;
el registro no es inmutable frente al dueño de la base. Revocación no cancela
operaciones ya autorizadas y en curso. Permisos de notas, concurrencia e historial
se deberán implementar antes de calificaciones. No se promete cero filtraciones ni
preparación para producción; HTTPS/proxy, backups, monitoreo y revisión independiente
siguen pendientes. No se inicia el siguiente incremento sin revisar esta entrega.

## 10 de octubre de 2026 — Claridad y calidez en organización académica

El responsable no entendía el tipo de unidad ni el código y pidió retirar las
sugerencias y hacer el espacio más acogedor. Esta revisión permanece dentro del
incremento 05: no añade funcionalidades del dominio ni inicia otra etapa.

### Cambios

- La entrada explica que una unidad es una sede o área de la institución.
- El tipo sigue siendo texto libre: se retiran datalist y su atributo list; la
  etiqueta pregunta qué es dentro de la institución y la ayuda ofrece ejemplos.
- El código corto se explica como una etiqueta elegida por el administrador,
  única dentro de la institución, con sus límites y guardado en minúsculas.
- Un ejemplo con nombre, tipo y código está separado de los registros reales y
  aclara que no se añade a la institución.
- Formulario blanco y registros comparten una superficie cálida y redondeada;
  se ajustan lectura, espacios, ayudas y padding anidado a 320 px.
- STYLE_NAME.md pasa a versión 2.3 y docs/testing.md incorpora la revisión manual.

### Verificación ejecutada

- pnpm.cmd --filter @auluniva/web build aprobado, incluida comprobación de
  TypeScript y generación de páginas. No se repiten suites de API: no cambian
  autenticación, persistencia, validación ni peticiones del componente.
- Navegador en la instalación habitual: cero datalist y atributo list ausente;
  referencias aria-describedby válidas; Tab desde Nombre enfoca el campo de tipo.
- Escritorio: clientWidth y scrollWidth iguales, 1239 px. A viewport 320 px:
  ambas medidas 305 px y campo de tipo de 209 px, sin desbordamiento horizontal.
  Se revisa visualmente y se retira el override de viewport al terminar.
- Se observa una unidad ya creada por el responsable. No se crean, modifican o
  borran registros durante esta revisión; tampoco se cierra su sesión.
- Captura completa revisada en
  C:\Users\Pc-s\.codex\outputs\auluniva\05-organizacion-mas-clara-2026-10-10.jpg.
- Se reinicia el desarrollo normal de web y API y se deja activo, con la página
  de organización abierta. No se cambian variables de proxy ni volúmenes.

### Revisión pendiente

La valoración del responsable sobre claridad y calidez queda pendiente; el zoom
al 200 % no se ha probado. Se conservan los límites del incremento 05: unidades
independientes sin relaciones, edición o borrado desde esta pantalla. No se
avanza a la siguiente etapa antes de revisar el resultado.

## 10 de octubre de 2026 — Organización con menos carga de lectura

El responsable encuentra excesivo el texto de la revisión anterior y recuerda
el alcance global del proyecto. Se simplifica el mismo incremento sin añadir
funcionalidades ni tocar registros.

- Introducción de una frase, contexto institucional y encabezados más breves.
- Se retiran el ejemplo completo, la ayuda redundante de Nombre y las
  explicaciones repetidas. Tipo y código mantienen una ayuda breve asociada.
- Placeholders genéricos Campus Norte / Campus / campus-norte, sin localidades.
- Formato del código en details nativo cerrado por defecto; propósito y unicidad
  permanecen visibles. Los límites y validación no cambian. Se aclara en la ayuda
  opcional que el código empieza con letra o número, conforme al patrón existente.
- Se conservan superficies cálidas y espaciado; se retiran estilos del ejemplo
  eliminado. STYLE_NAME.md 2.4 registra brevedad y ejemplos sin referencias locales.

Verificación: pnpm.cmd --filter @auluniva/web typecheck aprobado. Navegador:
Enter abre y cierra el formato; estado accesible expanded/collapsed correcto.
Cero datalist y cero bloques de ejemplo; la referencia local anterior ya no
aparece. Captura completa de escritorio y móvil a 320 px revisadas; en móvil
clientWidth=scrollWidth=305 px. Viewport restablecido. Captura final en
C:\Users\Pc-s\.codex\outputs\auluniva\05-organizacion-ligera-2026-10-10.jpg.

No se ejecuta una nueva compilación de producción ni las suites de API: esta
revisión cambia textos y presentación, sin cambios backend, peticiones o datos.
Se conserva la sesión, el registro existente y el desarrollo activo. Zoom 200 %
y revisión del responsable pendientes. No se inicia otro incremento.

## 10 de octubre de 2026 — Primera interfaz institucional separada

El responsable pide ver el LMS de su instalación sin el marco de presentación
del proyecto y vuelve a señalar confusión con «unidades». Se revisa experiencia
dentro del incremento 05; no se inicia la edición propuesta ni otro módulo.

### Cambios

- InstitutionalShell con marca aprobada, Inicio/Sedes y áreas, navegación activa,
  encabezado funcional y pie breve. Layout anidado en /administracion.
- /acceso comparte el marco institucional sin menú administrativo; desaparecen
  SiteHeader/SiteFooter de acceso y administración. La web pública se conserva.
- Marca admite destino y nombre accesible propios sin alterar el SVG aprobado.
- «Sedes y áreas» sustituye «unidades» en títulos, lista, navegación y nota;
  organizational_units, contratos, validación y persistencia no cambian.
- Inicio simplifica la cuenta y comunica funciones actuales; no se crean cursos,
  estadísticas, usuarios o calendarios de demostración.
- Estilos acotados a clases institucionales reutilizan tokens y fuentes; barra
  lateral de escritorio pasa a navegación visible apilada en móvil.
- STYLE_NAME.md 2.5 y ADR 0008 explican la distinción. Ambas experiencias siguen
  compartiendo proceso Next.js: no es un instalador o dos despliegues completos.
- Entrega con una línea por 19 archivos en docs/deliveries/05-institutional-interface.md.

### Verificación ejecutada

- pnpm.cmd --filter @auluniva/web typecheck y build aprobados. Build genera las
  12 páginas estáticas esperadas. No hay cambios backend ni migraciones.
- Desarrollo detenido para compilar y reiniciado normalmente; web/API activos.
  pnpm.cmd test: tres pruebas de disponibilidad aprobadas.
- HTTP sin cookie: 200 en portada, acceso, inicio y sedes/áreas; 401 en consulta
  privada de organización. Menú público solo en portada; institucional en las
  dos rutas administrativas. No se repiten suites backend sin cambios allí.
- Navegador con sesión real: Inicio carga cuenta, menú activo correcto y main
  único; regreso a Sedes y áreas carga el registro existente. No se escriben datos.
- Acceso muestra formulario y no tiene encabezado/pie públicos. Solo se observa:
  no se ingresan credenciales, no se cierra la sesión del responsable.
- Enter en Ir al contenido lleva foco a main-content; Tab desde Nombre lleva
  al campo de tipo. Se revisan capturas completas de organización en escritorio
  y a viewport 320 px: sin desbordamiento horizontal. Override restablecido.
- Captura final revisada en
  C:\Users\Pc-s\.codex\outputs\auluniva\05-lms-institucional-2026-10-10.jpg.

### Límites y revisión pendiente

La interfaz disponible es administrativa, no del estudiante o docente. Sin
cursos, matrículas, actividades, edición o relaciones todavía. Configuración
inicial mantiene su marco anterior; adaptar artefactos y despliegues separados
pertenece a la futura distribución. La envoltura no aporta permisos: NestJS los
conserva. Zoom 200 %, cierre/reentrada humanos y valoración visual pendientes.
Se deja Sedes y áreas abierto y desarrollo activo, sin avanzar a otra etapa.

## 10 de octubre de 2026 — Edición de sedes/áreas e idiomas

El responsable autoriza continuar con edición y pide preparar varios idiomas
desde ahora. Se entrega el incremento 06; su revisión humana queda pendiente.

### Cambios

- PATCH permite corregir nombre, código y tipo. Exige sesión, permiso explícito
  organization:update e institución resuelta por el servidor en cada operación.
- La versión impide sobrescribir una edición concurrente. Bloqueo de fila,
  actualización y evento con actor y valores anteriores/nuevos comparten
  transacción; un fallo de historial revierte la edición.
- Migración con versión y fecha de actualización; UPDATE SQL limitado a campos
  editables y esos metadatos. Se aplica una migración a la base local existente,
  sin borrar volúmenes ni modificar los nombres, cuentas o códigos del usuario.
- Formulario reutilizado para Editar/Guardar cambios/Cancelar; conserva borrador
  al cambiar idioma y bloquea un guardado con versión obsoleta hasta cancelar.
- Catálogos españoles/ingleses, selector institucional, preferencia independiente
  de autenticación, negociación inicial y fechas Intl. Acceso y administración
  traducidos; contenido institucional se conserva en su idioma original.
- Rutas institucionales dinámicas para leer idioma en servidor. Portada,
  instalación y textos legales permanecen en español. Otros idiomas, plurales,
  regiones, zonas horarias y RTL tienen guía de evolución, sin prometer cobertura.
- ADR 0009, docs/i18n.md, STYLE_NAME.md 2.6 y entrega con función/tecnología de
  los 40 archivos creados o modificados. Inventario: 134 entradas existentes,
  ninguna ruta ausente ni duplicada.

### Verificación ejecutada

- 46 pruebas aprobadas: organización 17, identidad 14, instalación 8, idiomas 4
  y disponibilidad 3. Suites de persistencia usan bases temporales separadas.
- Instalación inicialmente esperaba tres migraciones; se corrige a cuatro y
  se ejecutan de nuevo sus ocho pruebas, todas aprobadas. Catálogos usan imports
  .ts explícitos; declarar ESM en web elimina la advertencia de Node al probarlos.
- Typecheck de API/web y compilaciones de API/web aprobados. Compilación web
  final repetida tras los ajustes de callbacks y bloqueo de conflicto; aprobada.
- HTTP: seis respuestas 200, español/inglés en acceso, inicio y organización;
  marco lang/dir, selector y títulos localizados presentes en HTML del servidor.
  Lecturas sin cookie de autenticación, sin datos personales ni edición real.
- Desarrollo detenido para compilación y reiniciado normalmente al terminar.

### Límites y revisión pendiente

Durante el reinicio, la pestaña de vista previa quedó en ERR_CONNECTION_REFUSED
y una página interna data:. La revisión automática rechazó recargarla y consultar
su estado por protocolo no admitido. No se intenta eludir esa restricción usando
otra superficie. No hay captura ni prueba visual de este incremento: el responsable
debe reabrir el enlace y revisar foco, idiomas, borrador, persistencia, móvil y zoom.
No se creó una instalación de demostración ni se modificaron registros reales.

El historial no es inmutable frente al propietario SQL o acceso directo con las
credenciales de API. Sin visor de auditoría, archivo, relaciones, cursos ni notas.
No se avanza a otra función antes de revisar este incremento.

Consulta informativa sobre Moodle: fuentes oficiales de alojamiento y contribución
confirman LMS autohospedado gratuito, planes MoodleCloud de pago y aportes de
proveedores certificados. No se implementa monetización en Auluniva.

## 10 de octubre de 2026 — Apariencia institucional persistente

El responsable autoriza continuar y pide priorizar personalización. Se implementa
incremento 07, conservando pendientes humanos del anterior; no se da esa revisión
por ejecutada. Entrega limitada a tres opciones reales, sin iniciar cursos o Studio.

### Cambios

- Color principal, Bricolage/Hanken para títulos y formas redondeadas/suaves.
  Apariencia en menú propio, controles compactos y muestra tipográfica sin cursos
  falsos. Cambia la pantalla real; Guardar y Cancelar distinguen borrador/publicado.
- Restablecer defaults prepara borrador; salir descarta preview. Sesión caducada
  limpia edición. Idioma no remonta controles. Nuevos textos es/en completos.
- Paquete puro packages/appearance compartido por web y API: contrato, tipos,
  contraste sRGB sin redondear umbral y proyección de tokens permitidos. Sin nuevas
  bibliotecas; pnpm enlaza workspace. La primera comprobación de tipos señaló
  un import llamado readSession: se corrige a readAccountSession y pasa de nuevo.
- AppearanceModule con lectura pública de campos visuales necesaria para acceso,
  GET de gestión y PATCH con permisos explícitos. Tema institucional resuelto en
  servidor; ninguna institución o actor aceptados desde el navegador.
- Quinta migración: tema por institution_id, esquema 1, versión y fecha; eventos
  antes/después con actor. Bloqueo institucional, versión y evento transaccional.
  Privilegios UPDATE por columnas, sin borrado o lectura/edición del historial.
- SSR del tema vía API en acceso/administración, defaults con aviso si falla lectura;
  sin cambios en portada pública o SVG aprobado. Tokens acotados al LMS.
- STYLE_NAME.md 2.7, ADR 0010, guía de evolución y entrega de 41 archivos con función
  y tecnología. Inventario: 152 rutas existentes, sin ausencias o duplicados.

### Pruebas ejecutadas

- Contrato 4 y apariencia/API 11 aprobadas. Guardado inicial y edición concurrentes,
  sesiones ausentes/inventadas/ajenas/caducadas/revocadas, CSRF, campos extra,
  contraste bajo, persistencia al reiniciar API, defaults, rollback de historial,
  restricciones SQL y ausencia de datos privados en la lectura pública.
- Preparación inicial de caducidad falló por restricción expires_at > created_at;
  se corrigen ambas fechas de la sesión temporal y se ejecutan las once pruebas
  completas, aprobadas. El fallo era del dato de prueba, no del control de acceso.
- Regresiones identidad 14, organización 17, institución 8, idiomas 4 y
  disponibilidad 3 aprobadas: 61 pruebas en total. Bases temporales eliminadas.
- Typecheck de ambas aplicaciones y compilaciones API/web aprobadas. Compilación
  final repetida tras corregir especificidad CSS del campo y paneles, aprobada.
- Quinta migración aplicada: una nueva, sin resetear volumen ni modificar cuentas,
  sedes/áreas o tema real. Desarrollo detenido para compilar y reiniciado normal.
- Navegador real: verde #245a49, Hanken y formas suaves en borrador, tokens y estilos
  computados concordantes. Cambio es/en conserva campos; #ffffff bloquea Guardar.
  Cancelar recupera defaults y devuelve foco al campo; salir a Inicio descarta
  preview. No se pulsa Guardar ni se cierra sesión en la institución del responsable.
- Captura completa revisada en escritorio y 320 px; ancho de documento 305 dentro
  de viewport 320, sin campos/botones fuera del ancho. Se mejora separación de muestra
  tipográfica y borde visible del hex. Viewport y español restablecidos.
- Captura de entrega actual: C:/Users/Pc-s/.codex/outputs/auluniva/07-apariencia-2026-10-10.png.
- Tras reinicio final, disponibilidad 3 aprobada de nuevo; GET público devuelve
  tema por defecto versión 0 (ningún guardado real). HTML de Apariencia es/en
  devuelve 200, título localizado y tema acotado, sin aviso de lectura fallida.

### Límites y revisión pendiente

Guardar real desde UI, persistencia visual al reiniciar con tema elegido por el
responsable, zoom 200 %, otros navegadores y valoración humana pendientes. API
aislada prueba escrituras; no se presenta como prueba de clic de Guardar desde UI.
Otras pestañas montadas requieren recarga para nuevo tema. No hay archivos de logo,
tipografías remotas, editor de páginas, CSS libre, módulos o visor de historial.
No se promete conformidad WCAG completa ni inmutabilidad frente a dueño SQL o
credenciales de API. La lectura pública contiene solo tema/metadatos, sin personas.
Fuentes primarias consultadas: W3C contraste mínimo y OWASP autorización, enlazadas
en docs/appearance.md. No se continúa con otro incremento antes de revisión.

## 10 de octubre de 2026 — Primer curso, vista estudiante e Inicio

El responsable confirma conservación de su apariencia del 07, aprueba continuar
con el curso real, pide vista estudiante e Inicio menos vacío. Ante la consulta
de incorporar cuentas/matrículas ahora, responde «de momento no si no es necesario».
Se adopta preview con sesión administradora, identificado explícitamente como tal.
Las instrucciones AGENTS actualizadas se incorporan durante el mismo incremento.

### Cambios

- Sexta migración: courses por institución y código único, nombre/descripcion,
  fecha e ID. Eventos con actor, curso e institución, claves compuestas y permisos
  SQL de SELECT/INSERT para cursos e INSERT para eventos, sin UPDATE/DELETE.
- CoursesModule y permisos específicos course:read/create/preview. Sin rutas públicas
  de curso; creación revalida sesión dentro de transacción y confirma evento junto
  al curso. GET filtra alcance y publica cinco campos, sin actor o personas.
- Creación, lista paginada de 20, detalle y vista estudiante del mismo contenido.
  No cambio de rol, docentes ficticios, matrículas, actividades o calificaciones.
  CourseContent de lectura reutilizable. Metadata genérica/noindex sin título privado
  antes de acceso; reconsulta al volver a la pestaña y limpieza al caducar.
- Inicio con bienvenida, símbolo de persona sin iniciales, cuenta real, sesión
  vigente y accesos reales a Cursos/Sedes y áreas/Apariencia. Tokens institucionales,
  formas cálidas y es/en completo, contenido del usuario sin traducir.
- Apertura viva 2.8; guía de cursos y ADR 0011. Conservada intención de Studio
  con CSS propio y composición/movimiento de elementos, sin habilitarlos ahora.
  Avisos Términos/Privacidad actualizados al alcance real; GPL y terceros conservados.
- 40 archivos creados/modificados con función/tecnología en entrega 08. Inventario
  de 169 rutas existentes, sin ausencias o duplicados. Sin nuevas bibliotecas.

### Pruebas ejecutadas

- Cursos 15 aprobadas: sin sesión/rol inventado, permisos, CSRF, campos extra,
  controles/bidi, longitud, ID/cursor inválidos, creación/evento atómicos,
  persistencia tras reiniciar API, preview sin cambio de rol, IDs ajenos/inexistentes
  indistinguibles, otra institución, duplicados/concurrencia, rollback por evento,
  privilegios SQL, Unicode con caracteres de unión, texto literal, paginación,
  fallo de lectura, caducidad, pérdida de rol y revocación/servicio directo.
- Regresiones identidad 14, organización 17, apariencia/API 11, institución 8,
  idiomas 4 y contrato visual 4 aprobadas. Disponibilidad 3 aprobada tras reinicio
  final: 76 pruebas en total. Tipos web/API y compilación completa aprobados.
- Migración aplicada: una nueva; al concluir hay seis registradas. No se modifican
  cuentas, unidades, apariencia o cursos reales para probar. Instalación habitual
  conserva tema versión 1 (#003d31, expressive, rounded); cero cursos añadidos por
  el asistente. Esta lectura no equivale a revisión visual final del tema real.
- Navegador con cuenta temporal: acceso, bienvenida y accesos; formulario vacío,
  borrador al pasar es/en, crear curso real, lista, detalle y vista estudiante,
  contenido y navegación reducida con aviso de cuenta administradora. Recarga
  del curso conserva datos. Composición de escritorio observada en capturas del
  navegador; no se guardó una captura final como archivo de entrega.
- Un intento de esperar el enlace usó otro nombre inglés; no encontró elemento.
  Se leyó la página y se pulsó el enlace real «View as a student», verificado.
- El intento de viewport 320 en pestaña oculta siguió informando 1280 y mostrando
  escritorio, incluso al recargar. No se da esa captura por prueba móvil.

### Recuperación local y cierre de pruebas

La revisión se interrumpió y los servicios quedaron detenidos. Docker volvió a
fallar con el socket temporal userAnalyticsOtlpHttp.sock. Se comprobaron ruta y
contenido único; con sus procesos detenidos se conservó únicamente su carpeta
run en C:/Users/Pc-s/AppData/Local/Docker/run.backup-auluniva-20261010-cursos.
Docker recreó el runtime; PostgreSQL quedó healthy. No se borraron volúmenes ni
se cambiaron configuraciones globales. Sigue siendo recuperación local, no solución
permanente al problema de Docker Desktop.

La base temporal interrumpida se identificó por nombre restringido, institución,
correo ficticio e ID exacto del curso de esta revisión, sin conexiones activas;
se eliminó exclusivamente esa base. Una segunda fixture se cerró normalmente.
Consulta final: cero bases temporales de prueba, seis migraciones y cero cursos
en instalación habitual. API 3009 y proxy temporal detenidos; desarrollo normal
web 3000/API 3001 reiniciado sin modificar .env. Readiness confirma PostgreSQL y
API disponibles; GET cursos a través de web sin cookie devuelve 401.

### Límites y revisión pendiente

Al reabrir tras interrupción, la pestaña quedó en ERR_CONNECTION_REFUSED y una
página interna data:. El control automático rechazó leerla por protocolo no
admitido. Se solicitó al responsable una pestaña de revisión válida; no se intenta
eludir ese rechazo con otra herramienta. Se entregan funciones comprobadas por
API y recorrido previo de escritorio, conservando pendiente revisión final móvil,
zoom 200 %, teclado completo, otros navegadores y valoración del responsable.
No hay captura final exportada. Instalación habitual activa en 127.0.0.1:3000;
la fixture localhost se retiró para no dejar un entorno de prueba como producto.

Crear un curso en la institución habitual queda a elección del responsable;
todavía no se edita o borra desde UI. Preview no acredita acceso de estudiantes
reales. Historial no es inmutable frente a propietario/credenciales SQL; sin RLS,
multitenancy completo, MFA, matrículas, notas o Studio. Reglas de futuras notas
permanecen en docs/security.md. No avanzar a otro incremento sin revisar estas pruebas.

## 10 de octubre de 2026 — Revisión visual complementaria del incremento 08

El responsable abrió una pestaña válida de /acceso y se retomó la revisión que
había quedado bloqueada por la página interna de error. No se modifica código
de la aplicación ni se inicia otro incremento.

- Inicio, catálogo, detalle y vista estudiante revisados en la pestaña activa a
  320 px reales: innerWidth 320 y ancho de documento 305, sin desbordamiento
  horizontal de la página. También se revisaron Inicio y preview de escritorio.
- Creación real de un curso en base aislada, recorrido con Enter y Tab, foco
  visible y borrador conservado al alternar es/en. Nombres y descripción del
  curso no se traducen. Preview conserva el contenido y aviso de administración,
  sin botones de gestión en main. Ir al contenido enfoca main-content con contorno.
- Tema #003d31 guardado exclusivamente en la institución temporal. Recargar
  Inicio y preview conserva el color, fuente y formas. No se modifica el tema
  persistido del responsable.
- Tras cerrar la sesión temporal, volver al enlace de preview pide acceso;
  nombre y descripción privados no aparecen en la página.
- Capturas exportadas fuera del repositorio, con datos temporales:
  C:/Users/Pc-s/.codex/outputs/auluniva/08-inicio-revision-2026-10-10.png;
  C:/Users/Pc-s/.codex/outputs/auluniva/08-estudiante-320-2026-10-10.png;
  C:/Users/Pc-s/.codex/outputs/auluniva/08-estudiante-revision-2026-10-10.png.

La fixture terminó normalmente y eliminó su base. Proxy y API temporales detenidos;
desarrollo habitual web 3000/API 3001 reiniciado sin cambiar archivos de entorno.
Disponibilidad: tres pruebas aprobadas después del reinicio, repetición de las ya
incluidas en las 76 de la entrega. Consulta final: cero bases auluniva*test*\*, cero
cursos en la instalación habitual y tema versión 1 (#003d31, expressive, rounded)
conservado. La pestaña del responsable volvió a 127.0.0.1:3000/administracion.

Zoom 200 % no se da por probado: el atajo del navegador integrado no alteró de
forma verificable ancho o escala; se restableció el zoom y el viewport al terminar.
Quedan esa prueba manual, otros navegadores, auditoría completa de accesibilidad
y valoración del responsable. No se crea un curso en sus datos ni se cambia su
sesión para esta comprobación. No avanzar al siguiente incremento sin revisión.

## 10 de octubre de 2026 — Corrección móvil solicitada por el responsable

El responsable observa que móvil se ve extraño y solicita corregirlo antes de
continuar. El ancho de documento sin desbordamiento comprobado previamente no
garantizaba buenas proporciones: encabezado demasiado alto y libro estrechando
el nombre del curso. Ajuste de presentación del 08, sin nueva función académica.

- workspace.css compacta marca/enlace al proyecto, menú de dos columnas, idioma
  y contexto hasta 52 rem. Filas auto/1fr evitan que el encabezado se estire cuando
  el contenido es corto. Mantiene navegación visible y objetivos mínimos de 44 px.
- Bienvenida con símbolo de 44 px alineado al inicio; menos relleno y accesos
  con texto adaptable. Cabecera del curso sin libro decorativo en móvil/tablet,
  título a todo el ancho de 28–34 px e interlineado 1.2. No se oculta información
  funcional para lograr el ajuste. Colores y formas siguen usando tokens.
- Apertura viva 2.8.1 registra criterios. Sin textos nuevos, cambios de catálogos,
  permisos, esquema, bibliotecas o configuración persistida.

### Comprobaciones ejecutadas

En fixture aislada se revisaron Inicio, formulario/lista/detalle de un curso
con nombre largo y vista estudiante a 320 px. Sedes y áreas y Apariencia también
observadas a 320 px sin guardar registros o temas. Vista estudiante observada
a 390, 768 y 1280 px, sin ancho de documento mayor que el viewport. Tras el último
ajuste, el encabezado de preview a 768 px mide 128 px y no se estira hasta 222 px.
Español/inglés comprobados en preview, manteniendo nombre y descripción literales.
Recorrido con Enter y salto Ir al contenido: foco main-content y contorno solid.
No es auditoría completa de teclado o accesibilidad ni prueba en dispositivo físico.

Capturas finales con datos temporales, fuera del repositorio:
C:/Users/Pc-s/.codex/outputs/auluniva/08-movil-inicio-corregido-320.png y
C:/Users/Pc-s/.codex/outputs/auluniva/08-movil-estudiante-corregido-320.png.
Typescript API/web aprobado; CSS servido y observado mediante Next.js en desarrollo.
Disponibilidad tras restaurar desarrollo normal: tres pruebas aprobadas. No se
repite suite completa ni compilación de producción por este ajuste de CSS.

Sesión temporal cerrada, fixture eliminada normalmente y proxy/API temporales
detenidos. Desarrollo normal activo y pestaña devuelta a administración habitual,
con la sesión del responsable conservada. Consulta final: cero bases temporales,
cero cursos en su instalación y tema versión 1 #003d31/expressive/rounded sin cambios.
No se modificaron archivos de entorno ni volúmenes.

Pendientes: revisión humana, teléfono físico, zoom 200 % y otros navegadores.
Después de revisar el ajuste, se recomienda el primer contenido real del curso
(secciones y lecciones de texto con persistencia, permisos específicos y lectura
compartida en preview). Es una propuesta; no se inicia ese trabajo en esta entrega.

## 10 de octubre de 2026 — Apertura viva 2.9: uso y estética del LMS

El responsable solicita mejorar la estética y comprensión del LMS incluso sin
personalizarlo. Se revisan todas las pantallas institucionales existentes; no se
interpreta esa petición como autorización para implementar todas las funciones
de Moodle o declarar la plataforma lista para producción.

- Marco de escritorio con navegación blanca redondeada, sticky y página activa;
  móvil conserva composición compacta. Sombras moderadas distinguen superficies,
  sin rayas ornamentales ni tarjetas con bordes decorativos. Tokens institucionales.
- Inicio prioriza accesos antes de cuenta en DOM y lectura. Ir a tus cursos abre
  el catálogo real. Composición estática SVG de hojas decorativas en escritorio,
  aria-hidden y retirada en tamaños pequeños. No es logo ni indicador de progreso.
- Campos blancos con borde funcional visible y foco de tres píxeles. En una primera
  revisión los campos de acceso/organización habían perdido su límite por la regla
  global de borde nulo; se corrigió usando borde solid explícito y se volvió a
  comprobar acceso. Campos de correo/contraseña: 48 px de alto y borde solid.
- Código del curso: propósito breve, formato completo en details nativo. Estados
  vacíos de cursos y organización con botones que enfocan el primer campo, sin
  escribir registros. Organización elimina el relleno de superficie anidada;
  Apariencia separa su muestra. Hover de color/sombra 160 ms, con regla de movimiento
  reducido; no se añaden ciclos ni animaciones sobre los datos del LMS.
- Cinco mensajes nuevos en es/en. README, estilo 2.9, pruebas y entrega actualizados.
  Once archivos fuente/documentación modificados; tres capturas externas nuevas.

### Verificación ejecutada

- Tipos API/web aprobados; cuatro pruebas de idiomas aprobadas (claves/parámetros,
  negociación, preferencia y fechas). Compilación de producción de web aprobada.
  No se repite la suite API completa por cambios de UI sin alterar sus contratos.
- Fixture con tema predeterminado, sin fila guardada de apariencia. Acceso, Inicio
  y catálogo a 320 px; enlace principal a Cursos mediante Enter. Preparar mi primer
  curso enfoca course-name con contorno solid. Details de código abre con Enter.
  Borrador conserva nombre/código al alternar es/en y creación real confirmada
  en base temporal. Curso abierto y preview observado a 390 y 768 px; catálogo
  e Inicio de escritorio a 1280 px. Ninguna de estas lecturas excede el viewport.
- Organización vacía a 320 px: acción inicial enfoca unit-name con contorno solid.
  No se guardan sedes. Apariencia: borrador verde #003d31, Hanken y formas suaves
  a 320 px conservan ancho; radio del panel 16 px. Blanco impide Guardar; Cancelar
  restaura el tema predeterminado. No se guarda apariencia para estas pruebas.
- Logout temporal devuelve al acceso; campos visibles comprobados después de la
  corrección. La revisión prueba los recorridos descritos, no accesibilidad completa,
  todos los estados de error, zoom 200 %, teléfono físico u otros navegadores.

Capturas de datos temporales fuera del repositorio:
C:/Users/Pc-s/.codex/outputs/auluniva/08-lms-inicio-default.png;
C:/Users/Pc-s/.codex/outputs/auluniva/08-lms-cursos-default.png;
C:/Users/Pc-s/.codex/outputs/auluniva/08-lms-estudiante-movil.png.

Fixture cerrada normalmente y base eliminada; proxy/API de prueba detenidos.
Desarrollo habitual reiniciado tras compilar, sin cambiar archivos de entorno.
Disponibilidad: tres pruebas aprobadas. Consulta final: cero bases temporales,
cero cursos en la instalación habitual y tema versión 1 #003d31/expressive/rounded
conservado. Una primera consulta final usó ruta relativa duplicada al cambiar
directorio con pnpm; se corrigió y la lectura final confirmó estos valores.
La sesión del responsable se conserva; revisar esta entrega antes de otra etapa.
Se mantienen pendientes contenidos, edición/borrado de cursos y cuentas/matrículas.

## 2026-10-10 · Entrega 09, estructura antes de responsables

El responsable solicita organización delegada adaptable a escuelas y universidades:
direcciones, decanatos, docentes y categorías propias; también amplía el objetivo
de Studio. A la elección de prioridad responde «Organización: responsables y
permisos primero». Se comunica el incremento pequeño: estructura y límites,
después cuentas y asignaciones. No se da por implementada la delegación.

### Implementación

- Migración 7: parent_id opcional, FK compuesta de institución/padre, índice de
  hijos y trigger de ciclos. Bloqueo asesor por institución compartido con los
  servicios; la API lo adquiere antes de la fila para serializar movimientos.
  El trigger también examina referencias de vuelta al ID nuevo, para rechazar
  un ciclo de varias filas dentro de una única sentencia INSERT.
- Crear/editar ubicación, navegar raíces/hijos y subir un nivel. UUID y
  descendientes conservados; versión, sesión y evento atómicos. Padre omitido
  conserva ubicación. Padre ajeno e inexistente responden igual. Nuevo permiso
  organization:reparent, explícito del administrador; sin cargos nuevos.
- Selector por páginas de 20 ubicaciones, selección retenida fuera de la página
  y propia parte deshabilitada. Estados de error conocidos, sin detalles SQL.
  Quince claves nuevas es/en, además de ajustes de mensajes existentes.
- Apertura viva 2.10: tokens, controles redondeados, contexto breve y foco visible,
  sin nuevos ciclos automáticos. El responsable sigue considerando insuficiente
  la personalidad del LMS; queda registrada la evolución de Studio, no resuelta.
- ADR 0012 y guía: separar cargo, categoría y permisos/alcance; conceder y delegar
  como acciones distintas. Matriz futura de aislamiento, revocación, perfiles y
  cambios de ramas. Studio previsto con modos visual/avanzado y esquema común.

### Verificación ejecutada

- API compilada; tipos de API/web aprobados. Compilación de producción web
  aprobada al finalizar los cambios de foco y traducción.
- 88 pruebas únicas aprobadas: organización 17 + estructura 12, identidad 14,
  institución 8, cursos 15, apariencia HTTP 11 + contrato 4, idiomas 4 y
  disponibilidad 3. Repetir idiomas tras las nuevas claves no aumenta el total.
- Estructura: varias raíces/tipos libres; tres niveles; validación estricta;
  ajeno/inexistente indistinguibles; FK SQL; ciclos simples/múltiples e INSERT
  de varias filas; movimiento con hijos, versión y ambas ubicaciones; cliente
  anterior; rollback de auditoría; concurrencia HTTP y SQL; paginación; origen,
  permiso y sesión revocada también en llamada directa al servicio.
- UI exclusivamente en fixture aislado: crear Ingenierías → Diseño de sistemas
  → Equipo docente; abrir ramas y subir; aviso de ciclo con borrador conservado;
  mover el programa a raíz y volver a Ingenierías; descendiente conservado.
  Recarga vuelve a raíz y permite recorrer los mismos datos guardados.
- Se añadieron 22 hijos solo al fixture por SQL para revisar paginación. Lista de
  rama observada con 20 y después 2; selector con 25 partes en dos páginas,
  selección anterior retenida en una página que no la contiene. Tab desde el
  selector llega a sus acciones. En entrada de rama el foco llega a saved-units.
- Borrador con nombre propio conservado al alternar español/inglés; las fechas y
  acciones cambian de idioma y las denominaciones institucionales no se traducen.
  Lecturas de ancho: 320/305, 768/753 y 1280/1280 (viewport/documento), sin
  desbordamiento horizontal; captura móvil y composición de escritorio revisadas.
- Tras mover, la primera revisión detectó retorno de foco antes de renovar la
  lista; se corrigió para esperar la versión guardada. Revisión posterior a 320
  px confirmó foco en Editar de la parte movida. El selector evita robar el foco
  si la persona se desplaza a otro control durante una carga.
- Logout del fixture vuelve al acceso. Abrir Organización sin sesión muestra
  petición de entrar; se comprobó cero formularios y cero listas privados.

### Incidencias de revisión y límites

Una carga inicial por SQL del fixture usó un nombre de tabla incorrecto, falló
antes de insertar y se corrigió consultando la institución temporal por su código.
Fast Refresh recargó el componente durante edición del catálogo; se retomó desde
su estado observado. Algunas lecturas inmediatas de UI aún mostraban el estado
anterior a completar una operación; se verificó su confirmación visible y se
retomó navegación. Una segunda captura móvil falló; se conserva la primera
captura válida, revisada, y se restableció el viewport. No se afirma una nueva
captura exitosa de ese intento fallido.

No se ejecutaron zoom 200 %, teléfono físico, otros navegadores ni una auditoría
completa de accesibilidad/seguridad. Revisión humana pendiente. No hay directores,
docentes reales, categorías ni herencia de permisos. Tampoco configuración CSS
libre, bloques móviles en Studio, calificaciones o multitenancy completo.
La revocación concurrente y cambios de alcance necesitan diseño y pruebas antes
de activar delegación; la comprobación de sesión actual no certifica esos casos.

### Cierre

Fixture cerrada normalmente, base temporal eliminada y web de revisión detenida.
Desarrollo habitual reiniciado sin cambiar archivos de entorno. Migración real:
una aplicada, siete totales. Consulta final: cero bases temporales, cero cursos,
una parte organizativa con padre nulo. Apariencia versión 1, #003d31, expressive,
rounded conservada; disponibilidad exigida available, tres pruebas aprobadas.
Navegador devuelto a la organización habitual, viewport normal y sesión del
responsable conservada; formulario y parte existentes comprobados sin escribir.

Capturas válidas fuera del código fuente:
C:/Users/Pc-s/.codex/outputs/auluniva/09-organizacion-escritorio.jpg;
C:/Users/Pc-s/.codex/outputs/auluniva/09-organizacion-movil.jpg.
27 archivos de la entrega: seis nuevos y veintiuno modificados, resumen en
docs/deliveries/09-organization-structure.md. Revisar esta base antes de iniciar
la asignación real de responsables. Studio permanece después de Organización.

## 10 de octubre de 2026 — Organización comprensible, revisión 2.11

El responsable indica que la interfaz no se entiende. Se corrige la entrega 09
sin iniciar cuentas, responsables, categorías ni permisos delegados. El formulario
permanente competía con la navegación y las acciones de ubicación eran ambiguas.

La lista aparece primero en una superficie redondeada. Ruta completa de institución
y antecesores, lugar abierto como título, filas con tipo/código y Abrir, Editar,
Mover. Añadir abre tres campos y confirma una ubicación fija; Editar conserva
ubicación; Mover ofrece solo Destino. Diálogo HTML nativo, contenido desplazable,
Escape y cierre sin escritura, foco en Nombre y retorno al botón tras renovar la
versión guardada. No hay animaciones automáticas nuevas ni dependencias nuevas.
Todos los mensajes y nombres accesibles nuevos están en los catálogos es/en.

La revalidación de fondo conserva la sesión previamente válida mientras consulta
para no desmontar el diálogo ni perder un borrador al volver a la ventana. La
caducidad, falta de sesión y cualquier fallo de lectura limpian datos privados y
cierran el editor; cada escritura mantiene las comprobaciones del servidor. La
ruta consulta cada antecesor y los hijos inmediatos, sin cargar toda la institución.
Una jerarquía muy profunda podría necesitar una consulta agrupada tras medirla;
no se impone un límite académico fijo para resolver esa posibilidad.

Verificación ejecutada:

- Compilación API, tipos web y producción Next.js aprobados.
- 36 casos distintos aprobados: organización/estructura 29, idiomas 4 y
  disponibilidad 3, exigiendo PostgreSQL disponible. No se afirma haber repetido
  los otros 52 casos de la entrega anterior.
- Fixture aislado: crear Ingenierías, Diseño de sistemas y Equipo docente en
  tres niveles; volver mediante ruta; mover el programa a institución, conservar
  Equipo docente; rechazar movimiento del programa a su descendiente con mensaje
  dentro del diálogo y ningún cambio; editar nombre a Sistemas abiertos sin mover.
- Foco inicial en Nombre, Escape devuelve a Añadir, guardado de edición devuelve
  a Editar y movimiento devuelve a Mover de la versión renovada. Cancelar no guarda.
  El fondo queda fuera del árbol accesible del diálogo. La prueba Tab hacia los
  extremos devolvió foco a BODY en el navegador integrado; no se afirma verificación
  completa del ciclo de foco en todos los navegadores. Pendiente revisión manual.
- Español/inglés con nombres y tipos institucionales sin traducir. Lista a 320 y
  768 px sin desbordamiento horizontal observado; diálogo móvil de 304 px dentro
  del viewport de 320. Captura móvil revisada y escritorio final revisado.

Incidencias: Fast Refresh mostró una clave todavía no añadida durante edición
secuencial de los catálogos; se completaron ambos, tipos y pruebas aprobados, y se
revisó con servidor reiniciado. La etiqueta inicial de correo se supuso incorrecta;
se corrigió consultando el formulario. Una captura tras cambios consecutivos de
viewport salió con composición incorrecta; se reemplazó por una captura de la
instalación habitual después de resetear y navegar de nuevo. No se presenta esa
captura intermedia como prueba de escritorio. Un atajo sobre h1 sin foco falló;
se utilizó el encabezado de lista preparado para recibir foco. No se ejecutaron
zoom 200 %, teléfono físico, otros navegadores ni auditoría completa.

Cierre normal de fixture, base temporal eliminada, web temporal detenida y
pnpm dev habitual restaurado sin editar entornos. Lectura final: cero bases de
prueba, una parte raíz, cero cursos y apariencia #003d31, expressive, rounded,
versión 1. Navegador en 127.0.0.1:3000/administracion/organizacion, viewport normal,
sesión del responsable conservada; ninguna escritura en sus datos.

Capturas fuera del repositorio: C:/Users/Pc-s/.codex/outputs/auluniva/
09-organizacion-clara-escritorio.jpg (instalación habitual),
09-organizacion-clara-movil.jpg y 09-organizacion-clara-dialogo-movil.jpg
(institución temporal). Doce archivos modificados, uno nuevo; función y tecnología
por archivo en docs/deliveries/09-organization-clarity.md. Revisar esta corrección
antes de continuar con responsables y permisos por sector.

## 10 de octubre de 2026 — Ruta y selectores de sector, 2.12

El responsable aprueba provisionalmente la organización y pide retirar la flecha
junto a Abrir y mejorar la navegación entre Ejemplo y seguridad. Abrir y Volver
quedan sin flechas. Ruta en superficie blanca compacta, lista ordenada semántica,
antecesores como botones suaves y ubicación actual con tinte institucional;
separador funcional SVG, nombres largos con ajuste de línea. Destino mantiene
select nativo y paginación, con más espacio y sombra discreta. Se reutilizan
mensajes accesibles es/en existentes; no se añaden textos institucionales nuevos.

Ejecutado: tipos web aprobados; cuatro pruebas de idiomas aprobadas. Navegación
real sin escrituras entre institución y sector, Mover/Cancelar, Abrir con texto
exacto sin flecha; inglés y español; móvil 320 px con documento 305 px y ruta
209 px, sin desbordamiento observado. Captura de escritorio revisada antes de
cambiar viewport: C:/Users/Pc-s/.codex/outputs/auluniva/09-ruta-sectores-escritorio.jpg.
Viewport normal e idioma español restaurados, desarrollo habitual continúa.
No hay nueva migración, dependencia ni cambios de permisos/API. No se repiten
pruebas de persistencia ya que el ajuste afecta presentación y semántica HTML.
Teléfono físico, otros navegadores y auditoría completa siguen pendientes.

Se explica el estado de Apariencia: color, títulos y formas guardados ya se
aplican al LMS. Studio, CSS propio y disposición de bloques siguen pendientes;
no se iniciaron en esta corrección. Cinco archivos modificados y una entrega
nueva, función/tecnología en docs/deliveries/09-sector-navigation.md.

## 10 de octubre de 2026 — Movimiento del LMS, Apertura viva 2.13

El responsable pide dar vida al LMS y continuar. Se entrega primero la corrección
visual transversal para revisión antes de iniciar el incremento de responsables.
Entradas de página/panel (440 ms/10 px), filas (320 ms/6 px, escalonado máximo
100 ms), diálogo (260 ms) y respuestas al puntero/pulsación. Hoja decorativa de
Inicio con ciclo de 10 s; sin movimiento continuo de texto, datos o formularios.
Sin librería, listener por fotograma, migraciones ni cambios de permisos.

Control traducido con nombre accesible estable y aria-pressed. Preferencia on/off
individual en localStorage, separada de tema y cuenta; render inicial estático,
prioridad del sistema reducida, listener de cambio, pausa por visibilidad y
sincronización de almacenamiento. La página de privacidad describe el nuevo
valor visual y la cookie de idioma existente. La documentación no presenta
estos ajustes como Studio ni como seguridad de delegación ya implementada.

Verificación ejecutada: tipos web y producción Next.js aprobados; siete casos
únicos (idiomas cuatro, disponibilidad tres) aprobados, base exigida available.
En instalación habitual, solo lectura y borrador sin guardar: Inicio, catálogo
vacío, Organización y Apariencia; on/off, recarga conserva off, reactivación,
borrador de curso conservado al cambiar movimiento y es/en. Lecturas CSS del
navegador confirmaron nombres y tiempos de animación; off dio animation-name
none y transition-duration 0s. Diálogo recibió foco en unit-name y Escape volvió
a Añadir. A 320 px documento 305 px, control 162 px; sin desbordamiento observado.

Fixture aislado: acceso, crear Aprender en movimiento, tarjeta y detalle,
vista estudiante con descripción y aviso reales; entradas de cabecera y contenido
confirmadas. Captura temporal fuera del código: C:/Users/Pc-s/.codex/outputs/
auluniva/09-movimiento-vista-estudiante.jpg. Cierre normal eliminó la base, web
fixture detenida y desarrollo habitual restaurado. Consulta final: cero bases
temporales, una parte, cero cursos; #003d31/expressive/rounded versión 1 conservada.

Incidencia: al detener desarrollo para compilar, la pestaña anterior quedó en
la página interna de conexión fallida. El navegador rechazó operar esa URL data;
tras consultar su recuperación documentada se abrió una pestaña temporal nueva
con localhost. Al finalizar, open_in_codex abrió la vista habitual en una pestaña
nueva, comprobada con sesión conservada. La temporal se cerró; no se cerraron
pestañas del responsable. Viewport normal, español y movimiento activo al terminar.
Captura habitual: C:/Users/Pc-s/.codex/outputs/auluniva/09-movimiento-lms.jpg.

Pendientes de ejecución: sistema reducido/emulación, almacenamiento bloqueado,
sincronización entre pestañas y pausa de segundo plano; teléfono físico, zoom
200 %, otros navegadores y auditoría completa. Implementar un mecanismo no equivale
a verificar esos casos. No se repitieron pruebas HTTP de dominio sin cambios.

Quince archivos: tres nuevos y doce modificados, función/tecnología en
docs/deliveries/09-workspace-motion.md. Revisar movimiento antes de pasar a
cuentas, responsabilidades y permisos por sector; ADR 0012 conserva ese diseño.

## 2026-10-10 — Incremento 10, Apariencia y controles comunes (2.14)

El responsable rechaza el movimiento permanente en cabeceras, el selector de
idioma y la cápsula de ubicación. Prioriza ahora la actualización de Apariencia
y pide centralizar los elementos. Esta prioridad sustituye Organización primero;
la delegación conserva su diseño pendiente y no se amplían permisos de personas.

Implementado Preferencias modal con idioma/movimiento existentes, ChoiceField de
radios nativos, LocationPath y workspace-controls.css. Capas separadas para tokens,
controles, composición y movimiento. Se retiran reglas sustituidas de cabecera,
ruta y controles. Fondos blanco/marfil/niebla y espaciado amplio/compacto con
proyección común: muestras sin segunda lista CSS de colores/fuentes/formas.
Contrato 2, octava migración con defaults equivalentes, revisión/fecha conservadas,
historial sin reescribir. PATCH anterior puede omitir los dos campos y conserva
sus valores dentro de la transacción. Rol SQL solo amplía UPDATE a canvas/spacing.

Ejecutado: tipos web/API, compilación API, producción Next (final tras ajustes de
CSS/componentes), contrato 5, API/PostgreSQL 13, idiomas 4, disponibilidad 3 exigida
available: 25 pruebas distintas aprobadas. Migración probada sobre instalación de
siete migraciones con tema de contrato 1 antes de aplicarla a la base habitual.
Rollback de auditoría, origen/sesiones, concurrentes, privilegios e aislamiento
siguen comprobados por pruebas de Apariencia; no se repitió toda la suite académica
porque no se modifica su backend. No afirmar un total histórico de regresiones.

UI con base temporal/localhost/API 3009 y cuenta ficticia: flechas en radios,
vista previa, guardar/recargar, cancelar y descarte al salir, es/en y movimiento
sin perder borrador, Escape/retorno de foco y modal nativo. Tema verde/marfil/
compacto, Hanken y formas suaves llegan a Cursos. Crear curso temporal, detalle
y vista estudiante; área temporal de nombre largo y ruta accionable. A 320 px,
documento 305 px sin desbordamiento observado; Preferencias 304 px. No probar
sistema reducido/almacenamiento bloqueado/sincronización/segundo plano por lectura
de código: pendientes junto a zoom 200 %, teléfono, otros navegadores y lector.

Se cerró la pestaña temporal, eliminó la base mediante su herramienta y restauró
pnpm dev habitual (web 3000/API 3001), sesión 48287. Sin cambios de archivos env ni
volúmenes. Estado final: cero bases temporales, una parte, cero cursos, ocho
migraciones. Tema real #e02200/expressive/rounded revisión 2; último evento previo
con esquema 1/revisión 2 confirma las mismas opciones antes de migrar. Fila ahora
esquema 2/mist/comfortable. No hubo escrituras de tema desde la UI habitual para
probar; se respetó el tema ya guardado, distinto del verde de la entrega anterior.
Apariencia y ruta Ejemplo → seguridad comprobadas en la instancia real. Consola
de la pestaña nueva sin errores. Vista previa normal abierta para revisión.

Incidencias de desarrollo: hot refresh recibió momentáneamente componente nuevo
antes del catálogo editado y al reiniciar la web intentó leer sesión antes de
arrancar API; ambos estados transitorios desaparecieron en el arranque final.
Compilación y lectura finales confirmadas. Captura local:
C:/Users/Pc-s/.codex/outputs/auluniva/apariencia-2-14.jpg.

Treinta archivos (7 nuevos, 23 modificados), funciones/tecnologías y pruebas en
[entrega 10](deliveries/10-appearance-foundation.md). No hay CSS libre ni editor
de bloques/código, publicación separada, restauración UI o identidad subida.
Esperar revisión del responsable antes de construir otro incremento.

## 2026-10-10 · Incremento 11, responsables por área · Apertura viva 2.15

El responsable vuelve a roles antes de Studio. Se implementa una cuenta nueva
por invitación y una asignación inicial dentro de un área existente: cargo libre,
consultar/editar/crear independientes e inclusión explícita de descendientes.
Crear exige descendientes. Solo el administrador institucional concede/revisa
responsabilidades y mueve áreas. No conceder cursos, apariencia, personas o notas
a staff por cargo. Cuentas docentes y delegación por responsables siguen pendientes.
ADR 0014 registra el modelo y la evolución a varias asignaciones/instituciones.

Novena migración: pertenencia staff/activated_at, responsabilidades versionadas,
invitaciones de hash único (32 bytes, 72 horas, un uso) y eventos. Activación estrecha
SECURITY DEFINER con search_path pg_catalog y SQL cualificado; sin UPDATE general
para contraseñas o roles. Activación/consumo/evento se confirman juntos. No correo
automático; enlace privado de una sola presentación. Activar lee fragmento y lo
retira de la URL; recargar requiere reabrir el enlace. Cuenta pendiente no inicia
sesión. Reemisión versionada invalida enlace anterior y no resetea cuentas activas.

Guardia con permisos vivos y organización con filtro por objeto antes de paginar,
redacción de padre externo y raíz virtual Tus áreas. Bloqueo compartido en lecturas,
exclusivo en escrituras/revocación/activación y revalidación posterior. Revocar
última asignación borra sesiones; restaurar requiere entrar otra vez. Con otras
asignaciones, se conserva solo su alcance. Se impiden movimientos que cambien
alcances activos sin revisar/revocar; regla conservadora, sin analizador visual.

Interfaz: panel únicamente dentro de un lugar y para administración, formularios
separados, cargo independiente de acciones, nombres accesibles es/en, checkboxes
nativos centralizados, tokens compartidos y movimiento existente. Inicio/navegación
staff ajustados; acciones ocultas no sustituyen controles del servidor. Apertura
viva es el estilo inicial: formas cuadradas, glass, gooey, composición y CSS libre
son objetivos de Studio, no opciones incorporadas en esta entrega.

Ejecutado: 105 pruebas distintas aprobadas. Responsables 14; identidad 14;
institución 8; organización/estructura 29; cursos 15; apariencia HTTP/PostgreSQL 13
y contrato 5; idiomas 4; disponibilidad 3 con estado exigido available. Tipos API/web,
compilación API y producción Next finales correctos. La pasada conjunta de las
regresiones dio 78/79 inicialmente: instalación fijaba siete migraciones. Se cambió
esa comprobación al inventario presente y se repitieron sus ocho casos, todos
correctos. No repetir ni sumar pasadas como pruebas distintas.

Las pruebas nuevas incluyen cuentas distintas, acceso ajeno/inexistente equivalente,
padres ocultos, paginación, acciones/campos/origen, reducción de permisos, sesión
revocada en servicio, reemisión/expiración/consumo/concurrencia, límites antes del
hash, asignaciones superpuestas y conservación de alcance restante. Fallos de
auditoría revierten invitación y activación completa; privilegios SQL de contraseñas,
roles e historial permanecen limitados. No se afirma seguridad perfecta ni
compatibilidad multitenant completa por estos resultados.

UI en localhost/API 3009 y PostgreSQL temporal: Ana administradora y Sam responsable,
preactivados por API con credenciales ficticias. Formulario de invitación, casillas,
descendencia automática obligatoria al crear, Escape/Cancelar y retorno del foco.
Edición de cargo sin aumentar permisos, confirmación y foco tras guardar; inicio
staff, solo una rama, crear Learning team y editar raíz Academic community sin
moverla. Acceso directo a Apariencia rechazado. Revocar por API y recargar elimina
listado privado y navegación. es/en, pausa y 320 px: documento 305 px, diálogo 289 px,
sin desbordamiento horizontal observado, con desplazamiento vertical. Al finalizar
se restauraron tamaño, idioma/movimiento de revisión. No se completó creación de
invitación desde UI ni entrada de contraseña nueva por navegador: revisión humana
pendiente; sus operaciones sí se ejecutaron en las pruebas HTTP/PostgreSQL.

Incidencias corregidas: keys repetidas entre panel de organización/responsables,
reglas generales que apilaban casillas/etiquetas y foco perdido al reconstruir la
lista tras guardar. Se dio prefijo distinto a keys, mayor especificidad compartida
para checkbox/etiquetas y foco diferido hasta cargar lista. Mensajes de acceso antes
limitados a administrador se adaptaron; cabecera sin sesión no afirma ese cargo.
La consola de prueba conservó el error antiguo de keys; no se observó otro después
del arreglo. La pestaña habitual final recién creada no registra errores.

Se detuvo web temporal (53442) y API temporal (98810) mediante terminar, eliminando
la base; una pestaña temporal acabó en página interna de desconexión y su cierre
manual fue rechazado por la política de URL. No se interactuó más con ella; queda
sin marcar para limpieza automática. Se abrió una pestaña normal nueva (11),
marcada como entrega. Vista previa habitual ejecutándose con pnpm dev, sesión
35078, web 3000/API 3001. Migración aplicada después de pruebas aisladas: una nueva,
nueve totales. SQL final: cero bases temporales, Ejemplo/ucb, un área, cero cursos,
cero responsabilidades y un administrador. Tema conservado #e02200/expressive/
rounded/mist/comfortable, esquema 2/revisión 2. No se cambiaron archivos env,
configuraciones globales ni volúmenes. Ruta real Ejemplo → seguridad y panel vacío
comprobados después de reiniciar. Se añadió separación visual entre ambos paneles
al final, compilada y comprobada en la vista habitual.

Capturas locales fuera del repositorio: responsables-2-15.jpg (base temporal,
antes del último ajuste de separación) y responsables-instalacion-2-15.jpg (estado
habitual final), en C:/Users/Pc-s/.codex/outputs/auluniva/. Teléfono físico, lector,
zoom 200 %, otros navegadores y movimiento reducido del sistema siguen pendientes.
MFA/recuperación, correo automático, cuentas existentes, consola/retención del
historial y revisión independiente siguen pendientes; servidor y rol SQL confiables.

[Entrega 11](deliveries/11-area-responsibilities.md): 43 archivos fuente/documentación,
13 nuevos y 30 modificados, una línea por función/tecnología y pasos para probar.
Esperar revisión del responsable antes de construir docentes o Studio.

## 2026-10-11 · Incremento 12, registros docentes · Apertura viva 2.16

El responsable autoriza continuar. Se explica el incremento acotado: directorio
por área, no cuenta docente. Nombre/contacto/categoría/estado persistentes, categoría
libre sin autoridad, contacto opcional no verificado. teacher:read/manage explícitos
por alcance; sin ampliación automática de grants, invitaciones por responsables,
delegación, cursos o notas. ADR 0015 documenta identidad/adscripción futura sin
cambiar contraseñas globales. Studio continúa pendiente tras revisión de organización.

Migración 10: teachers/teacher_events con FK compuestas, versiones y privilegios
limitados. Misma CTE y bloqueo institucional que organización/responsables; sesión
revalidada tras bloqueo. Listado de 20 por área exacta, errores ajeno/inexistente
equivalentes, cambios versionados y eventos atómicos sin duplicar nombre/correo.
Inactivar conserva registros. No hay traslado, eliminación, búsqueda o cuentas.
Panel/formularios reutilizan tokens, patrones de responsabilidad y movimiento;
es/en, fechas locales, categoría institucional sin traducir. Privacidad actualizada.

81 pruebas distintas aprobadas: docentes 9, responsables 14, identidad 14,
institución 8, organización/estructura 29, i18n 4, disponibilidad 3 exigida available.
Pasada conjunta con 8 docentes dio 73/73; luego se añadieron/revisaron 9 docentes.
No sumar ejecuciones repetidas. Tipos y build API correctos; producción Next final
tras texto/privacidad correcta. Regresiones de cursos/apariencia no repetidas.
Un fallo inicial era doble lectura del cuerpo de respuesta de la prueba; corregido.
Nuevo caso comprueba espera efectiva en pg_locks y retirada de teacher:manage antes
de completar escritura: 403, registro y versión intactos. Privilegios, FK y fallo
de auditoría probados con rol SQL real; no se afirma seguridad perfecta.

UI aislada localhost/API 3009: responsable crea Taylor sin contacto, edita/inactiva
y devuelve foco; administrador revisa casillas, retira consulta y gestión se retira
sin publicar cambios de permisos. es/en, Escape/cancelación, fechas, 320 px: documento
305 px, diálogo 304 px exterior/289 px interior, sin desbordamiento observado y
con desplazamiento vertical. Consola sin errores. Guardado de permisos y sus
efectos comprobados por API; ampliación desde navegador pendiente de revisión humana.
No repetir movimiento reducido del sistema, zoom, lector o teléfono por inferencia.
Captura revisada: C:/Users/Pc-s/.codex/outputs/auluniva/docentes-2-16.png, datos ficticios.

Incidencias del navegador: una navegación interna no terminó en el primer intento;
se utilizó URL directa, acceso/cierre de sesión verificados. Cambiar catálogo requirió
recargar para ver texto final. Captura fullPage falló; getScreenshot permitió guardar
la vista del panel y se revisó localmente. Temporal cerrada antes de detener servidores.

La sesión de API temporal no conservó stdin: no se pudo enviar terminar. Se verificó
el proceso de identidad-preview en 3009 y la única base auluniva_test_c2996469cff6,
installation code revision-aislada y 2 docentes ficticios; se detuvo únicamente ese
proceso y se eliminó esa base tras revalidar nombre/código. Cero temporales después.
No se borraron volúmenes ni cambió configuración global o env. Desarrollo detenido
al aplicar migración: 1 nueva/10 totales. Estado habitual: 1 unidad, 1 usuario,
0 responsables y 0 docentes; sin datos ficticios y tema conservado.

Al restaurar pnpm dev apareció conflicto 3001 con el watcher API anterior del propio
proyecto; se identificó/detuvo y reinició web/API. Sesión final 65719, 3000/3001;
disponibilidad comprobada de nuevo tras este reinicio. Queda para revisión humana
el panel dentro de seguridad con la sesión administradora habitual. No alterar
credenciales existentes para probar. Inventario 32 archivos y límites en
[entrega 12](deliveries/12-teaching-directory.md). Revisar antes de siguiente etapa.

La pestaña antigua terminó en error interno al detener la web y rechazó navegación;
no se siguió interactuando con ella. Se abrió la pestaña 13 normal, marcada como
entrega, sin errores de consola y con entrada requerida por sesión caducada.
Último ajuste de texto legal aclara el permiso explícito para consultar docentes;
la ruta Privacidad se comprobó en desarrollo (200/texto esperado), y directorio
API sin sesión devolvió 401. La compilación de producción anterior a este último
ajuste de una frase fue correcta. Los 32 enlaces del inventario existen.

## 11 de octubre de 2026 — incremento 13: catálogo de asignaturas

Tras explicar asignatura/plan/oferta/horario, el responsable autorizó continuar.
Catálogo institucional real, solo administrador con subject:read/create/update.
Nombre/código/descripción, código normalizado único, versión y activo/inactivo;
no borra ni vincula cursos todavía. Gestionar docentes no concede estas acciones.
ADR 0016 documenta planes opcionales versionados, ofertas, horarios, identidad
verificada y contexto institucional futuro, sin jerarquía académica obligatoria.

Migración 11 subjects/subject_events: ámbito, FK compuestas, privilegios mínimos,
eventos académicos antes/después atómicos y bloqueo común con revalidación de sesión.
UI reutiliza componentes/patrones de responsabilidad, tokens/controles/movimiento;
modal accesible, es/en y fechas locales. Limpia datos/formulario al caducar,
perder autorización o fallar lectura. Privacidad describe la retención actual.

66 pruebas distintas aprobadas: asignaturas 7, cursos 15, responsables 14, docentes
9, identidad 14, i18n 4 y disponibilidad 3 esperada available. Tipos y build API
correctos; build Next de producción final tras último cambio UI/privacidad correcto.
No sumar repeticiones. Suites institución/organización/apariencia no repetidas.
Revocación concurrente comprobada esperando lock en pg_locks; no pudo guardar.

UI aislada localhost: creación/recarga, edición/inactividad, error de duplicado,
Escape y retorno de foco, inglés/fecha/contenido sin traducir. A 320 px documento
305, diálogo 304 exterior/289 scroll, sin overflow horizontal observado. Movimiento
pausado desde preferencias produjo data-motion off; restaurado al terminar.
No comprobado lector, zoom, teléfono físico o preferencia del sistema. Responsable
denegado mediante API, no UI. Consola sin errores; captura revisada asignaturas-2-17.png
con datos ficticios, ruta/inventario en entrega 13. Selector CUA de movimiento tenía
rol nativo checkbox pero DOM button; inspección DOM permitió acción correcta.
Después de resetear viewport, la primera acción abrió Cursos inesperadamente;
se consultó el DOM y se volvió al catálogo. Sin cambios académicos derivados.

API temporal 16866 cerrada por terminar con stdin; web 55223 detenida. Cero bases
temporales. Migración real aplicada con desarrollo detenido: 1 nueva/11 totales.
Estado habitual: 1 institución, 1 unidad, 1 usuario; 0 responsables/docentes/cursos/
asignaturas. Sin datos ficticios ni cambios globales/env/contraseñas/volúmenes.
Desarrollo normal restaurado sesión 66784, web3000/API3001; disponibilidad correcta.
Pestaña 15 de asignaturas marcada entrega: sesión habitual caducada, usuario debe
entrar; no se modificaron credenciales para probar. 31 archivos registrados en
[entrega 13](deliveries/13-subject-catalog.md). Revisar antes de siguiente incremento.

## 11 de octubre de 2026 — corrección 13a: login automático

El responsable señala que el acceso caducado debería llevar directamente al login.
InstitutionalShell centraliza sesión ausente, expiresAt y aviso 401 desde los siete
clientes privados. Desmonta contenido al consultar/redirigir. 403 y fallos de red
no expulsan; login incorrecto no emite evento. /acceso recibe returnTo validado en
servidor y antes de navegar: solo páginas privadas conocidas, sin URL externa,
queries/fragments, escapes o bucles. Regresa al destino al entrar, no restaura campos.
Sin migración, permisos, cookies, duración de sesión o estilos nuevos. Mensaje
existente account.loading es/en; STYLE_NAME leído y diseño conservado.

11 pruebas distintas: navegación4, i18n4, disponibilidad3 available. Tipos web y
build Next final correctos. Backend sin cambios; sus suites no repetidas.
Navegador aislado localhost/API3009: sin sesión → login; entrar → Asignaturas.
Caducidad ficticia de12s, recarga vigente → login automáticamente al vencer.
Después editar y caducar en servidor → Guardar401 → formulario desmontado/login.
Solo sesiones ficticias, verificando patrón DB y código revision-aislada; cuenta
real no tocada. Primera espera del navegador devolvió antes del plazo; espera
acotada y estado posterior confirmaron el login. Captura acceso-caducado.png revisada,
consola sin errores. No revisión visual de todos los clientes/403/503/móvil.

Temporales API37688 por terminar y web20805 Ctrl+C cerradas. Desarrollo habitual
2889 restaurado. Primera carga ocurrió antes de API lista, mostró fallback/error;
recarga posterior dejó formulario correcto y destino Asignaturas. Pestaña15 marcada
entrega. No .env ni global/volúmenes/credenciales modificados. Inventario20 archivos
más instrucciones en [entrega13a](deliveries/13a-session-redirect.md). Corrección
para revisión, sin avanzar a otra etapa académica.

## 2026-10-11 — Incremento 14: periodos y grupos (Apertura viva 2.18)

Autorizado por «dale sigamos» tras corregir caducidad. AcademicsModule y migración12
con periodos DATE y grupos vinculados a asignatura, periodo/curso opcionales. Sin
jerarquía obligatoria, cuentas o matrículas. Solo administrador, permisos explícitos,
revalidación tras bloqueo común, versiones/eventos atómicos/FKs institucionales.
Curso compartido válido, vínculo una sola vez; asignatura/periodo fijos y estado
sin efecto sobre acceso al curso. ADR0017 y docs/academics.md registran límites.
UI es/en, ChoiceField, diálogo/picker paginado, tokens/controles/movimiento existentes.

79 pruebas correctas: academics9, subjects7, courses15, responsabilidades14,
docentes9, identidad14, i18n4, navegación4, disponibilidad3 available. API/web tipos,
build API y Next producción final correctos. No repetir otras suites sin cambios.
Revisión localhost/base temporal: login, creación/edición y fechas persistidas,
grupo/referencias/búsqueda/recarga/inactivación/curso, es/en y móvil320 (página305,
diálogo304px), Escape/foco. Captura periodos-grupos-2-18.png inspeccionada. Consola
sin errores; advertencia Next de eager del logo existente. Primera entrada de
fecha por herramienta fill no actualizó React; se verificó por controles nativos
antes de guardar. Primera consulta conteo usó tabla incorrecta, corregida.

API temporal81271 cerrada por terminar y DB eliminada; web11502 Ctrl+C. Migración
real aplicada1, total12. Conteos real institución1/usuario1/área1, demás catálogo0;
temporales0. Desarrollo habitual6417 restaurado; env/credenciales/global/volúmenes
intactos. Revisar este paso antes de nuevas asignaciones o Studio. Inventario35
archivos y pruebas en [entrega14](deliveries/14-periods-and-groups.md).

## 2026-10-11 — Incremento 15: acceso docente (Apertura viva 2.19)

Autorizado por «el tema de permisos por rol, por sector por lo que sea es algo
importante para esta customizacion tambien, y bueno continua». Cuentas nuevas
ligadas explícitamente a registros docentes por invitación; concesiones por curso
con consulta obligatoria y edición opcional de nombre/descripción. Cargo/categoría
no otorgan autoridad. Directorio por sector, invitación y concesión independientes.
Migración13, TeachingModule, autorización actual por objeto y eventos atómicos;
revocación bajo bloqueo común, versiones y composición de adscripciones activas.
ADR0018 y permissions.md registran evolución a roles versionados y delegación
limitada; no se implementó editor de roles completo ni asignación por grupo.

93 pruebas distintas correctas: teaching14, academics9, subjects7, courses15,
responsibilities14, teachers9, identity14, i18n4, navegación4 y disponibilidad3
available. API/web tipos, API build y Next producción final correctos. Suites
institution/organization/appearance no repetidas. Primer build API falló por
sobrecargas de query e inferencia de entrada; corregidas. Primera suite docente
10/12: prueba consumía respuesta dos veces y esperaba 403 del tema público;
corregidas las pruebas sin privatizar apariencia pública. Luego12/12 y dos casos
adicionales significativos de adscripciones e invitación invalidada,14/14. Tipos
web detectaron referencia de foco fuera de ámbito y clave inexistente; corregidas.

Navegador aislado localhost/API3009: docente ve solo curso asignado, edita
descripción y persiste al recargar; cuenta de consulta sin edición. Administrador
revisa concesiones y guarda permisos existentes sin ampliación. Selector de
cuentas e invitación examinados sin enviar; activación elimina fragmento de URL.
Inglés/móvil320 página305/dialog304px, Escape devuelve foco; consola sin errores.
Captura permisos-docentes-2-19.png inspeccionada. Advertencia previa Next de eager
del logo pendiente; no todos los dispositivos/lectores de pantalla verificados.
Una captura inicial mostró carga pendiente; se reemplazó tras completar consulta.
HMR cerró un diálogo al actualizar catálogo; estado reconsultado antes de continuar.

API temporal76024 cerrada con limpieza y web76993 Ctrl+C. Migración real aplicada1,
total13; conteos institución1/usuario1/área1, demás catálogos y acceso docente0;
bases temporales0. Desarrollo habitual87648 restaurado y disponibilidad comprobada.
Sin cambios .env, credenciales reales, configuración global ni volúmenes. Inventario
48 archivos y guía en [entrega15](deliveries/15-teaching-access.md). Revisar antes
de continuar a actividades, asignaciones por grupo o Studio.

Vista habitual abierta en pestaña21 y marcada entrega; sesión caducada redirige a
acceso con returnTo de organización, formulario visible y sin error. No se ingresó
la cuenta real. Inventario de48 rutas comprobado: todos los archivos existen.

## 2026-10-11 — Incremento16: anuncios (Apertura viva2.20)

Autorizado por «sigamos» tras acceso docente. Anuncios comunes al curso, texto
simple publicable, editable con versión y archivable sin borrar. Gestión propia
announcement:manage, independiente de presentación y de sectores. Migración14 no
añade capacidades a concesiones previas. withCourseAccess centraliza autorización
viva por objeto en la transacción; lectura solo publicados salvo gestores. Eventos
sin repetir mensajes, privilegios SQL/FKs limitados, sin matrícula/correo/archivos.
ADR0019 y anuncios/permisos documentan alcance y límites.

103 pruebas distintas correctas: anuncios10, teaching14, academics9, subjects7,
courses15, responsabilidades14, docentes9, identidad14, i18n4, navegación4 y
disponibilidad3 available. API/web tipos, API build y Next producción final correctos.
No repetir institution/organization/appearance. Primer chequeo web detectó helper
de fechas sin opciones y traducciones inglesas ausentes; corregidos con Intl locale
y catálogo equivalente. Un reemplazo inglés falló por texto distinto, corregido.
Navegador detectó etiqueta de áreas en acción Editar y retorno de foco antes de
reconsulta: corregidos y verificados. Backend diez pruebas pasaron al primer intento.

Revisión aislada localhost/API3009: docente publica, edita, archiva/restaura y
recarga; preview sin archivados/edición; cuenta solo consulta sin gestión ni
archivados. Admin guarda concesión existente sin ampliar y conserva capacidad.
Inglés, móvil320 página305/dialog304px, Escape/foco; consola sin errores. Captura
anuncios-2-20.png guardada e inspeccionada. Logo mantiene advertencia previa de eager.
No lectura de pantalla exhaustiva ni todos los dispositivos. Primer estado tras
abrir preview todavía mostraba curso; se esperó URL y contenido correcto antes
de comprobar exclusión. Sin publicar datos reales ni cambiar permisos de usuario real.

Temporales API62161 y web2530 cerradas con limpieza, bases temporales0. Migración
real aplicada1/total14; institución1/usuario1/área1 y demás catálogos/anuncios0.
Desarrollo normal96069 restaurado, disponibilidad comprobada. .env/credenciales/
global/volúmenes intactos. Inventario37 archivos y guía en
[entrega16](deliveries/16-course-announcements.md). Revisar antes de continuar.

Inventario37 rutas comprobado, todos existen. Comprobación final de pestaña
habitual21 rechazada por política automática del navegador: protocolo de URL
no permitido. No se intentó otra superficie o rodeo. Desarrollo y disponibilidad
ya comprobados; revisión de funcionalidad aislada completada previamente.

## 2026-10-11 · Incremento17: tareas y permiso independiente

Continuación autorizada después de anuncios. Tareas persistentes con título,
instrucciones, fecha de calendario opcional, draft/published/archived y versiones.
assignment:manage separada de presentación/anuncios; migración15 no amplía grants.
Autorización viva por curso reutilizada, eventos atómicos sin repetir instrucciones,
privilegios SQL/FKs institucionales. Lectura/preview solo publicadas, filtradas
antes de página20. Contenido común del curso; no matrícula, entregas o notas aún.
ADR0020 documenta calendario sin hora y decisiones necesarias antes de entregas.
Apertura viva2.21: mensajes compartidos, ChoiceField/controles/tokens actuales,
anclas de lectura y es/en. Aviso de Inicio actualizado al alcance real.

101 pruebas distintas correctas: assignments11, announcements10, teaching14,
courses15, responsibilities14, teachers9, identity14; fechas3, i18n4,
navegación4 y disponibilidad3. API/web tipos, API build y Next producción final
correctos. No repetidas academics/subjects/institution/organization/appearance.
Primera suite nueva10/11: prueba de persistencia esperaba una tarea antigua en la
primera página tras insertar44 registros. Corregida para recorrer páginas acotadas;
11/11 y conjunto87 de API correcto. Sin cambiar backend por esa suposición.

Revisión aislada API3009: docente crea borrador, fecha elegida con calendario
nativo conservada, publica, archiva y restaura; recarga conserva tarea/estado/día.
Preview excluye borradores/archivadas y gestión; cuenta de consulta solo publicadas
sin botones. Admin guarda concesión existente sin ampliar y revisa editor con
opción de tareas. Inglés mantiene contenido institucional; Escape retorna a Nueva
tarea. Móvil320 página305px, modal con desplazamiento y campos utilizables, inspección
visual. Sin lector de pantalla exhaustivo, teléfono físico o todos los navegadores.
La automatización fill mostró fecha pero no activó actualización de formulario;
calendario nativo sí guardó y persistió. Capturas/AX de navegación llegaron antes
de completarse lectura: se verificó DOM cargado antes de concluir. Captura
tareas-2-21.png guardada e inspeccionada. Sin errores de consola; advertencia previa
Next del logo LCP/eager sigue pendiente, fuera del alcance funcional.

API7425 cerrada con base temporal eliminada; web4765 cerrada. Migración real1,
total15. Institución1/usuario1/área1, cursos/cuentas docentes/grants/anuncios/tareas/
eventos de tareas0 y bases temporales0. Desarrollo normal97956 restaurado;
API/PostgreSQL available y disponibilidad3 correctas. .env, credenciales reales,
configuración global y volúmenes intactos. Ejemplos de captura son ficticios.
Apertura de Cursos solicitada al panel, respuesta queued; no afirmar que el usuario
ya está autenticado. [Entrega17](deliveries/17-course-assignments.md) reúne límites,
pruebas e inventario40 archivos. Revisar este incremento antes del siguiente.

## 2026-10-11 · Incremento18: estudiantes y matrícula real

Continuación autorizada después de tareas. StudentsModule, pertenencia student,
invitación a cuenta nueva, activación privada72h/consumo único/hash y matrícula
por curso. Student:read/manage solo administrador, sin ampliación docente o por área.
No vincular correo existente ni cambiar clave activa. Cuenta activada sin matrícula
entra con lista vacía. Cada curso/contenido exige relación viva, lectura publicada,
sin preview/edición/pares/directorio. Revalidación tras bloqueo, FKs/SQL limitado,
versiones y eventos atómicos sin nombres/correos/secretos. Suspender matrícula retira
ese curso; suspender cuenta elimina sesiones. Restaurar conserva matrículas y
requiere entrada nueva. Curso común a grupos, sin fingir separación; ADR0021 explica
ámbitos necesarios antes de entregas/notas/roster. Una institución, no multitenancy.

/aula separado de administración, tema/controles/Inicio/catálogo/lectura compartidos,
Apertura viva2.22 y es/en. Login resuelve destino seguro por rol. Directorio,
matrícula y activación institucionales; no CSS nuevo o cambios de Studio. Actualizados
avisos factuales de alcance y datos, sin inventar operador o cumplimiento legal.

99 pruebas distintas API correctas: estudiantes12, identidad14, cursos15,
teaching14, anuncios10, tareas11, responsabilidades14 y docentes9. Conjunto inicial98
incluía estudiantes11; después se agregó paginación de directorio/matrículas20 y12/12
pasó. Fechas3/i18n4/navegación5, tipos API/web, compilación API y Next producción final
correctos. No repetir institution/organization/appearance/subjects/academics.
Escritura inicial del test falló por cp1252 al contener Unicode; rehecha en UTF-8.
No se contó la versión incompleta como probada. Primeras pruebas funcionales pasaron.

Revisión aislada localhost/API3009: estudiante entra al aula y lee su curso publicado;
sin gestión/roster/borrador. Cuenta sin matrícula con estado vacío. Retorno al curso
tras login y redirección al aula al intentar administración. Inglés preserva datos;
320px página305 y formularios de invitación/matrícula utilizables. Escape devuelve
foco a Invitar estudiante; guardar matrícula existente sin ampliación conserva estado
tras recarga y devuelve foco a Revisar matrícula. Se corrigió etiqueta Tu nombre a
Nombre del estudiante y título duplicado de estado vacío. Sin errores de consola;
advertencias previas logo LCP/eager y Fast Refresh por edición de catálogos.
Captura aula-estudiante-2-22.png inspeccionada, pestaña25 cerrada y viewportrestaurado.
No crear credenciales o ampliar permisos por navegador: fixture y API de pruebas
preparan datos; UI inspeccionada y guardado de matrícula existente sin ampliar.
No teléfono físico, todos los navegadores o lector de pantalla exhaustivo.

Al cerrar revisión, sesiones de proceso8667/34071 ya no existían; puertos de API/web
no escuchaban y PostgreSQL5433 rechazaba conexión. Docker estaba cerrado. Arranque
falló por socket temporal userAnalyticsOtlpHttp.sock, mismo problema documentado.
Se verificaron rutas bajo C:/Users/Pc-s/AppData/Local/Docker; detenido Docker fallido,
run conservado como run.backup-auluniva-20261011-estudiantes y arranque relanzado.
Sin borrar volúmenes, cambiar WSL/configuración global/.env o credenciales reales.
Build final pasó; primer intento de migración no se aplicó porque PostgreSQL no
respondía. Recuperación completada: Docker recreó run, PostgreSQLhealthy y migración
aplicada1/total16. Base temporal restante identificada por UUID5d86731c-4068-408e-8e37-
e6915305cda5, código learning-students e institución revision-aislada; solo esa base
de esta revisión retirada. Temporales0. Institución1/usuario1/área1 y cursos/cuentas
estudiantil/invitaciones/matrículas/eventos/grants/cuentas docentes0. Desarrollo
normal2004 restaurado y API/PostgreSQL available. Disponibilidad3 con expectedavailable
pasadas: total114 pruebas distintas correctas. No solución permanente del socket.
Apertura de Estudiantes al panel queued, sin afirmar autenticación del usuario.
Inventario51 rutas comprobado, todos existen. .env/credenciales/volúmenes intactos.

[Entrega18](deliveries/18-students-and-enrollments.md), guía students.md e inventario
51 archivos. Revisar este incremento antes de comenzar otra función.

## 2026-10-11 · Incremento19: aula modular y unidades de aprendizaje

Responsable rechaza interfaz simple y aprueba secciones/unidades/composición real.
Contrato esquema1 centralizado en @auluniva/appearance/course-layout, separado de
contrato2 del tema. Cuatro módulos registrados, label/orden/enabled/list-cards.
CourseWorkspace editor/preview lectura/guardar/cancelar; CourseContent un módulo
activo, navegación accesible, primera sección visible como entrada. Datos y nombres
institucionales literales; es/en/tokens/controles/movimiento centralizados. Apertura
viva2.23. Ocultar sección no es ACL y configuración completa llega a lectores.

CourseStructureModule con course:structure explícito por curso, sin herencia de
presentación/anuncios/tareas ni ampliación de grants al migrar. Units UUID/texto/
estado/orden/versiones, borrador por defecto, publicados para lectura. Página20,
cursor con misma visibilidad y ámbito. Mover intercambia vecinas/versiona ambas
atómicamente. Bloqueo institucional/revalidación/FKs/SQL limitado/evento sin repetir
contenido/labels. Curso común; no grupos privados/vínculos a actividad/campos/CSS
ni notas/asistencia. ADR0022 y course-structure.md explican evolución y límites.

132 pruebas distintas correctas: API109 (estructura10, estudiantes12, identidad14,
cursos15, teaching14, anuncios10, tareas11, responsabilidades14, docentes9), contrato8
(3 nuevas), i18n4/navegación5/fechas3/disponibilidad3 expectedavailable. API/web tipos,
compilación API y Next producción final correctos. No institution/organization/
appearance API/subjects/academics repetidas. Sin revisión externa o promesa cero fallos.
Primer API build falló por dirección inferida string, corregida unión literal;
primer chequeo web por mensajes no añadidos todavía, completados es/en. Un patch
falló por delete/add sobre misma ruta, rehecho UTF-8. Revisión detectó todas ocultas,
paneles ARIA inexistentes, entrada que no seguía primera sección y reenvío tras
movimiento incierto: corregidos y revisados antes de entrega.

UI aislada localhost/API3009: renombra/ordena/oculta/lista/guarda/reload, luego tarjetas;
cancelación/preview vacío sin crash; crear borrador/publicar/mover/archivarunidad.
Student misma composición, solo2 publicadas, sin privadas/gestión. es/en nombres
intactos; Inicio/Fin/flechas y aria-controls válidos.320px página305/modalusable/Escape
retorna a Nueva unidad. Preview sticky corregido por scroll al editar controles
inferiores; móvil normal. Captura aula-configurable-2-23.png inspeccionada, pestaña5
cerrada y viewportrestaurado. Consola sin errores; aviso previo Next logo LCP/eager.
No lectores de pantalla exhaustivos/teléfono físico/todos los navegadores. Fixture
prepara concesiones; no ampliar permisos por UI ni afirmar grant nuevo guardado UI.

Procesos17427/23076 ya no existían al cerrar y Docker estaba detenido. Primera
migración falló sin aplicar por desconexión. Relanzado Docker, fallo recurrente de
socket userAnalyticsOtlpHttp.sock; rutas verificadas, run conservado en
run.backup-auluniva-20261011-aula-modular y Docker recrea run. PostgreSQLhealthy,
sin borrar volúmenes ni cambiar WSL/configuración global/.env/credenciales reales.
Base temporal restante identificada por UUID21fff7e3-57c2-4113-87bb-399825111604 y
learning-students/revision-aislada; solo esa base de revisión retirada. Migración
aplicada1/total17, temporales0, institución1/usuario1/área1 y cursos/composición/
unidades/eventos/grants/estudiantes/matrículas0. Desarrollo34766 restaurado,
API/PostgreSQL available, disponibilidad3 correctas. No reparación permanente del
fallo Docker. Apertura panel Cursos queued. [Entrega19](deliveries/19-modular-classroom.md)
e inventario50 archivos. Revisar este incremento antes de continuar.

## 2026-10-11 · Incremento20: tareas vinculadas a unidades

Responsable aprueba conectar tareas/unidades y revisar Moodle para detectar
faltantes. Consultadas fuentes oficiales de curso, availability, tareas, grupos,
roles, progreso, notas, campos y backup. Síntesis propia en moodle-reference.md,
sin copiar código/activos ni afirmar auditoría de Moodle o de una universidad.
Próximas entregas requieren definición de zona/fechas, instrucciones/intentos,
alcance de grupos y revisión privada antes de recibir trabajos reales.

Migración18: vínculo nullable con FK institución/curso/unidad, índice y UPDATE
limitado. Datos antiguos sin unidad, grants intactos. assignment:manage permite
elegir títulos/estados de unidades privadas, no contenido/edición de esas unidades.
course:structure no gestiona tareas. Publicación combinada en lista, filtro,
preview y cursor; misma elegibilidad antes de página20. PATCH omitido conserva
relación, null desvincula. Versiones/eventos atómicos/revalidación tras bloqueo
común. UUID/estados preservados, sin duplicación. ADR0023 y guía assignment-units.md.

CourseAssignments reutilizado dentro de unidad; una abierta, títulos anidados/IDs
locales. Crear hereda ubicación; selector colapsable/paginado con controles/radios
es/en/tokens/Preferencias. Revisión detectó hueco en grid al expandir y opciones
estrechas: columna al abrir y selector dos columnas/escritorio, una/móvil. No
nuevos presets, CSS arbitrario, código institucional, grupos privados o notas.
Apertura viva2.24. No dependencias nuevas.

84 pruebas distintas correctas: tareas25(14 nuevas), estructura10, estudiantes12,
teaching14, contrato8, i18n4, fechas3, navegación5 y disponibilidad3 expectedavailable.
Tipos API/web y compilación producción final completa correctos. No otras suites
repetidas; detalle en entrega20. Consultas iniciales a algunas rutas inexistentes
y una tabla de migraciones incorrecta fallaron solo en lectura; corregidas usando
rutas reales/schema_migrations. Un patch documental falló al verificar contexto,
rehecho antes de entrega. Primer arranque con variable/proxy rechazado por política;
arranque normal pasó usando configuración ya compilada; no eludir aprobación.

UI aislada localhost/API3009: trasladar, crear/publicar desde unidad/reload,
cancelar selección y estudiante matriculado sin tarea privada/borrador/acciones.
Selector320px documento305/modal304, sin IDs duplicados, Escape vuelve a edición
y aria-controls válidos. English conserva textos institucionales y fecha localizada.
Consola sin errores/avisos. Captura JPG2.24 guardada e inspeccionada; viewport/pestaña
temporal restaurados/cerrados. Paginación de más20 opciones probada por API, no UI.
No teléfono físico/lectores de pantalla exhaustivos/auditoría externa.

Fixture36517 cerrada con terminar; base temporal eliminada. Web temporal59283
detenida. Migración real aplicada1/total18, temporales0, cursos/tareas reales0.
Compilación final con proxy habitual; desarrollo96328 restaurado API3001/web3000,
base/API available y disponibilidad3 pasada. Sin cambiar .env, credenciales,
volúmenes o configuración global de Docker. Inventario29 fuentes/documentos y
captura externa en [entrega20](deliveries/20-assignments-in-units.md). Revisar antes
de iniciar el siguiente incremento.

## 2026-10-11 · Revisión20a: acceso con más presencia visual

Responsable muestra Chrome con login/barra lateral vacía y solicita recordar su
cuenta. Consulta de solo nombre/correo del administrador de instalación para
responder en conversación; no leer hash/contraseña o publicar cuenta en UI/docs.
No recuperar/restablecer ni adivinar contraseña. Navegadores tienen sesión propia.

InstitutionalShell access renderiza encabezado sin aside; navegación de trabajo
mantiene su política. Bienvenida AccessWelcome con arte CSS y símbolo SVG aprobado
por máscara/tokens, sin alterar geometría o inventar logo. Formulario conservado,
reconsulta ante error en login. Tipografía/catálogos/theme/motion/Preferences
compartidos. Cascada móvil anulaba padding de entrada durante primera revisión:
corregida especificidad del marco/título, sin modificar otros módulos.
Apertura viva2.25, ADR0008 actualizado, sin dependencias/migraciones nuevas.

26 regresiones existentes pasadas (identidad14/navegación5/i18n4/disponibilidad3),
tipos y compilación completa correctos. No otras suites ni tests nuevos de CSS.
Chrome:320px documento305/margen16, decorativo oculto, emailTab→password, destino
conservado en URL. English traduce nota; pausa animationName none, luego original
es/on restablecido. AX mostraba checkbox, pero DOM tenía button aria-pressed: dos
selecciones fallaron; inspección DOM y click correcto confirmaron pausa. No falló
la aplicación. Activación docente sin token centrada576px/sin aside, temporal
cerrada, viewport restaurado y pestaña real conservada. Captura JPG inspeccionada.

No introducir claves reales ni probar signin real/reset. Login/retorno real y
navegación autenticada por navegador quedan para responsable; suites verifican
sesión y destinos. Advertencia previa Next logoLCP continúa. No lector de pantalla
exhaustivo/teléfono físico/auditoría rendimiento o seguridad.
Desarrollo96328 detenido para compilar, nuevo90362 normal3000/3001 y API/baseavailable.
Sin .env, datos, claves, volumen o configuración global cambiados. Entrega/inventario
15 fuentes/documentos y captura externa en [20a](deliveries/20a-institutional-access.md).
Revisar este ajuste antes de continuar con nuevas funciones.

## 2026-10-11 · Restablecimiento local solicitado del administrador

Responsable solicita restablecer la clave de su cuenta inicial. Operación puntual,
sin añadir ruta/script de recuperación o almacenar clave en repositorio/documentos.
Desarrollo90362 detenido para impedir login antiguo en curso. Propietario SQL
limitado a host local; cuenta inicial activada y única pertenencia verificadas.
Nueva clave aleatoria192bits en memoria, hash scrypt con helper vigente; transacción
con bloqueo institucional, UPDATE del hash, revocación de1 sesión y limpieza
del contador solo de esa cuenta. Límites IP conservados. Comparación de pertenencia
antes/después igual, sin tocar datos académicos o permisos.

Verificación real con IdentityService: login nuevo/readSession reconoce usuario
y rol administrator; logout revoca sesión de comprobación. Sesiones del usuario0
al terminar. Sin mostrar hash/tokens o contraseña en archivos; clave comunicada
en conversación al solicitante. No recuperación general, caducidad especial,
cambio forzado o formulario de cambio de contraseña aún.
Un patch documental falló por contexto inexistente, rehecho como añadido al final.
Desarrollo7260 habitual3000/3001 restaurado, sin .env/volúmenes/configuración global
cambiados. Archivos modificados: security.md registra alcance/controles (Markdown),
este development-journal.md registra operación/resultados (Markdown). No nuevo
incremento académico. Probar entrando manualmente en /acceso con la nueva clave.

## 2026-10-11 · Revisión20b: continuidad visual y pestañas

Responsable aprueba login/pide estilo del conjunto, corregir pestañas y saber
cuánto falta para Studio. WorkspaceTabs común para planificación/aula, distinto de
ChoiceField de ajustes; IDs locales/ARIA/teclado/paneles inactivos vacíos. Monta
solo módulo activo, sin cambiar lectura/permisos. Referencia W3C APG consultada:
selección automática conserva comportamiento del aula; considerar manual si
latencia remota dificulta foco. Sin afirmar cumplimiento exhaustivo de WCAG.

ApertureArtwork comparte marca aprobada/superficies entre login/cabeceras/Inicio.
Header autorizado muestra institución; controles/tokens/sombras/estados comunes,
movimiento y Preferencias conservados. Tema persistente sin cambios; ninguna
fuente, color o preset nuevo. Retiradas reglas obsoletas de tabs/arte SVG anterior.
Apertura viva2.26, ADR0013 actualizado; studio-roadmap.md es propuesta, no inicio
automático ni Studio/CSS/roles/blocks libres implementados. Sin dependencias nuevas.

20 pruebas existentes correctas: contrato8/i18n4/navegación5/disponibilidad3.
Tipos y compilación completa API/Next correctos. Sin otras suites API repetidas.
Chrome propio autenticado: planificación/Inicio/asignaturas/cursos/estudiantes/
organización/apariencia, sin guardados o datos ficticios. Flechas/Inicio/Fin,
panel único/IDs únicos/controls válidos; modal/Escape devuelve foco. Preview verde,
Hanken/radios16px/arte y nav verdes; Cancelar restaura configuración original.
English Groups/Periods mantiene Ejemplo; pausa none/off y es/on restaurado.
320px documento305/arteoculto, sin desbordamiento. Captura inicialmente antigua
tras viewport; lectura AX/fresca confirmó móvil. Selector Nueva asignatura no
existía, DOM confirmó Crear asignatura; corregida revisión sin cambios de aplicación.
Inicio arte compartido208×143 visible. Captura JPG2.26 guardada e inspeccionada.

Catálogo de cursos vacío durante revisión: no curso con contenido/estudiante
real por UI; reutilización compilada y pruebas manuales pendientes al tenerlo.
No lector de pantalla exhaustivo/teléfono/todos navegadores/auditoría. Consola
revisada sin errores; aviso logoLCP previo permanece. Viewport/preferencias
restaurados, temporal cerrada y pestaña original conservada. Desarrollo7260
detenido para compilar,63652 normal3000/3001 restaurado; API/base available.
Sin .env, contraseñas, temas guardados, permisos, migraciones, volumen o ajustes
globales cambiados. Inventario20 fuentes/docs+captura en [entrega20b](deliveries/20b-lms-visual-foundation.md).
Revisar este ajuste antes de construir el primer Studio.

## 2026-10-13 · Incremento21: primera base de Studio

Responsable aprueba comenzar Studio tras explicación del modelo Moodle. Alcance
anunciado antes de escribir: acceso real como lienzo, cinco ajustes por familias,
borrador persistente, publicación/historial y recuperación. No ampliar dominio
académico, CSS o bloques antes de revisar. Apertura viva2.27, ADR0024.

Migración19 agrega drafts/revisions/draft_events con institution_id, contadores
independientes/base publicada. Semilla solo de la configuración vigente; historial
anterior completo no reconstruido. GET público conserva publicado; gestión privada
revalida sesión/rol tras bloqueo, incluida caducidad real. PATCH previo conserva
compatibilidad y registra revisión, dejando borrador con base obsoleta. Publicación
y vaciado/eventos/historial atómicos. Restaurar prepara local, luego mismo guardado/
publicación crea revisión nueva. Conflicto/red incierta bloquea hasta consulta.

LoginCard compartido por acceso y lienzo sin alterar signIn/returnTo; vista pública
con readOnly/sin name/inert, sin identidad o credenciales. StudioPreview verifica
origen/emisor/familia/settings; escritorio1100/móvil390 a escala con selección
alternativa de tamaño normal en panel. Cabecera/controles/tokens/Preferencias y es/en.
Pausa sincronizada entre hooks del mismo marco. Solo ruta pública preview admite
SAMEORIGIN/self; otros DENY/none. No frontera de aislamiento de código futuro.

Docker inicialmente apagado; primer test API cancelado por ECONNREFUSED5433.
Arranque encontró socket temporal inaccesible userAnalyticsOtlpHttp.sock. Procesos
de Docker detenidos y directorio run renombrado a copia fechada dentro de su
directorio verificado; reinicio correcto, PostgreSQL healthy. No borrar volumen,
reset de fábrica ni cambio global de configuración. Copia preservada.
Un intento de FOR SHARE en sesiones/pertenencias falló por privilegios SQL limitados;
retirado, conservando revalidación después del bloqueo y sin conceder UPDATE.
La prueba de revocación mientras espera comprueba rechazo. No garantía de
revocación a mitad de una operación ya revalidada.

Resultados finales58 casos correctos: contrato8, API de apariencia22 (9 nuevos),
identidad14, i18n4, navegación5, encuadre/preview2 y disponibilidad3. Tipos web/API y
compilación completa API/Next correctos. Test HTTP readonly ajustado a capitalización
SSR readOnly, no fallo del producto. No otras suites académicas repetidas.

Navegador IAB localhost con API/base temporal: login real mediante LoginCard,
preview verde sin cambiar marco; guardar/recargar mantiene borrador. Selección
desde lienzo enfoca panel. Publicaciones1/2, recuperación1→revisión3, descarte
preserva publicado. Dos editores: segundo recibe conflicto y mantiene texto,
Consultar estado carga borrador ajeno sin sobrescribirlo. es/en, nombres literales,
pause/off llega a iframe. Móvil390 y viewport320: documento305/scroll305, columna
única, radios reales, confirmación visible. Escape/cancel devuelve foco a Publicar.

Iframe inicialmente bloqueado por DENY; excepción puntual corregida y verificada
por HTTP. Opciones de familia originalmente heredaban flex; grid explícito evita
palabras apretadas. HMR cerró un diálogo durante ajuste de textos; un selector
posterior no existía. Después de resetear viewport se actuó sin nueva observación
y se abrió Organización accidentalmente; estado inspeccionado y editor reabierto.
No guardado de datos organizativos. Usar observación fresca tras resize/HMR.
Consola revisada sin errores; aviso Next logoLCP previo permanece. Captura JPG
externa guardada/inspeccionada; representa instalación ficticia de revisión.
Sin teléfono físico, lector de pantalla exhaustivo, todos navegadores o auditoría
completa de seguridad/rendimiento. El lienzo es a escala, no edición individual.

Fixture52127 cerrada antes de reiniciar compilado; fixture94326 cerrada al terminar,
ambas bases eliminadas. Web de revisión78517 detenida. Migración real aplicada1/
total19, comparación de todas las filas de institution_appearance antes/después
igual, borradores reales0. Temporales0. Build47377 correcto; desarrollo55881 normal
API3001/web3000 restaurado y readiness3 correcta con base available. Sin modificar
.env, credenciales reales, temas guardados, permisos o datos académicos.
Inventario32 archivos de repositorio + captura en entrega21. Revisar esta entrega
con el responsable antes de ampliar composición o CSS.

Acceso real abierto en IAB127.0.0.1 con returnTo de Apariencia, formulario listo
y pestaña marcada para el responsable; no se ingresaron credenciales reales.
La pestaña temporal cayó en una página data de error durante el reinicio; su cierre
y navegación fueron bloqueados por la política del navegador, sin intentar sortearla.
Permanece sin marca y su limpieza automática corresponde al navegador. El servicio
habitual está confirmado por HTTP; el bloqueo no afecta al acceso real abierto.

## 14 de octubre de 2026 — Incremento22: edición individual del acceso

El responsable pregunta por edición en tiempo real y luego autoriza continuar.
Alcance: bienvenida y tarjeta del acceso; textos es/en, tamaño/fuente/color por
título, selección desde lienzo y borrador/publicación/historial existentes.
Sin avanzar a bloques o CSS libre antes de revisar. Apertura viva2.28, ADR0025.

Contrato de tema2 conservado. Documento accessPage de versión1 con elementos,
idiomas y propiedades registrados. null hereda el catálogo original del idioma;
contenido institucional literal, sin traducción automática o interpretación HTML.
Validación exacta de claves, límites, controles, enumeraciones y contraste4.5
sin redondear sobre el fondo correspondiente. Color/fuente globales siguen siendo
independientes. Solo títulos reciben estilos individuales. Defaults congelados,
clonado explícito y adaptación de borradores/revisiones anteriores al leerlos.

Migración20 agrega access_page nullable y UPDATE limitado a esa columna.
Clientes de tema previos conservan la página publicada. Clientes de borrador
anteriores conservan el documento existente. Cambio global del fondo revalida el
contraste de la bienvenida. Publicación completa transaccional, mismos permisos,
sesión/origen, bloqueo institucional, versiones, auditoría y recuperación.
Recuperar una revisión antigua prepara valores heredados y crea una publicación
nueva si se confirma; no reescribe el historial. Contenido publicado es público.

AccessCopy compartido entre bienvenida, tarjeta, estado de consulta y lienzo.
Selección y controles con teclado, idiomas separados de la preferencia de interfaz,
panel de estilos plegable y restablecimiento individual de ambos idiomas. Marco
y login conservan sus campos/autenticación. React escapa el texto. Documentos
inválidos bloquean guardado/publicación y mantienen la última vista válida.
La versión inicial de esa retención mediante efecto pareció volver al lienzo
original con un color inválido; corregida mediante actualización sincronizada en
change y comprobada con un título local aún no guardado.

Resultado final68 casos: contrato13, API27, identidad14, i18n4, navegación5,
preview/HTTP2, disponibilidad3. Tipos web/API y build completo correctos.
Fixture API: fila histórica, borrador anterior creado antes de aplicar migración20,
comparación exacta del borrador conservado; persistencia tras reinicio, independencia
privado/público, claves/CSS/idiomas inválidos, contraste contextual, clientes
anteriores y recuperación. Suites académicas adicionales no repetidas.

Navegador IAB contra base temporal: bienvenida inglesa y española, título Hanken
verde grande y tarjeta Bricolage azul, inspección de estilos independientes. HTML
de prueba se mostró literal, sin img ejecutable. Guardar y publicarv1, acceso real
con ambos estilos; restablecer tarjeta preservó bienvenida, publicarv2; recuperarv1
y publicarv3 restauró ambos. Preferencias es/en y pausa sincronizada con iframe.
Móvil390 y viewport320: clientWidth305/scrollWidth305, columna única sin desbordar.
Escape devuelve foco a Publicar. Prueba de invalidación conservó título local.
Un selector de diálogo falló al cambiar su nombre Preferences a Preferencias tras
cambiar idioma; el cambio había sido correcto y se verificó con observación fresca.
Consola de errores vacía; aviso anterior logoLCP permanece. Captura JPG guardada.
Sin teléfono físico, auditoría WCAG/seguridad completa, todos los navegadores o
simulación del movimiento reducido del sistema.

Primer test API cancelado por ECONNREFUSED5433 con Docker apagado; contrato pasó.
Docker se recuperó deteniendo solo sus procesos y renombrando run a copia fechada
bajo LOCALAPPDATA/Docker tras verificar los destinos absolutos. Error de socket
temporal userAnalyticsOtlpHttp.sock; copia preservada. Sin borrar volumen, reset
de fábrica, cambio global o detener WSL completo. PostgreSQL healthy después.

Fixture70140 cerrada y base temporal eliminada; web65428 detenida. Pestañas de
revisión creadas en este turno cerradas antes del apagado; no se tocó la pestaña
antigua del responsable. Viewport restaurado, localhost en inglés y movimiento
activo. Migración habitual aplicada1/total20: todas las columnas originales del
tema, borradores y revisiones completas antes/después iguales. Bases temporales0.
Build61378 correcto. Desarrollo normal72521 API3001/web3000 restaurado; i18n,
navegación, previewHTTP y disponibilidad repetidos correctamente, base available.
Sin dependencias nuevas, edición .env, credenciales reales o datos académicos.

Inventario36 archivos de repositorio y captura en entrega22. Revisar con el
responsable antes de implementar la siguiente parte de Studio.

Acceso habitual127.0.0.1 abierto al terminar con returnTo de Apariencia; formulario
listo en español y pestaña marcada para revisión. No se ingresaron credenciales.
Una consulta manual final usó /health/ready sin prefijo y recibió404; corregida a
/api/v1/health/ready, confirmó PostgreSQL disponible. No hubo fallo del servicio.

## 14 de octubre de 2026 — Incremento23: alineación de títulos

Responsable autoriza continuar con algo pequeño. Se anuncia y entrega solo alineación
de títulos en bienvenida/tarjeta de entrada: start/center/end, opcional con start por
omisión histórica. No nuevas dependencias, SQL/migraciones, CSS libre, bloques o
permisos. Apertura viva 2.29 y extensión de ADR0025 documentan compatibilidad.
Normalización en memoria, sin reescribir snapshots. Una web/API anterior estricta
no lee align; el despliegue actual debe mantenerse conjunto. Render compartido
useAccessCopy aplica textAlign a los títulos; párrafos/campos/arte intactos. Cabecera
de tarjeta ocupa todo el ancho útil. Control ChoiceField compartido, es/en y teclado.

51 pruebas correctas: contrato15, API27, idiomas4, previewHTTP2, disponibilidad3.
Tipos web/API y build API correctos. Dos casos de contrato añadidos para adaptación
histórica inmutable e independencia/valores ajenos; API existente amplía persistencia,
publicación tras reinicio y rechazo de align no permitido. No build Next completo
ni otras suites académicas repetidas. No auditoría de seguridad/RTL/WCAG completa.

Revisión IAB localhost con fixture aislada86197/API3009 y web19954: bienvenida
center, tarjeta end; anchura de título de tarjeta408.2 igual a su contenedor.
Guardado/recarga conserva ambas; publicación1 y acceso real coinciden. Preferencias
es/en; flecha derecha cambia Centro→Final. Reset local de bienvenida vuelve a start
y conserva end de tarjeta; deshacer recupera center. Viewport320 documento305/scroll305
sin desbordamiento. Captura externa guardada/inspeccionada; errores de consola0,
aviso logoLCP previo permanece. Viewport y preferencias English/movimiento activo
restaurados; pestañas temporales cerradas antes de detener servicios.

El intento de detener fixture por stdin falló porque ese proceso tenía stdin cerrado.
Se verificó PID3680 por puerto3009 y línea identity-preview.mjs --localhost, se detuvo
solo esa API y se eliminó exclusivamente auluniva_test_380c5028daf0, con nombre exacto
y prefijo comprobados frente a base real; temporales0. Un intento inline Node falló
por comillas de PowerShell; consulta posterior por stdin funcionó sin mostrar secretos.
Web19954 detenida. Desarrollo habitual6068 restaurado API3001/web3000 y pruebas HTTP
correctas. No .env, contraseñas reales o configuración publicada habitual modificados.
Un parche documental con contexto erróneo no aplicó; corregido antes de la entrega.

Inventario15 archivos de repositorio y captura en entrega23. Esperar revisión antes
del siguiente incremento.

## 14 de octubre de 2026 — Incremento24: composición del acceso

El responsable pide continuar con un avance grande. Alcance anunciado: composición
del acceso, distribución, orden, visibilidad y bloques adicionales; no CSS o todo
el LMS. Apertura viva2.30, ADR0026, entrega24. Sin agentes delegados.

Registro compartido con layout columns/stacked, orden completo welcome/login,
cuatro partes originales con IDs inmutables y visible, cuatro textos adicionales
máximo con text-UUIDv4/es-en nullable/1200 caracteres. Título siempre visible,
formulario siempre presente; claves exactas, sin HTML/CSS/URL/estilos libres. Campo
composition opcional del esquema1; adaptación en memoria sin migración o backfill.
Web/API nuevas juntas; envío completo anterior sin composición prepara defaults.
Tema2, SQL/permisos y transacciones de borrador/publicación/revisiones intactos.

AccessLayout comparte orden DOM real en acceso/lienzo. Primer bloque h1, siguiente
h2, también durante consulta de sesión. AccessWelcome renderiza orden/visibilidad
y texto literal; LoginCard conserva campos/submit/autocomplete/returnTo. Panel usa
ChoiceField y ReorderList reutilizable con botones, Enter, foco/anuncios y drag
nativo complementario, solo del handle local. Tipos/idiomas/controles centralizados.
Añadir enfoca textarea; eliminar vuelve a Añadir. Panel más ancho, familias en dos
columnas y bienvenida plegable. Simplificar en móvil hace explícito el ocultado
de arte/nota heredado del diseño anterior. Reset de composición conserva textos y
estilos originales y elimina textos adicionales locales; reversible por Deshacer
o recuperación de revisión publicada. No autoridad académica por presentación.

64 pruebas finales correctas: contrato21, API29, i18n4, navegación5, previewHTTP2,
disponibilidad3. Tipos web/API y compilación completa final correctos. Seis casos
de contrato y dos de API añadidos. Primera ejecución API falló en aserción de evento
por fecha: recibió evento de versión anterior. La siguiente ejecución pasó; se
eliminó la suposición de última fecha y se selecciona evento por versión/único,
con suite completa posterior correcta. No cambio de auditoría del producto.
Un parche del catálogo inglés falló por cierre distinto; español había aplicado,
se completó inglés y sus parámetros pasaron. No se declararon pruebas completas
de otras suites académicas, todos navegadores o seguridad/accesibilidad exhaustivas.

IAB localhost con fixture26903/API3009 y web21701. Login temporal, composición
inicial, mover tarjeta antes con Enter: foco al handle/anuncio, DOM login/welcome,
h1/h2 correctos. Una columna, ocultar arte/intro, añadir textoen y moverlo hasta
posición2. Idiomaes estaba vacío sin fallback; HTML de prueba literal sin img,
luego texto real de revisión en ambos idiomas. Guardado/recarga conserva documento.
Arrastre real del handle hacia la segunda fila reordenó a welcome/login; Deshacer
volvió al borrador guardado. Publicación1 y acceso real idénticos; login exitoso
con returnTo de Apariencia. Añadir texto2 enfoca textarea, eliminarlo vuelve a
Añadir y conserva texto1. Móvil390: documento375/scroll375; arte y nota block al
apagar simplificación, none al activarla. Panel320:305/305, sin desbordamiento.
Reset/publicación2 y recuperar1/guardar/publicación3 restauran orden, texto y
visibilidad; diálogo cabe a320px. Viewport restaurado antes de nuevas acciones.

Captura final guardada/inspeccionada. Selector de movimiento con rol checkbox no
existía (control es switch); observación fresca y clic AX comprobó off en iframe.
Restaurados idioma English/movimiento activo. Errores de consola0, aviso previo
logoLCP permanece. Sin simulación de prefers-reduced-motion, teléfono físico,
arrastre táctil o lector de pantalla exhaustivo. Pestañas temporales cerradas.

Fixture con tty terminó por stdin correctamente y eliminó su base; temporales0.
Web21701 detenida, build completo final correcto. Desarrollo habitual82264
restaurado API3001/web3000. Primera readiness se lanzó durante compilación inicial
y falló ECONNREFUSED; tras Nest started, disponibilidad3 correcta, PostgreSQL
available. Sin dependencias/migraciones, .env, contraseñas o publicación habitual
modificadas. Inventario31 archivos de repositorio más captura en entrega24.
Revisar con el responsable antes de iniciar otro incremento.

## 15 de octubre de 2026 — Incremento25: estilo del acceso

Responsable autoriza continuar. Alcance anunciado: material, forma y espacios del
acceso, con vista real/borrador/publicación existentes; no siguiente etapa automática.
Apertura viva2.31, ADR0027. Sin agentes, dependencias, migraciones o nuevos grants.

Registro access-surface y surface opcional de AccessPage esquema1. Solid/glass,
inherit/square/rounded y padding/gap inherit/compact/generous. Claves/opciones
exactas; omisión histórica adapta a valores originales en memoria. Conserva
composición y tema2, snapshots y mismas transacciones/autoridad/versiones. Clientes
anteriores estrictos no leen campos nuevos; web/API nuevas juntas. Reset local
de superficie conserva textos/títulos/orden; no equivale a reset de toda apariencia.

AccessLayout comparte atributos y token confiable de opacidad entre publicado/lienzo.
CSS local para tarjeta/campos/botón, padding móvil acotado y separación; marca,
arte y marco administrativo intactos. Glass usa base blanca, tinte derivado,
blur18px y fallback blanco; reglas de transparencia reducida/forced-colors presentes.
Primera opacidad0.84 se revisó antes de entrega: asegurar lectura aun con negro detrás
requiere base0.94. Opacidad y floor #efefef se centralizan en contrato y se proyectan
juntos; validación4.5:1 sin redondeo del título sobre ese mínimo. Lectura de #666 y
controles blancos conservada. No opacidad/CSS libre. Todos los textos nuevos es/en.

70 casos finales correctos: contrato25, API31, i18n4, navegación5, previewHTTP2 y
disponibilidad3. Cuatro de contrato/dos API añadidos; tipos web/API y build completo
final correctos. Mantiene tests de permisos, CSRF, concurrencia, auditoría y
revocación. No otras suites académicas o auditoría exhaustiva repetidas.

Al comenzar servicios antiguos82264 ya no existían y Docker estaba apagado; prueba
API cancelada por ECONNREFUSED5433 (contrato25 sí pasó). Se inició Desktop oculto,
log detectó userAnalyticsOtlpHttp.sock inaccesible. Rutas absolutas Docker/run y copia
verificadas bajo el mismo padre, sin reparse point; se detuvieron solo procesos
Docker, se movió run a copia con GUID y se reinició oculto. Sin borrar volumen,
factory reset o cambiar configuración global. compose healthy; API31 correcta después.

Fixture35473/API3009 y web21999 aislados. IAB login temporal, Original28px; Recta0px
tarjeta y campos, teclado→Redondeada40/20. Amplio44px a1100 y51.2px en acceso normal,
compact gap. Color #767676 en cristal deshabilita guardar y mantiene grafito previo;
#155344 válido. Guardar, invertir orden en Composición, guardar/recargar/publicar1
conserva ambos. Acceso real con cristal y login/returnTo de Apariencia correctos.
Móvil320 acceso305/305; inputs225×51.6 e interior24px. Al cerrar esa pestaña, panel
había vuelto a ancho normal; se volvió a aplicar320 al panel para comprobar305/305.
Viewport reseteado antes de acciones posteriores. Reset estilo conserva login/welcome;
Undo recupera material/forma/espacios publicados. es/en verificados.

Se retiró una base decorativa del contenedor que en lienzo se extendía detrás del
botón de edición: el tinte quedó dentro del fondo de la tarjeta compartida. Ayuda
visible se acortó. Actualización de catálogos reinició la familia a Color; un intento
de clic Redondeada no encontró el control. Estado fresco, Estilo del acceso reabierto,
configuración publicada intacta. Tras centralizar opacidad, API completa repetida
correctamente y nueva pestaña comprobó rgba255/0.94, blur18/radio40. Captura final
guardada e inspeccionada. Consola errores0; aviso logoLCP previo permanece.
Pestañas temporales cerradas, idioma English/movimiento activo y viewport restaurados.
No teléfono físico/todos navegadores, simulación de preferencias de transparencia
o colores forzados, ni lector de pantalla completo. Reglas fallback implementadas,
no afirmar verificaciones de esos entornos. No animaciones nuevas automáticas.

Fixture terminó por stdin/tty y eliminó base; temporales0 confirmado. Web21999
detenida. Build final68938, desarrollo habitual68437 API3001/web3000 restaurado;
previewHTTP2 y disponibilidad3 correctas. No .env, contraseñas, datos académicos o
publicación habitual modificados. Inventario24 archivos de repositorio más captura
en entrega25. Esperar revisión del responsable antes de continuar.

## 16 de octubre de2026 · Incremento26: diseños transferibles

Tras la auditoría universitaria sin modificaciones y sus resúmenes, el responsable
elige explícitamente Retomar Auluniva Studio. Se añade Importar y exportar al
panel, sin alterar la arquitectura por la defensa. Formato JSON1 con tema y acceso
completos es/en, sin contexto institucional ni contadores de persistencia. Proyección
explícita al exportar; importación estricta antes de normalizar y aplicar al lienzo.
Guardar/publicar mantienen rutas, permisos y controles existentes. ADR0028.

Límite inicial64KiB ampliado a128KiB tras considerar todos los textos al máximo
y caracteres que JSON debe escapar. Cinco pruebas de contrato nuevas: roundtrip,
metadatos, versión/campos desconocidos, contraste/registros, UTF-8/BOM/herencia y
capacidad máxima. Una integración nueva comprueba borrador privado/publicación.
Archivo inválido/ilegible/grande no reemplaza el editor; lecturas obsoletas se
ignoran. Cancelar y aplicar devuelven foco a Elegir archivo después del render.
Sin dependencias, migraciones, permisos o endpoints nuevos. Estilo2.32.

76 casos correctos: compartido30/API32/i18n4/navegación5/previewHTTP2/disponibilidad3.
Tipos web/API correctos; build completo final posterior al cambio de foco/límite.
No se repiten suites académicas. IAB: rechazo de campos y tamaño, revisión sin
aplicar, aviso de reemplazo local, Cancelar conservando cambios, aplicar al lienzo,
descarga real revalidada, guardar/recargar/publicar y acceso publicado. Inglés y
título inglés importado; Enter/Cancelar devuelve foco. Móvil320:305/305, panel241,
nombre145. Captura guardada e inspeccionada; errores de consola0. Viewport e idioma
español restaurados; movimiento intacto. Sin prueba exhaustiva de navegadores,
lector de pantalla o teléfono físico. Deshacer no recupera ediciones locales
reemplazadas; permite exportarlas antes. No CSS avanzado ni firma del archivo.

Docker no arrancó por userAnalyticsOtlpHttp.sock temporal bloqueado. Se verificó
la ruta exacta LOCALAPPDATA/Docker/run, detuvieron solo procesos Docker y se
conservaron temporales en run-backup-cf1504e7d78d496f90f07ed2753cd619. Tras la
interrupción posterior de procesos, hizo falta repetir con copia6923d08fc69341ac9fe42567dae0b190.
Sin volúmenes borrados ni cambios globales. API temporal3009/web21999 y base de
prueba para el navegador; sesión cerrada por interfaz y pestañas cerradas. Las
sesiones de terminal dejaron de existir antes de su cierre normal: se identificó
auluniva_test_6df685a6cedd por código/título exclusivos, comprobó que no era la base
habitual y eliminó solo esa base. Temporales0. Para próximas pruebas usar localhost
en --web-origin para separar cookies de127.0.0.1; flag acepta solo HTTP loopback.

Desarrollo habitual67231 API3001/web3000 y PostgreSQL healthy restaurados. HTTP2+3
correctos al final. No .env, credenciales reales, datos académicos o publicación
habitual modificados. Inventario21 archivos de repositorio y recursos de prueba
en entrega26. Esperar revisión del responsable antes de la siguiente ampliación.

## 16 de octubre de2026 · Incremento27: historial local de edición

Tras terminar los textos de defensa, el responsable pide continuar. Se retoma
Studio con Deshacer/Rehacer por pasos para los ajustes existentes, importación,
defaults, composición y recuperación. Hasta50 estados JSON en memoria, sin alias
mutables. Texto/color del mismo campo agrupa cambios separados por hasta750ms;
otros campos/idiomas y acciones abren otro paso. Nueva edición tras Deshacer
descarta la rama futura. No-op no agrega paso y una acción cierra el grupo previo.

Guardar conserva pasos y admite normalización del servidor; publicar/descartar/
cargar restablecen la pila. Volver al borrador/publicado distingue el antiguo
restablecimiento general del paso a paso. Errores/contraste/versión y publicado
mantienen sus reglas. Configuración inválida recuperable; lienzo conserva última
válida. Atajos fuera de campos, sin interceptar nativos/IME/Alt/eventos atendidos.
Confirmación, ocupado y bloqueo desactivan los controles. es/en y estilo2.33.

52 casos correctos: historial8/compartido30/i18n4/navegación5/previewHTTP2/readiness3.
Tipos web/API y compilación completa correctos; build repetido tras ajustes finales
de no-op, ayuda y tooltips. Sin repetición de suites API/academia. La guía instalada
Next16 CLI confirma .next/dev separado del build; se mantuvo desarrollo activo.

No fue posible iniciar navegador: cua.getState falló al escribir kernel assets
con ruta no encontrada. js_reset y nuevo getState dieron el mismo error. Rutas de
workspace y TEMP existen; no se modificó configuración de Codex ni se recurrió a
otra automatización de interfaz. No hubo DOM/captura o prueba visual, móvil, foco,
atajos nativos o lector de pantalla en esta entrega. No dar por verificados esos
aspectos por pasar los tests del modelo; la revisión manual queda pendiente.

Sin dependencias, migraciones, permisos, API nueva, fixtures o bases temporales.
No .env, credenciales, datos académicos ni apariencia persistida modificados.
Historial solo memoria, nunca exportación/storage/servidor; no es una copia de
seguridad ni revierte publicaciones. Inventario18 archivos en entrega27. Esperar
revisión del responsable antes de la siguiente ampliación.

## 16 de octubre de 2026 · Exploración HTML del inicio personal

El responsable solicita una previa pequeña tras revisar visualmente el inicio de
su LMS UCB y compartir un dashboard con perfil lateral. Se crea únicamente
docs/mockups/inicio-personal.html: navegación, cursos, búsqueda, favoritos,
actividad, perfil y agenda ficticios. Conserva Apertura viva, fuentes y SVG
aprobados; HTML/CSS/JavaScript sin API, dependencias nuevas o datos personales
reales. Fuentes WOFF2 y SVG embebidos permiten abrir el archivo sin servidor ni
Internet; avisos SIL OFL completos incluidos. Textos es/en locales y fechas Intl.

Personalizar vista permite probar forma, panel personal y movimiento; cambios
efímeros, sin integrar ni publicar Studio. No representa nuevos reportes,
matrículas, entregas o permisos implementados. El progreso 7/10 es de ejemplo y
se identifica como tal. Abrir curso muestra un diálogo explicativo. Enlaces a
Agenda vuelven a mostrar el panel si estaba oculto. Sin animación automática
continua; entrada breve, preferencia local de movimiento y reduced-motion CSS.

Comprobación en navegador: búsqueda devuelve una tarjeta, favoritos filtra,
forma recta aplica radio 4px y ocultar panel retira su contenido; inglés traduce
pantalla y horas, diálogo abre/cierra. Revisión visual en escritorio y marcos
de 320/390px; navegación móvil ajustada a dos columnas. No teléfono físico,
lector de pantalla ni suite de integración: no cambia la aplicación real.
Se corrigió una colisión del id search entre icono/campo detectada en consola;
también se aislaron IDs de marca/arte. Verificación final y captura acompañan
la entrega. Servidor de revisión local 127.0.0.1:4180 solo para docs/mockups;
archivo auxiliar adaptable eliminado. No se cambió UCB, cuentas, tema o datos
académicos. Esperar revisión del mockup; siguiente incremento académico sigue
siendo integrantes por grupo, aún no iniciado.

## 16 de octubre de 2026 · Incremento28: inicio personal real

El responsable aprueba el mockup y pide integrarlo, tomando Moodle como referencia,
sin puntito decorativo ni frase de cabecera. La restricción se conserva en AGENTS
y Apertura viva2.34. Inicio compartido por permisos en /administracion y /aula:
saludo, cursos reales, búsqueda global literal, orden, favoritos, tarjetas/lista,
perfil, acciones y hasta5 próximas fechas publicadas. No se simula progreso ni
notas/asistencia. Overview reutiliza autorización transaccional de CoursesService;
filtra grants/matrículas y contexto antes de contar/paginar o leer fechas. Solo
contenedores publicados, sin instrucciones privadas. Favoritos locales por cuenta,
sin autoridad. Sin migraciones, permisos nuevos, dependencias o datos reales nuevos.

63 casos distintos correctos: cursos16/estudiantes13/docentes15/preferencias2/
i18n4/fechas3/navegación5/readiness3/previewHTTP2. Tipos y build final correctos.
Primeras suites paralelas:2 fallos en estudiantes, uno de bloqueo pg_locks global;
secuenciales43 correctos. Nuevo test docente final corrigió expectativa403: la
política conserva permiso de listado, y sin grants devuelve200 vacío. Cursos16 y
docentes15 finales correctos; sin cambios de política por ese ajuste de prueba.

Revisión aislada estudiante/admin, es/en, búsqueda, favoritos, vista persistida,
agenda independiente, ausencia de contenidos privados y cierre de ambas sesiones.
Consola0 errores, viewport320/390/1440, sin desbordamiento; un h1. Sin teléfono
físico o lector de pantalla. Capturas externas e inventario28 archivos en entrega28.
Fecha de tarea es orientativa, agenda desde hoy UTC; no calendario completo.
Pendientes explícitos en ADR0030: recientes/ocultos, filtros temporales, preferencias
sincronizadas, reportes y registro de bloques del inicio en Studio. Integrantes
por grupo sigue pendiente y no se inicia automáticamente.

Tras una actualización de sesión, los procesos habían terminado y Docker estaba
detenido; volvió a fallar por userAnalyticsOtlpHttp.sock. Se conservaron temporales
en run-backup-3becfa282bc046888de5d976bfb93d08 tras parar solo procesos Docker y
validar ambas rutas. Sin configuración global o volúmenes tocados. PostgreSQL
healthy recuperado. Base propia auluniva_test_6b0be3ccbc05 identificada por código
institucional y curso exclusivo, revalidada sin conexiones y eliminada; temporales0.
Desarrollo habitual61560 API3001/web3000 restaurado, HTTP3+2 correctos; inicio real
abierto con perfil/agenda, sin alertas ni frase prohibida. No credenciales, .env,
tema publicado, matrículas o datos académicos habituales modificados. Esperar
revisión del responsable antes de continuar.

## 16 de octubre de 2026 · Revisión28a: recuperar la expresión visual del inicio

El responsable señala que Todos/Favoritos perdió el relieve del mockup, Orden y
presentación se desborda y falta movimiento. Se revisaron la portada real, mockup,
estilo y página autenticada. El origen visual era ChoiceField con bordes de
formulario y un details que crecía dentro de la misma fila de filtros.

ChoiceField incorpora variante segmented reutilizable, manteniendo radios nativos,
teclado y foco. El inicio usa bandeja suave y selección blanca elevada. El panel
se traslada a una fila independiente: botón expandible, panel con aria-hidden/inert,
altura animada, columnas flexibles y una columna en móvil. Búsqueda unificada,
navegación activa cálida y composición de planos con marca SVG intacta.
Coreografía centralizada: entradas, respuesta al uso y flotación decorativa9s.
Sin nuevos controles de movimiento ni cambios de datos, API o permisos.

Tipos y compilación completos correctos.11 casos existentes correctos:
preferencias2/i18n4/readiness3/previewHTTP2; no se repiten suites API académicas
por ser ajuste de UI. Navegador: selección con flechas, abrir/cerrar con Enter,
panel cerrado altura0/inert/visibility hidden; selección con borde0 y sombra.
Anchos320/390/768/1024/1440: sin desbordamiento con panel abierto. En320 cliente305,
scroll305 y panel273/273; en1440 cliente1425/scroll1425. Inglés/español comprobados.
Movimiento on: personal-paper-drift9s running; off: animation none y transición0s.
Preferencias originales es/on restauradas. No se cambian favoritos o vista guardados.
Sin prueba de teléfono físico, lector de pantalla, emulación de reduced-motion
o hover de tarjetas reales: esta instalación no tiene cursos. Se conserva la
regla CSS del sistema y de pestaña oculta; no se afirma haberlas emulado aquí.

Una captura de página completa falló; la revisión visual usó capturas de viewport.
Sin bases temporales o cambios de Docker. Inventario y revisión en entrega28a;
esperar conformidad del responsable antes de otra ampliación.
Captura final inicio-estetica-2-35.jpg guardada fuera del repositorio e inspeccionada;
panel completamente abierto, sin transparencia intermedia. Viewport restaurado,
idioma es, movimiento on y filtro Todos conservados; inicio abierto para revisión.

## 2026-10-17 — incremento29: integrantes por grupo

Implementada pertenencia estudiantil explícita por grupo, con estado/versión,
FKs institucionales y evento atómico. Agregar no matricula; retirar/restaurar
conserva matrículas y contenido. Grupo y cuenta activos para incorporar/restaurar;
cuentas pendientes sí pueden organizarse. Lista administrativa con acceso al curso
proyectado por separado. Capacidades group:members:read/manage solo administrador,
revalidación tras bloqueo, contexto inmutable y SQL sin borrado/edición de eventos.

Integrantes abre dentro de Grupos y vuelve con foco. Selector estudiantil extraído
y compartido con matrículas, con IDs propios y búsqueda/páginas existentes. es/en,
tokens y movimiento compartidos, sin dependencias. Detectada pérdida de foco al
recargar tras guardar; corregida limpiando página/estado de carga antes de recargar,
y comprobada la vuelta al botón editado y a Agregar tras incorporar.

Pruebas ejecutadas: group-members9, academics9, students13, i18n4 y navegación5,
todas aprobadas (40). Incluyen CSRF, roles, UUID/forma estricta, referencias ajenas,
no matrícula implícita, acceso independiente, grupo compartido/sin curso,
activación pendiente, suspensión, concurrencia, paginación, rollback de evento,
privilegios, FKs, revocación esperando bloqueo y persistencia tras reiniciar.
Typecheck global y build global repetidos tras el último cambio: correctos.
Migración nueva aplicada a la instalación habitual:1, sin reescribir sus registros.

Navegador en institución temporal: lista con matriculado/sin matrícula/pendiente,
incorporación de Casey ficticio mediante búsqueda, retiro/restauración de Jamie,
Escape/cancelación y retorno al catálogo con foco. Español e inglés visibles,
conservando nombres institucionales. Anchos320/390/768/1024/1440: clientWidth y
scrollWidth iguales305/375/753/1009/1425. Diálogo390: ancho374/scroll374 dentro
del client375. Sin teléfono físico, lector de pantalla o nueva emulación de
reduced-motion; se reutilizan las reglas globales existentes.

Al retomar el17 los procesos locales y Docker estaban detenidos. Docker reprodujo
el fallo del socket temporal userAnalyticsOtlpHttp.sock confirmado en su log.
Se detuvieron solo Docker Desktop/backend y se movió su carpeta run a respaldo
run-backup-e99cb7850b184685a187cf70502ef51e tras verificar rutas absolutas dentro
de LocalAppData/Docker. Sin tocar volúmenes, datos o ajustes globales.
ADR0031 y entrega29 documentan la revisión; esperar pruebas del responsable.
Cierre del17: los procesos temporales terminaron antes de recibir su señal de
limpieza; se verificaron individualmente sus bases por institución revision-aislada
y UUID exclusivo del curso, con cero conexiones, y se eliminaron solo esas dos
fixtures (d610befe3301 y b79845b1431c). Temporales restantes:0. Un segundo arranque
reprodujo el mismo bloqueo temporal; respaldo run adicional
run-backup-e0d75707c0d64fce975b9b0a2b99e3c0, sin volúmenes o ajustes alterados.
Docker saludable y dev habitual restaurado en3000/3001. Captura guardada e
inspeccionada: .codex/outputs/auluniva/integrantes-grupo-29.jpg, con datos ficticios.
Viewport restaurado; revisión temporal cerrada e idioma es/on conservados.
Comprobación final: tres pruebas de readiness aprobadas (43 en total), API y proxy web con PostgreSQL disponible. db:migrate informa0 pendientes. Se dejó abierta la entrada de la instalación habitual con retorno a Planificación; solicita iniciar sesión.

## 2026-10-17 — revisión29a: integrantes con mejor composición

Apertura viva2.37. Filas compactas con iniciales decorativas, nombre/correo,
pertenencia y acceso separados mediante dl/dt/dd y estados breves es/en. Curso
vinculado con contexto propio; contador limitado explícitamente a la página.
El detalle muestra Integrantes como único h1 visible; la introducción completa
se conserva al volver al catálogo. Estado vacío y tarjeta de persona en edición.
No se cambia API, permisos, persistencia o matrículas; sin dependencias nuevas.

Composición centralizada en styles/group-members.css e importada una vez; retiradas
las reglas anteriores de workspace.css. Tokens de tema, controles y tipografías
existentes, container queries según ancho real del panel. Entradas/hover de filas
y diálogo compartidos; iniciales con transición180ms y giro leve al hover, bajo
Preferencias y prefers-reduced-motion. Sin animación automática nueva o puntitos.

Verificación: typecheck global y build global correctos tras el último ajuste;
i18n4 y navegación5 aprobadas. Navegador en institución aislada: lista con acceso
disponible, pendiente y sin matrícula; retirar/restaurar desde escritorio y móvil,
con foco devuelto al botón de Jamie. Grupo vacío sin curso revisado; incorporación
de Robin confirmada y foco devuelto a Agregar. Volver al catálogo devuelve foco al
grupo y recupera su encabezado. Un solo h1 visible en los cinco tamaños revisados.

Anchos320/390/768/1024/1440: client/scroll305/305,375/375,753/753,1009/1009,
1425/1425, sin filas con scrollWidth mayor que clientWidth. Edición móvil390
inspeccionada visualmente. Inglés y español visibles, nombres institucionales
conservados. Movimiento off: avatar transition0s y row animation none; on restaurado,
transición0.18s. Sin teléfono físico, lector de pantalla o emulación nueva del
ajuste de movimiento reducido del sistema; sus reglas globales se conservan.

Captura integrantes-29a.jpg guardada en C:/Users/Pc-s/.codex/outputs/auluniva e
inspeccionada, con tres personas ficticias. Idioma es/on y viewport restaurados,
pestaña temporal cerrada. La fixture tenía stdin cerrado; se detuvieron únicamente
sus procesos verificados en3009/21999, y se eliminó su base ccf4ee6d6b99 tras
verificar institución revision-aislada, UUID exclusivo de curso y cero conexiones.
Temporales restantes0. Sin tocar datos de la instalación o Docker. Web habitual
restaurada en3000, API existente3001 conservada. Guía e inventario en entrega29a.
Esperar revisión del responsable antes de otra ampliación.
Cierre29a: tres pruebas de disponibilidad aprobadas;12 en total en esta revisión (i18n4, navegación5, readiness3). La aplicación responde en3000/3001. La política del navegador impidió recuperar la pestaña anterior por su URL interna; no se intentó sortear ese bloqueo. Se entrega enlace HTTP para abrirla manualmente.

## 2026-10-17 — incremento30: matrícula revisada desde Integrantes

Acción individual Matricular/Restaurar con persona, curso y efecto visibles antes de
confirmar. Identidad y pertenencia se conservan; matrícula existente se restaura
con el mismo id. Acción solo para administrador con group:enrollment:manage,
group:members:manage y student:manage, tanto en la ruta como en servicio según su
responsabilidad. Sesión revalidada tras bloqueo exclusivo y contexto scoped.
Contrato estricto con curso, versiones de grupo/pertenencia y referencia/versión
de matrícula o null explícito. Estado distinto al revisado devuelve409 sin upsert.

Persistencia de matrícula y student_events compartida por StudentsService y
GroupMembersService dentro de la transacción autorizada. source groupId/memberId
registra origen sin nombres/correos. Sin migración, dependencia o privilegio SQL
nuevo. Lectura añade group.version, accountActive y referencia mínima de matrícula.
Frontend conserva la revisión elegida y no cambia su destino durante la operación.
Refresco local se pausa con formulario abierto; shell mantiene sesión/foco/caducidad.
Conflicto/fallo incierto bloquea reintento hasta cerrar y consultar. Al desaparecer
Matricular, foco vuelve a Editar de la misma persona. es/en y Apertura viva2.38.

Pruebas finales: academics9, group-members16 (siete nuevas), students13 =38 API;
i18n4, navegación5 y disponibilidad3 =50 aprobadas. Typecheck/build globales
correctos tras el último ajuste. Las nuevas pruebas cubren CSRF, contrato estricto,
roles/servicio directo, referencias ajenas, curso inyectado, única matrícula en
curso compartido, pendiente sin activar, restauración con id estable, concurrencia,
versiones, inactividad, rollback de evento y revocación durante espera de bloqueo.
Primera ejecución: dos pruebas anteriores buscaban al integrante solo en la
primera página y fallaron aleatoriamente al paginar. Corregido el helper para
recorrer todas las páginas; suite completa posterior38/38, sin ampliar acceso.

Navegador con institución temporal: cancelar conserva Sin matrícula; confirmar
Taylor muestra Disponible y devuelve foco a su Editar. Suspender desde el curso y
restaurar desde móvil funciona. Robin pendiente puede matricularse sin activación;
la indicación final distingue Cuenta matriculada; activación pendiente, verificada
tras recarga completa del cliente de desarrollo. Revisión/aviso es/en visibles.
Anchos320/390/768/1024/1440: client/scroll305/305,375/375,753/753,1009/1009,
1425/1425; cero filas con desbordamiento. Diálogo320 client304/scroll304; captura
móvil390 inspeccionada. Sin teléfono físico o lector de pantalla. Conflictos,
revocación y concurrencia comprobados en API, no con dos navegadores humanos.

Captura matricula-grupo-30.jpg guardada e inspeccionada en
C:/Users/Pc-s/.codex/outputs/auluniva, con datos ficticios y la revisión previa a
confirmar. Viewport y es/on restaurados, pestaña temporal cerrada. Fixture con TTY
cerrada mediante terminar: base temporal eliminada por su propio proceso;
comprobación posterior temporales0. Web temporal detenida mediante su PID verificado.
Se reanudó dev habitual3000/3001 (la API anterior no estaba escuchando), PostgreSQL
saludable y tres pruebas de disponibilidad aprobadas. Sin tocar datos habituales,
volúmenes o configuración de Docker. ADR0032/entrega30 contienen contrato e inventario.
Esperar revisión y pruebas del responsable antes del siguiente incremento.

## 2026-10-17 — revisión30a: direcciones visuales y prohibiciones

El responsable aprueba explorar dos propuestas HTML y pide prohibir los patrones
visuales genéricos señalados. STYLE_NAME.md2.39 registra reglas prioritarias sobre
revisiones históricas contradictorias: sin iniciales decorativas/baldosas de iconos,
anidación de tarjetas por defecto o receta pastel/gris. Conserva foco, estados,
marca, movimiento reducido y la libertad institucional de Studio. Pantallas reales
anteriores quedan pendientes de adaptación; no se declaran corregidas.

Maqueta independiente en docs/mockups: Apertura editorial y Académica editorial,
mismas cuatro personas ficticias, búsqueda local, idioma y revisión nativa de
muestra. Catálogos tipados es/en existentes; SVG y fuentes locales ya instaladas.
Servidor explícito de revisión127.0.0.1:4180, sin API, DB, cookies o persistencia.
No dependencias nuevas o cambio del tema publicado. ADR0033 y entrega30a.

Cuatro pruebas i18n y typecheck global correctos; sintaxis JS comprobada. HTTP200
para HTML es/en sin claves pendientes y todos los assets;404 para archivos ajenos
y API,405 para POST. Navegador: cambio de propuestas/idioma, búsqueda1/0/4, diálogo,
foco inicial, Escape/retorno y radios mediante flecha. Ambas direcciones medidas
a320/390/768/1024/1440 sin overflow de página, filas o marco. Padding móvil del
lateral oscuro corregido; nueva inspección390. Diálogo320 de282px sin overflow.
Contrastes calculados sobre blanco15.62/6.54/5.50/6.66:1 para grafito/secundario/
cinabrio/acento alternativo. No certificación, lector de pantalla, teléfono físico,
zoom200% o nueva emulación de movimiento reducido. No build global; producción
solo recibe claves de idioma verificadas. Sin tests nuevos de la maqueta reversible.

Capturas propuesta-integrantes-apertura.jpg y propuesta-integrantes-academica.jpg
guardadas en .codex/outputs/auluniva e inspeccionadas. Viewport restaurado; pestaña
de comparación abierta en español con Apertura editorial. Servidor de revisión
queda ejecutándose; arranque manual documentado. Sin tocar cuentas/tema/DB/Docker.
Esperar elección y revisión antes de integrar cualquiera de las propuestas.

Cierre2026-10-19: al retomar, el servidor de revisión ya no estaba escuchando.
Se reinició únicamente preview-members.mjs en4180 y se abrió una nueva pestaña
con la comparativa renderizada y sus cuatro personas. Se conservó como entrega.
No se interpretó «continúa» como elección de propuesta ni se integró una al LMS.

## 2026-10-19 — revisión30b: primera integración editorial

Después de entregar30a el responsable indica «sigue». Se comunica como supuesto
usar Apertura editorial, la recomendada, solo en Integrantes; no elección expresa
entre alternativas ni renovación de todo el marco. Apertura viva2.40, ADR0033.
MemberIdentity comparte nombre/correo entre lista y formularios; sin iniciales,
baldosas, cápsulas o tarjetas individuales. Contexto de curso con contraste y
texto sencillo sin curso. Nuevo título de lista es/en; ayuda corregida sobre
matrícula. Movimiento común conserva entradas y diálogos, excluye hover elevado
de member-row. Tema/tokens, API, permisos y datos académicos no cambian.

Cuatro pruebas i18n, cinco de navegación y tres readiness =12 aprobadas. Tipos y
build globales correctos después de la última edición de los catálogos. UI aislada:
cancelar y confirmar matrícula de Taylor, resultado y foco; retirar/restaurar a
Jamie conservando acceso; nuevo grupo vacío/sin curso. es/en y Preferencias off
verificadas (row animation none), es/on restaurados. Un h1 visible, sin overflow
de página/filas/estados/acciones a320/390/768/1024/1440. Diálogo320:304/304.
Sin teléfono físico, lector de pantalla, zoom200%, tema alternativo manual o nueva
emulación de reduced-motion; no repetición de suites de dominio sin cambios API.

Docker estaba cerrado y falló al iniciar por userAnalyticsOtlpHttp.sock. Se
detuvieron Desktop/backend y se verificaron rutas absolutas antes de mover solo
LocalAppData/Docker/run al respaldo run-backup-f94bb0e8a3dc4aa385192dc45a028c64.
Desktop reiniciado y contenedor existente saludable. Sin tocar volúmenes, datos
o configuración global. Fixture con TTY terminó mediante terminar y eliminó su
base; consulta posterior temporales0. Web21999 detenida verificando su PID31640
y padre31824 con comando next dev del puerto. Viewport restaurado y pestaña de
revisión cerrada. Dev habitual3000/3001 reanudado; tres readiness aprobadas.

Captura integrantes-editorial-30b.jpg guardada e inspeccionada en .codex/outputs/auluniva.
Guía e inventario en entrega30b. Esperar revisión antes de ampliar a otras pantallas.

## 2026-10-19 — revisión30c: catálogo académico editorial

El responsable indica continuar. Periodos y grupos adopta filas abiertas, datos
relacionados en dl/dt/dd y acciones agrupadas; cabecera académica sin repetir arte.
workspace-records.css comparte filas y controles con Integrantes; retirados
duplicados y hover elevado. Formularios, pestañas, fechas Intl/UTC y permisos
conservados, sin cambios API/DB/tema. es/en y Apertura viva2.41, ADR0033/entrega30c.

Pruebas12 aprobadas: i18n4, navegación5, readiness3. Tipos/build globales correctos;
build web repetido tras retirar duplicados CSS finales. Navegador temporal:
periodo cancelado con texto alterado sin guardar y foco en Editar; periodo creado
sin fechas; grupo creado sin periodo/curso y nombre largo con árabe/chino. Nuevas
etiquetas es/en y fechas traducidas; contenido literal. Grupos/Periodos sin overflow
a320/390/768/1024/1440; nombre largo revisado a320. Flechas de pestañas correctas.
Integrantes conserva un h1 visible y no presenta avatares o desbordamiento a320;
cancelar matrícula y regresar al catálogo restauran foco. Movimiento off con
row animation none; es/on restaurados. Tras limpieza CSS final, filas transparentes
y borde de acción1px comprobados. Sin móvil físico/lector/zoom200%/tema alternativo
manual/paginación o nueva emulación reduced-motion; no se afirma soporte RTL.

Captura planificacion-editorial-30c.jpg guardada e inspeccionada en .codex/outputs/auluniva.
Fixture con TTY terminó por stdin y eliminó su base; temporales0. Web temporal21999
detenida verificando comando del padre; viewport restablecido y pestaña cerrada.
Web habitual3000 restaurada con API3001 existente, PostgreSQL saludable y readiness3
correctas. No cambios Docker, datos de la instalación o configuraciones globales.
Esperar revisión antes de ampliar a otra sección.

Cierre30c: lectura de la pestaña habitual bloqueada por política de protocolo
interno del navegador después del reinicio. Sin reintentos por otras superficies;
se entrega enlace HTTP manual. La comprobación HTTP de servicios sí pasó.

## 2026-10-19 — revisión30d: asignaturas editoriales

El responsable indica seguir. Asignaturas adopta filas abiertas y metadata
estado/actualización separada de identidad y descripción. Cortas visibles;
extensas en details nativo (umbral280), sin pérdida de texto. Fechas localizadas,
es/en y teclado. Clases de nombre/metadatos/pie generalizadas y reutilizadas por
AcademicPlanner, sin otra fuente, color, contrato, API o permisos. Apertura viva2.42.

Pruebas12 aprobadas: i18n4, navegación5 y readiness3. Tipos globales y build web
correctos. UI temporal vacía: creación con descripción breve, extensa590 y sin
descripción/nombre largo con chino; apertura mediante Enter y texto completo.
Edición cancelada con foco de regreso; inactivación guardada. es/en y fechas,
movimiento off con row animation none; es/on restaurados. Sin overflow de filas,
metadatos o texto abierto a320/390/768/1024/1440; nombre largo revisado a320.
Móvil390 inspeccionado. Periodo sin fechas creado a320 para comprobar estilos
generalizados: nombre/metadatos presentes y sin overflow. Sin teléfono físico,
lector, zoom200%, rol de lectura, paginación, tema alternativo o nueva emulación
reduced-motion. No nuevas pruebas que repliquen el diseño ni suites API sin cambios.

Captura asignaturas-editorial-30d.jpg guardada e inspeccionada en .codex/outputs/auluniva.
Fixture con TTY finalizó por stdin y borró su base; temporales0. Web21999 detenida
verificando PID y padre, viewport restaurado/pestaña cerrada. Web3000 habitual
restaurada con API3001 conservada, PostgreSQL disponible y readiness3 aprobadas.
Sin tocar Docker/datos/configuración global ni reintentar la pestaña interna
bloqueada anteriormente. Guía e inventario en entrega30d. Esperar revisión.

## 2026-10-19 — propuesta 30e: clase desde la vista estudiante

El responsable solicita continuar y ver una maqueta con contenido, imágenes y
actividades. HTML independiente de Comunicación visual, con lectura central,
índice y acompañamiento lateral. Dos fotografías NASA descargadas e inspeccionadas,
fichas/directrices consultadas y créditos conservados. No se atribuyen a Auluniva
ni se relicencian como originales GPL. Textos y docente ficticios; muestra es/en
manualmente escrita y fechas Intl/UTC. No contenido ficticio en la institución.

JavaScript de ampliación, práctica y borrador solo en memoria; guía TXT local.
Sin API, sesiones, persistencia o carga de archivos. Preferencias agrupa idioma
y movimiento; CSS respeta reduced-motion y solo usa entradas breves sin ciclos.
Servidor 4180 ampliado por allowlist y mensajes filtrados por maqueta. Mantiene
Integrantes y las fuentes existentes. No nuevas dependencias o cambios Docker.

Pruebas i18n4 y tipos globales aprobados; sintaxis de ambos módulos correcta.
HTTP es/en sin plantillas pendientes; fotos/CSS/JS/marca/fuentes200, TXT bilingüe
con descarga, Integrantes200, desconocida404, POST405 y HEAD200. HTML analizado:
IDs únicos, referencias existentes, un h1 e imágenes con alt. El servidor seguía
cargado con la versión previa; se verificó el comando de su PID y se reinició
solo tools/preview-members.mjs del puerto4180. Nuevo servidor queda activo.

CUA intentó abrir la URL solicitada y devolvió ERR_BLOCKED_BY_CLIENT. No se intentó
eludirlo ni probar por otra superficie. Sin captura ni revisión visual/interactiva;
no se afirman clics, foco, diálogos, móvil, contraste o emulación de movimiento.
Se entrega enlace HTTP e instrucciones para revisión en Chrome por el responsable.
No build de producción ni suites API repetidas para este mockup. Estado funcional
del LMS continúa en30; estilo2.43 documenta una propuesta, no tema publicado.
Guía e inventario: entrega30e. Esperar revisión antes de integrar o ampliar.

## 2026-10-19 — refinamiento 30f: personalidad de la clase

El responsable encuentra la maqueta seca/vacía, aunque valora que no parezca una
interfaz genérica de IA. Se conserva el contenido y se refina solo la maqueta:
apertura con introducción cinabrio y fotografía, mayor jerarquía Bricolage/Hanken,
acciones redondeadas, radios asimétricos y opciones de práctica delimitadas como
controles. Blanco y grafito siguen sosteniendo la lectura. Sin ornamentos nuevos,
otra fuente, avatares, datos ficticios en el LMS o cambios de permisos/Studio.

Nuevo enlace Comenzar la lectura es/en. Navegación e índice responden a posición
mediante aria-current, con scroll pasivo y actualización agrupada por frame;
separados de completar la lectura o responder la práctica. Estados temporales
con énfasis textual, conservando etiquetas. Movimiento opcional de entrada,
diálogo y respuesta al pasar sobre imagen, sin ciclos automáticos.

La pestaña que abrió el responsable se pudo leer. Pruebas manuales: enlace a
lectura, checkbox, práctica sin opción/incorrecta/correcta y reinicio; borrador
ficticio preparado, cierre con foco de regreso; imagen ampliada y Escape con
foco en su botón. Cambio es/en conserva literalmente la respuesta; fecha inglesa
y guía apuntando a en. Movimiento off produce animationName none. Recarga limpia
lectura, opciones, borrador y confirmaciones. Sin errores/warnings de consola.

Medidas en inglés a320/390/768/1024/1440 sin overflow horizontal; móvil390 en
español inspeccionado. A320 se vio un corte feo de communication: tamaño móvil
corregido y título inglés inspeccionado nuevamente. Diálogo de respuesta inglés
a320 revisado: sin overflow y Escape conserva foco. Navegación marca Actividades
y Tarea según la posición; viewport restaurado, es/on y sin diálogos al finalizar.
Capturas clase-estudiante-30f.jpg y clase-actividades-30f.jpg guardadas e inspeccionadas.

i18n4, tipos globales y sintaxis JS correctos; HTML es/en sin marcadores pendientes,
IDs únicos y anclas/etiquetas existentes. Contrastes calculados de colores base:
blanco/cinabrio5.11, grafito/blanco15.33 y secundario/blanco6.27; no auditoría completa.
Sin teléfono físico, lector, zoom200%, modo forzado de colores o nueva emulación
del movimiento reducido del sistema. No build/suites API por mockup independiente.
Servidor4180 reiniciado comprobando comando del proceso y queda activo. No tocar
servicios3000/3001, Docker o datos. Esperar revisión antes de integrar o ampliar.

## 2026-10-19 — incremento31: lectura real con Apertura editorial

El responsable autoriza integrar la dirección de la clase antes de entregas.
CourseDetail retira el icono de baldosa solo en lectura; CourseWorkspace distingue
readingLayout del preview de borrador. CourseContent conserva secciones registradas,
labels/orden/visibilidad y acceso publicado. WorkspaceTabs añade orientación
vertical opcional, horizontal por defecto; columna a la derecha desde72rem y
filas/rejilla en móvil. Explorar abre Unidades habilitada o primera alternativa,
sin destino falso y con foco al panel. Nuevos textos es/en, contenido literal.

classroom-reading.css comparte estilos entre estudiante matriculado y preview
administrativo; tokens de fuente/color/radios/densidad. Sin cambios API, esquema,
permisos, publicación, otro tema/Studio o dependencias. Sin fotos de muestra,
cuestionarios, borradores de entrega o notas ficticias. La maqueta sigue separada.

Pruebas15 correctas: i18n4, navegación5, fechas3 y disponibilidad3. Tipos globales
y build web final correctos. No nuevas pruebas que reflejen solamente CSS, ni
suites API sin cambios backend. API temporal con estudiante/estructura/tarea
vinculada; cuenta estudiante real de fixture y preview administrativa revisadas.
Unidades/anuncios/tareas publicadas, no borradores o tarea de unidad privada en
recorridos inspeccionados. Explorar con foco al panel, abrir/cerrar tarea de unidad,
teclas abajo en vertical y derecha/Inicio en horizontal. es/en con contenido
literal; movimiento off con animation none. No nuevas escrituras de alumnado real.

UI administrativa temporal: nombre Ruta de aprendizaje, anuncios ocultos y Lista
guardados y reflejados; solo presentación deja un tab y ningún Explorar. Finalmente
reactivadas secciones de fixture para captura. Editor conserva orientación
horizontal y controles existentes. Sin overflow a320/390/768/1024/1440 en inglés;
móvil390 español con tarea abierta e IDs únicos inspeccionado. Corregido el botón
Volver a consultar blanco sobre fondo claro del bloque oscuro. Sin errores de
consola; avisos preexistentes LCP/logo y recargas Fast Refresh. No se afirma prueba
de todos los temas, lector, teléfono, zoom200%, forced-colors, paginación extensa
o nueva emulación de movimiento reducido. No garantía global de seguridad.

Captura aula-real-31.jpg guardada e inspeccionada. Fixture terminada por stdin y
base eliminada por su proceso; temporales0. Web21999 detenida con comando/padre
verificados, viewport restaurado y pestaña cerrada. Compilación final con destino
normal; web3000 restaurada. API3001 no estaba escuchando al inicio y se inició
normalmente; readiness3 aprobadas con PostgreSQL available. Sin cambios .env,
Docker, volúmenes, credenciales o datos de la instalación habitual. Entrega31/ADR0034
y estilo2.45 documentados. Semestre UCB anotado como validación posterior.
Esperar revisión del responsable antes de iniciar entregas.

## 2026-10-21 — Incremento32: borrador privado y recibo real

Autorizado continuar tras la integración31; primer alcance escrito y persistente,
sin notas o archivos. Política open explícita conserva fechas de calendario
orientativas. Snapshot en guardado, versión de tarea/respuesta, final inmutable
por trigger, reloj PostgreSQL y evento atómico sin copiar respuesta. Reintentos
compatibles reutilizan recibo. Capacidad propia de estudiante resuelta con cuenta,
matrícula y publicación combinada; revisión docente explícita por curso, sin ampliar
grants anteriores. Administración no suplanta autor estudiantil.

Diálogo nativo en Tareas y tareas de unidades. Guardado manual, aviso de cambios,
confirmación de descarte, bloqueo tras conflicto/resultado incierto y consulta
explícita de lo guardado. Foco al texto después de guardar (ajustado con un frame
tras reactivar fieldset), al recibo tras enviar y al disparador al cerrar. Fondo
inmóvil solo con el diálogo de respuestas abierto. Tema institucional y movimiento
compartidos, texto literal y mensajes es/en. Nueva casilla de recepción en permisos;
se sustituyó Solo consultar por Consultar curso para no contradecir capacidades
independientes. Ayuda de matrícula actualizada para respuestas propias.

119 pruebas distintas aprobadas: API104 (submissions11, teaching15, courses16,
students13, assignments25, identity14, course-structure10), web12 (i18n4,
session-navigation5, assignment-dates3) y readiness3 available. Tipos globales,
API build y web build final correctos. Nuevo test temporal inicialmente comparaba
PostgreSQL con hora del host y falló por diferencia entre relojes: se corrigió a
bracket con lecturas antes/después del mismo PostgreSQL; lógica de aplicación sin
cambio. Prueba estudiantil inicialmente esperaba permisos viejos: se añadió el
permiso propio nuevo a la expectativa, conservando denegaciones y regresión13.
Nueva suite11 volvió a pasar tras fortalecer acceso read-only a otro curso.

UI aislada: borrador guardado/reabierto/recargado, cambios descartados y conservados
según acción, foco correcto; final con referencia86ac9632-1d93-466d-b186-f004289806c4,
misma hora/texto tras recargar. Revisor solo consulta+revisión puede leer recibo,
no editar tarea; snapshot visible. Casilla revisada desde administración sin guardar
cambios. Vista previa sin envíos o revisión. Inglés conserva contenido literal y
localiza fecha/zona; movimiento off da none. Sin overflow horizontal a320/390/768/
1024 en formulario y1280 por defecto inspeccionado; recibo320 y recepción390 también
medidos. Sin errores de consola observados, aviso LCP/logo previo permanece.
Capturas response-draft-32.jpg, response-receipt-32.jpg y responses-review-32.jpg
inspeccionadas. No prueba física/lector exhaustivo/zoom200%/forced-colors/todos los
temas o nueva emulación reduced-motion; paginación/errores/revocación extensos API,
no todos reproducidos por UI. Sin garantía global de seguridad.

Docker cerrado inicialmente; fallo por socket temporal userAnalyticsOtlpHttp.sock.
Recuperación local: detener solo procesos oficiales Docker Desktop/backend, verificar
rutas absolutas dentro de LocalAppData/Docker, mover run a respaldo
run-backup-8a856dae4e404c668af594042f401752 y reiniciar oficial. Sin volúmenes borrados,
configuraciones globales o .env modificados. PostgreSQL healthy. Migración de respuestas
aplicada:1, conservando datos normales. Fixture finalizada por stdin y0 bases de
prueba tras consulta; Next21999 detenido con proceso/padre verificados. Viewport
restaurado y pestaña cerrada. API3001/web3000 habituales reabiertos con pnpm dev;
readiness3 pasan. No nuevas cuentas/respuestas/grants ficticios en instalación real.

Privacidad y Términos actualizados con funciones y edición21oct; marco público aún
en español. No aceptación contractual o operador ficticio. Docs de arquitectura,
permisos, estudiantes, tareas, acceso docente, seguridad, roadmap y estilo2.46
actualizados; ADR0035, guía de respuestas y entrega32 con inventario. Futuras fechas
con hora, intentos/notas y medios necesitan incrementos revisados; Studio conserva
su evolución. Recrear el semestre UCB sigue siendo validación futura, no modelo fijo.
Esperar revisión del responsable antes de ampliar funciones.

## 2026-10-21 — Incremento33: devolución escrita publicada

Continuación autorizada de respuestas32, con alcance acotado a una devolución
escrita por entrega final. No notas, adjuntos, edición o segunda publicación.
submission_feedback separada de respuesta final, actor real, reloj PostgreSQL,
contexto con FK, trigger contra borradores/contexto ajeno y runtime SELECT/INSERT
sin UPDATE/DELETE. Publicación/evento atómicos, sin texto en evento. Reintento de
mismo autor/texto reutiliza fila; competencia o sustitución distinta recibe409.
No se altera body/version/hora/snapshot del recibo. Lectura propia agrega solo su
comentario; recepción carga feedback de la página elegible en una consulta conjunta.

submission:feedback explícita en administración y por grant docente, dependiente de
submission:review; validación API/SQL y comprobación por curso tras bloqueo común.
Migración no amplía concesiones docentes. UI casilla independiente, deshabilitada
sin revisión y desmarcada al retirarla. Autor no viene del payload. Comentar no
otorga gestión de tareas, notas o personas; preview no permite comentarios.

Mismo diálogo, campo en memoria sin autosave, cierre/Escape con protección de texto
pendiente y foco de campo/comentario. Cancelar descarta borrador local. Texto literal,
nombres es/en y fecha Intl con zona. Apertura viva2.47 conserva tokens y movimiento;
no tarjetas/avatares o una paleta nueva. Privacidad y Términos actualizados, sin
inventar operador, certificación, aceptación contractual o servicios nuevos.

90 pruebas distintas aprobadas: API75 (submissions17, teaching15, courses16,
identity14, students13), web12 (i18n4, session-navigation5, fechas3) y readiness3
available. Tipos globales, API build y web build final correctos. Seis casos nuevos
cubren permiso independiente/dependencia, campos extra/CSRF, contexto/final/trigger/
FK, rollback, concurrencia/idempotencia/actor/fecha, privilegios sin edición,
autoría propia, tarea archivada y revocación mientras espera/servicio directo.
Prueba de reinicio ampliada a conservar feedback. No cambió la suite estudiantil.
Primer intento cancelado por DB apagada; compilaciones iniciales detectaron mensajes
en inglés fuera del objeto y ref demasiado general. Corregidos antes de aprobar.
Recodificación involuntaria corregida a UTF-8 en los archivos afectados; texto
Unicode literal e inglés verificados con pruebas y navegador.

UI aislada: estudiante envía y ve ausencia inicial; docente abre campo con foco,
escribe/Escape/seguir conserva, descarta/cierra y reabre vacío. Publica comentario,
foco al resultado; recarga conserva. Estudiante lee mismo recibo06a57195-4923-4155-
93a9-37a316fa8a6e y devolución Morgan de prueba con fecha/texto. Inglés localiza
interfaz/fecha manteniendo comentario original; movimiento off da none. Administración
inspecciona permisos sin modificarlos; preview sin comentarios ni respuestas propias.
Editor/recibo sin overflow a320/390; editor390 y escritorio1280 inspeccionados.
Sin errores de consola observados; warning LCP/logo previo. No teléfono físico,
lector exhaustivo, zoom200%, todos los temas/forced-colors o nueva emulación de
reduced-motion; no todos los errores/paginación/revocación reproducidos por UI.
Capturas feedback-published-33.jpg y feedback-student-33.jpg guardadas e inspeccionadas.

Docker cerrado; inicio oficial falló por socket run/userAnalyticsOtlpHttp.sock.
Se verificaron rutas absolutas dentro de LocalAppData/Docker, detuvieron solo
Desktop/backend y movió run a run-backup-feedback-0acf8fbfaef64784bf3ebec5fd175d9f.
Reinicio oficial, PostgreSQL healthy, sin tocar volúmenes/configuración global/.env.
Una migración aplicada. Fixture cerrada por su proceso;0 bases temporales luego.
Next21999 detenido con proceso/padre verificados; viewport restaurado y pestaña
temporal cerrada. API3001/web3000 ausentes al restaurar, reiniciados con pnpm dev;
readiness3 correctas. Sin cuentas, respuestas, comentarios o permisos ficticios en
instalación habitual. Pestaña residual anterior de fixture en error interno quedó
sin inspeccionar por política del navegador; abierto nuevo acceso HTTP normal.

ADR0036, guía33 e inventario por archivo, arquitectura, permisos, dominio,
estudiantes, acceso docente, tareas, seguridad, roadmap, README y estilo actualizados.
Comentario actual es único y definitivo; futuras correcciones deben conservar
historia con revisión/retiro explícitos. Calificaciones necesitan entidad/permisos
propios; fechas con zona/horas e intentos siguen para próximos incrementos revisados.
Esperar revisión del responsable, sin continuar automáticamente.

## 2026-10-21 — Incremento34: recepción manual, revisión humana diferida

El responsable dice continuar y que las pruebas con él se harán después. Esta
instrucción difiere la revisión manual que pedían entregas anteriores; no implica
que esté realizada. Se mantienen comprobaciones automáticas e inspección interna.
Alcance acotado previo a cierres con hora/zona: cerrar/reabrir por tarea sin
publicar/despublicar o alterar evidencia, sin calificaciones o intentos nuevos.

course_assignments.accepting_responses booleano no nulo/default true. API acepta
booleano opcional; creación omitida abre, edición omitida conserva. assignment:manage
por curso permite editar con versión/evento atómico, sin nueva capacidad o grant.
Curso compartido implica estado común. SubmissionsService revalida recepción tras
bloqueo/contexto vivo y rechaza guardar/enviar borradores cerrados con409 específico.
Lectura propia, revisión final y feedback conservan sus políticas. Reintento compatible
de final recibido retorna recibo previo incluso cerrado, sin nueva fila/evento.
policy actual open/closed en GET; evidencia open anterior no se modifica al cerrar.

UI reutiliza checkbox y diálogo: aviso, borrador como texto o recibo, sin controles
de envío al cerrar. Página vieja conserva texto local al rechazo y pide copiar/
consultar. Reabrir conserva borrador y exige revisar/guardar versión actual, sin
volver editable lo final. Mensajes es/en y tokens existentes, sin hoja CSS nueva o
animación. Fecha sigue informativa, no cierre horario o cálculo de atrasos. Privacidad/
Términos describen conservación y recepción; sin operadores/compromisos inventados.

70 pruebas distintas aprobadas: API60 (submissions22, assignments/unidades25,
students13), web7 (i18n4, fechas3), readiness3 available. Tipos globales, API build y
web build final correctos. Cinco casos nuevos cubren booleanos/permisos, conservación,
idempotencia, creación cerrada/reapertura/versiones, cierre durante espera y rollback.
También feedback publicado con recepción cerrada y lectura estudiantil. Regresión
inicial1/25 falló por lista de contrato anterior: se añadió el campo declarado a la
lista estricta, conservando controles de privacidad; después25/25 correctas. Corregida
cadena de error española mal codificada existente en SubmissionsService.

Navegador aislado --response-closed: estudiante consulta borrador preparado y aviso,
sin guardar/enviar; inglés conserva texto. Sin overflow a320, móvil y escritorio1280
inspeccionados. Administración ve casilla desmarcada y tarea Publicada, marca y guarda;
reapertura confirmada. Estudiante reentra y obtiene editor con mismo texto, foco,
aviso de condiciones y enviar deshabilitado hasta guardar versión vigente. No errores
de consola observados. Sin teléfono físico/lector exhaustivo/zoom200%/forced-colors/
todos los temas o nueva emulación reduced-motion; no auditoría completa de seguridad.
Captura response-closed-34.jpg guardada e inspeccionada, solo datos ficticios.

Migración aplicada:1, recepción previa abierta y datos conservados. No cambios Docker,
volúmenes, configuración global, .env, claves o grants. Fixture terminada y0 bases de
prueba restantes; Next21999 detenido con PID/padre verificados; viewport restaurado y
pestaña cerrada. API3001 conservada, web3000 restaurada; readiness3 correctas. Pestaña
normal anterior en error interno no pudo recargarse por política del navegador;
se abrió acceso HTTP normal nuevo sin inspeccionar el recurso interno bloqueado.
No cuentas/respuestas de prueba en instalación habitual.

README, arquitectura, dominio, permisos, acceso docente, estudiantes, tareas, seguridad,
roadmap y estilo2.48 actualizados. ADR0037 y guía34 con inventario de28 archivos. Sin
siguiente etapa iniciada automáticamente; revisión manual queda diferida según petición
del responsable. Próximos horarios, excepciones, notas e intentos requieren alcance
propio sin reescribir evidencia ni inventar horas para fechas anteriores.

## 27 de octubre de2026 · Incremento35: plazos optativos reales

Autorización «dale, metele» para fecha/hora/zona y atrasos. Revisión manual del
responsable diferida según petición anterior; no sustituida por validación interna.
Horario NULL preserva fechas antiguas sin medianoche/zonas inferidas. Contrato
común @auluniva/scheduling con Temporal0.5.1/JSBI4.3.2 y avisos preservados. DST
inexistente se rechaza y ambiguo exige ocurrencia. API con contexto/permisos/vigencia,
versiones y eventos; SQL usa clock_timestamp único para admisión y recibo. Captura
plazos/estado originales, conservando evidencia e idempotencia tras cierre.

Editor progresivo, zona buscable, resumen posterior al contenido, recibo/agenda
localizados y estado visual monotónico desde servidor. Cierre en vivo mantiene
texto pendiente para copiar. Apertura viva2.49, sin nuevos patrones decorativos,
permisos, notas, intentos o extensiones personales. ADR0038 y entrega35 con52 archivos.

135 pruebas distintas aprobadas, tipos y compilaciones correctos. Horarios5,
web14, API113, readiness3. Fallos iniciales resueltos: estadísticas de bloqueo
cacheadas, espera de test mayor que el timeout de producción y directiva use client
precedida por import. No se ampliaron timeouts. Caso final cruza cutoff esperando
bloqueo y rechaza sin mutación. Navegador: gap/overlap y elección persistida,
selector Escape/foco, envío tardío y recibo, cierre en vivo con texto preservado,
es/en y recibo sin overflow320/390. No toda la batería histórica o auditoría total.

Build detectó avisos de dependencias. Se verificaron con audit y aplicaron parches
Next16.4.1, body-parser2.4.0 y multer2.5.0. Auditoría producción final: cero avisos
conocidos según registro del día, sin silenciarlos; no garantía general. pnpm y
configuraciones globales conservados. Avisos de Temporal/JSBI copiados literalmente.

Docker Desktop requirió recuperación local de su carpeta run por socket obsoleto;
se verificaron rutas dentro de AppData/Local/Docker y se movió a copia recuperable,
sin borrar volúmenes, cambiar configuración global o tocar contenedores de otros
proyectos. PostgreSQL Auluniva iniciado. Migración nueva aplicada sin sembrar datos
de prueba. Fixture terminada y0 bases temporales restantes; servidor21999 cerrado
con proceso/padre verificados. Web3000/API3001 iniciados, readiness available3.
No cambios de .env, contraseñas reales, grants existentes o datos personales.

Revisión humana y pruebas del responsable siguen pendientes. No se inicia otro
incremento automáticamente. Guía35 registra cómo probarlo después y límites reales.

## 30 de octubre de2026 · Cierre de la entrega35

El responsable pide «sigamos» tras la interrupción. Se termina la verificación
pendiente de35. Corregida preferencia de schedule null del GET propio sobre el
horario viejo de la lista. Reproducido con lista estudiantil abierta en estado
cerrado, retiro del horario desde API administradora ficticia, apertura del diálogo
y guardado estudiantil correcto. La autorización de servidor permanece intacta.

59 pruebas repetidas correctas (plazos5, i18n4, calendario3, identidad14,
respuestas30, disponibilidad3), tipos y build. Primer readiness prematuro falló
con ECONNREFUSED mientras Nest arrancaba; se esperó su inicio y las tres pasaron.
135 sigue siendo el conjunto histórico de35, no otra batería completa ejecutada hoy.
qs6.16.0 presentó un aviso moderado: verificado aviso oficial, override6.16.1 y
lock actualizado; audit producción posterior sin avisos conocidos al momento.
Identidad/respuestas se repitieron después del parche. Sin silencios o garantías
absolutas. Migraciones pendientes0; configuración y cuentas reales conservadas.

Docker Desktop volvió a fallar por userAnalyticsOtlpHttp.sock obsoleto. Recuperación
local con ruta verificada y carpeta run movida a copia recuperable, sin volúmenes
borrados o configuración global modificada. Base auluniva_test_07d13eaf6668 de
revisión interrumpida verificada (institución revision-aislada, cuentas ficticias,
sin conexiones activas) antes de retirarla. Nueva fixture detenida limpiamente;
servidor21999 retirado con proceso/padre comprobados. Web3000/API3001 restaurados.
Captura externa del recibo ficticio conservada con fecha30; viewport restaurado.

Archivos de esta revisión: package.json (JSON/pnpm, override qs); pnpm-lock.yaml
(YAML/pnpm, versión corregida); assignment-responses.tsx (React/TypeScript,
configuración reciente autoritativa); README.md (Markdown, estado actual);
security.md (Markdown, parche y validación); deliveries/35-assignment-schedules.md
(Markdown, guía/resultados/inventario); este diario (Markdown, continuidad).
No nueva etapa iniciada automáticamente ni revisión manual del responsable asumida.

## 20 de noviembre de 2026 · Incremento36: calificar una entrega

El responsable autorizó implementar el primer recorrido de evaluación tras la comparación
con Moodle y pidió abrir Auluniva en VS Code y Chrome. Nota inicial de 0 a 100 con dos
decimales, permisos explícitos por curso y correcciones conservadas como nuevas revisiones.
La interfaz añade el formulario en Entregas recibidas y muestra la nota vigente en el recibo.
Apertura viva2.50, español e inglés. Definición y límites en ADR0039.

Se aplicó una migración en la instalación habitual. La batería ejecutada cubrió respuestas
32, acceso docente15, cursos16, tareas/unidades25, i18n4 y disponibilidad3. Compilación y
verificación de tipos correctas. Se corrigió una prueba que reutilizaba una entrega ya
enviada como borrador y se redujo la espera de la prueba de cierre sin alterar los límites
de producción. Se verificó actualización de nota, cero válido, aislamiento, conservación de
la evidencia, versiones concurrentes y revocación de permiso. La auditoría de producción
señaló siete avisos moderados en Next16.4.1. Se actualizó a16.4.6 con lock revisado y la nueva
auditoría no reportó avisos conocidos ese día.

La página habitual devolvió HTTP 200. VS Code mostró la carpeta Auluniva. Se abrió la
ventana nativa de Chrome y el control se detuvo al no poder verificar su URL. La comprobación
visual del formulario quedó pendiente, y se cerró la base aislada preparada para esa revisión.
No se comenzó otra etapa. Guía, alcance e inventario por archivo en entrega36.

## 26 de noviembre de 2026: ronda 0 en preparación

Rama ronda0/base. Configuraciones ignoradas copiadas desde la instalación original,
API 3101, web 3100 y URLs de PostgreSQL apuntando a auluniva_gpt. La aplicación
original en 3000/3001 no se detuvo. Proveedor compartido de sesión, consumidores
propios migrados, catálogo por zonas, contratos de notas/agenda y corrección de
patrón HTML preparados. Se diagnosticó desbordamiento decorativo a 800 px en la
portada original; ajuste de altura pendiente de verificar en el clon.

32 pruebas web aprobadas y comprobación directa de tipos de web/API correcta.
35 pruebas compartidas de appearance/scheduling también aprobaron; una primera
ejecución conjunta desde la raíz falló por el cwd de una prueba web, corregido
al ejecutar la suite web desde apps/web. Integración PostgreSQL cancelada en
preparación por EACCES a 127.0.0.1:5433, sin ejecutar sus 35 casos.

Persisten bloqueos de Git index.lock, Docker y red. La autorización del responsable
está registrada; el perfil técnico sigue rechazando esos accesos. pnpm install
no completó; se recuperaron copias físicas locales de dependencias para comprobar
tipos y pruebas. Nueva configuración de ESLint/Prettier pendiente de instalación
y lock. No se ejecutó lint ni el reformateo global; no hay commits nuevos. Web3100
arrancó, pero Chrome y el navegador integrado no pudieron acceder.

Detalle, guía e inventario en deliveries/37-base-tecnica.md. Solicitud escrita de
integración del shell reservada para Claude/Gemini. Ronda0 no cerrada; no se
inició ronda1 ni se hizo merge o push.


## 27 de noviembre de 2026: ronda 1, bloque de entregas

Nachus integró main y creó ronda1/aula. Se resolvieron 12 conflictos de formato
comparando ambas versiones con Prettier; el contenido normalizado coincidía.
Base resultante b753c88. Parser actualizado por Nachus a 8.74.0 y lock actualizado.

Autoguardado con versiones, confirmación de envío, recuperación de borrador,
recibo sin UUID y tabla docente con cuatro estados, búsqueda y corrección J/K/N.
AssignmentResponses se dividió en componentes y hooks de menos de 250 líneas.
La tabla conserva finales históricos y no proyecta borradores. Dos endpoints
reutilizan autorización transaccional por curso; sin migraciones ni permisos nuevos.

pnpm lint/typecheck correctos, API compilada, 46 pruebas web y 2 validaciones de
roster aprobadas. Tres casos de integración añadidos pero pendientes de ejecución
fuera del sandbox. La prueba CSS de Apertura se ajustó para ambas comillas tras
el formato global. Chrome no encontró servidor en 3100 al intentar la revisión.
Guía, comandos, inventario y pendientes en deliveries/38-aula.md. Sin commit del
bloque desde el asistente; no se da por terminada la ronda 1.

## 27 de noviembre de 2026 · Ronda 2, bloque A: administración (Claude)

Clon `Auluniva-claude`, rama `ronda2/admin`, web 3300, API 3301 y base aislada
`auluniva_claude` (script `db:prepare:claude`, sin tocar `auluniva`). La aplicación
original en 3000/3001 no se detuvo. Se integró main con el trabajo de ChatGPT y
Gemini; su migración `1796000100000` es anterior a quizzes y `checkOrder` la rechaza:
se aplicó una vez sin comprobar orden en la base aislada y se avisó al orquestador.

Hecho: docentes sin área con invitación directa y plantillas de permisos; CSV de
estudiantes y docentes con vista previa y errores por fila; matrícula masiva;
cursos con asignatura y periodo y filtro; importación del plan de estudios; inicio
de administración con datos reales; mensajes junto a la acción; cabeceras de dos
tonos. Corregido el rechazo de `quiz:*` en el cliente web, que rompía Cursos e Inicio.

Pruebas: API admin 7/7, teaching+courses 31/31, students/subjects/teachers/academics
sin fallos; web 79/79; typecheck y lint correctos. Revisión en Chrome (escritorio) y
Chrome headless a 375 px. Inglés no revisado en navegador. Detalle en entrega 43.

## 27 de noviembre de 2026 · Ronda 2, bloque B: editor enriquecido (Claude)

Se partió del editor que ChatGPT dejó en main (Tiptap, `content_format`,
`sanitize-html` con lista blanca). Sin migración nueva. Añadidos: cursiva, imagen
sin reemplazar la selección, editor vacío sin salto inicial, listas visibles,
resaltado automático y limpieza también al leer en la API. Nuevas pruebas XSS
(incluida inyección directa en PostgreSQL). Cinco pruebas de main que ya fallaban
(cookie del lector y clave `format`) se corrigieron. API 34/34 en anuncios, tareas
y estructura; editor 7/7 API y 4/4 web. La vista del estudiante muestra HTML literal
en el resumen de unidades: corrección propuesta a Gemini en la entrega 43.

## 27 de noviembre de 2026 · Ajustes tras la integración (Claude)

Con permiso del orquestador: «Docentes» en el menú, contenido de unidades sanitizado
en la vista del estudiante y paginación genérica en el aula. Web 83/83. Suites de
main files/gradebook/forums/notifications/quizzes 24/24; usan dobles, no PostgreSQL,
por lo que se añadió una lectura por API contra `auluniva_claude` sin errores.
Pendiente: título de pestaña de Docentes en el shell. Detalle en entrega 43.

## 27 de noviembre de 2026 · Integración con PostgreSQL real (Claude)

Título de pestaña de Docentes corregido con permiso. Nueva `pnpm test:integration`
sobre base temporal `auluniva_test_*`: 9 correctas, 1 fallo y 1 todo. El fallo es
real: calificar un ensayo devuelve 503 (PostgreSQL 42P08 en `gradeEssay`), invisible
para las pruebas con dobles. El todo: «Mis notas» muestra puntajes ocultos por la
política del cuestionario. Sin cambios en zonas de Gemini. El seed ya crea foros.
Sin bases ni carpetas temporales restantes. Detalle en entrega 43.

Tras integrar `origin/main` (`ce7701d`): el puntaje oculto en «Mis notas» ya está
corregido en main y la prueba pasó a ser normal. Integración 10/11; sigue el fallo
al calificar ensayos.

## 27 de noviembre de 2026 · Contraseñas y recuperación de acceso (Claude)

`/cuenta` para cambiar la contraseña y «Restablecer acceso» en Estudiantes y
Docentes. Migración 1796200200000. `test:passwords` 8/8 y 6/6. Integración sigue en
10/11 por el ensayo (503) y `swagger-http` falla por una carrera de arranque ajena a
esta entrega. Pendiente de permiso: ensayo en cuestionarios y título de `/cuenta`
en el shell. Detalle en entrega 46.

## 27 de noviembre de 2026 · Ensayos, proxy y recuperación (Claude)

Corregido el 503 al calificar ensayos (integración 11/11), título de `/cuenta` y
carrera de `swagger-http`. Nuevos `TRUST_PROXY` y `pnpm admin:reset-password`.
PostgreSQL 306/306 y `test:unit` correcto. Sin verificar con Caddy real ni con
`docker compose run`. El menú móvil queda para Gemini.
## 27 de noviembre de 2026 — Ronda 10: operaciones de demo

Preparados `demo:reset --yes` y `perf:check`, sin cambios en pantallas. El reinicio
valida el prefijo de base y el nombre conectado, instalación demo y cuentas conocidas;
limpia las actividades de los tres cursos de ejemplo y vuelve a sembrarlas dentro de
una sola transacción, con plazos nuevos, credenciales restauradas y sesiones revocadas.
No elimina volúmenes ni archivos físicos. Guion, Plan B y guía de despliegue actualizados.

La medición usa autocannon con sesión estudiantil, cinco rutas secuenciales, conexiones
y duración configurables, percentiles observados p50/p95/p99 y reporte de equipo y errores.
Destinos remotos bloqueados por defecto. No se publican resultados inventados.

Compilación API directa correcta. Ocho pruebas nuevas sin PostgreSQL aprobadas; revisión
final de tests/repo con 23 casos correctos, ejecutada directamente con Node 24.13.0. ESLint de
los scripts y pruebas modificados y formato de código correctos. Integración real
intentada, bloqueada por EACCES en 127.0.0.1:5433 antes de crear la base temporal.
Autocannon no instalado: pnpm no pudo descargar Node 24.21.0 por ENOTFOUND nodejs.org;
dependencia/lock y rendimiento real pendientes de Nachus. No se ejecutó Docker.

Git rechazó pull y creación de ronda10/ops por escritura denegada en .git; no hay commits
del asistente. Comandos por punto, inventario y límites en entrega/operaciones-demo.md.

## 27 de noviembre de 2026 · Simulacro de operaciones (Claude)

Respaldo, restauración limpia y en sitio, actualización, vuelta atrás, reinicio de la
demo y caídas de contenedores ensayados en local con proyectos Compose aparte. La
guía no describía restaurar ni volver atrás, y afirmaba que volver atrás tras una
migración exigía el respaldo: corregido. HSTS a seis meses con subdominios en el
repositorio, sin desplegar. Detalle en despliegue-auluniva-org.md.

## 28 de noviembre de 2026 · Calidad de la API (Claude)

Errores RFC 7807, DTOs estrictos en los endpoints críticos, CORS limitado al origen
web, redes edge y backend, cobertura con c8 y medición de carga local. La primera
versión ponía en instance la ruta pedida y rompía las pruebas que exigen la misma
respuesta para ajeno e inexistente: se cambió el filtro, no las pruebas. Cobertura de
líneas 93,08 % con 361 pruebas. Resultados, límites y archivos en
entrega/calidad-api.md; cifras de latencia en entrega/rendimiento.md. Sin desplegar.
