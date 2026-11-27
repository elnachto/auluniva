# Cómo probar Auluniva

## Incremento27: historial local de Studio

Desde la raíz: pnpm.cmd test:studio-history ejecuta ocho pruebas de historial y
política de atajos. Comprobar además test:i18n, test:session-navigation,
test:studio-preview, test y el contrato de appearance. No son toda la suite LMS.

Manual en Apariencia: cambia color y forma, Deshacer dos veces y Rehacer. Importa
un archivo, aplica y Deshacer: debe volver a lo que había antes de importarlo.
Guarda un borrador y Deshacer: queda una edición local sin publicar. Rehacer debe
volver al borrador guardado. Al publicar, los botones vuelven a quedar sin pasos.
Volver al borrador/publicado y Volver al diseño de Auluniva también pueden deshacerse.
Después de Deshacer, un cambio distinto debe desactivar Rehacer.

Prueba Ctrl+Z fuera de campos y Ctrl+Mayús+Z/Ctrl+Y; usa Meta en macOS. Dentro de
un campo debe mantenerse el deshacer nativo. Revisa español/inglés, foco y320px.
No publicar un tema real solo para probar: se puede comprobar edición local y
volver al borrador/publicado antes de salir. Guardar sí modifica el borrador compartido.
La revisión visual automatizada de esta entrega no se pudo iniciar; entrega27
detalla resultados lógicos/HTTP y el fallo de la herramienta.

## Incremento26: importar y exportar un diseño

En Apariencia abre Importar y exportar. Cambia el color sin guardar y exporta:
el JSON debe conservar ese cambio. Elige ese archivo, comprueba la revisión y
Cancela: el editor no cambia. Elígelo de nuevo y Probar en el editor; comprueba
color, contenido es/en, orden y superficie. Guardar borrador, recargar y Publicar
son acciones separadas. Deshacer recupera la base guardada/publicada del destino.
Un archivo de más128KiB, JSON inválido, versión desconocida o settings con CSS
debe mostrar error y conservar el diseño. Revisa móvil y teclado.

Comandos desde la raíz: pnpm.cmd test:appearance, pnpm.cmd test:i18n,
pnpm.cmd test:session-navigation, pnpm.cmd test:studio-preview y pnpm.cmd test.
El primero ejecuta contrato compartido30 y API32 en PostgreSQL temporal. No ejecuta
todas las suites académicas. Para revisión visual aislada, identity-preview.mjs
admite --web-origin=http://localhost:21999; Next debe usar ese puerto y la API3009.
Usar localhost evita sustituir cookies del acceso habitual en127.0.0.1.

Resultados y limitaciones finales se registran en entrega26.

## Incremento 10: controles compartidos y apariencia

Entrega actual y archivos en docs/deliveries/10-appearance-foundation.md.
La octava migración ya está aplicada en este equipo. Para otro checkout, ejecutar
pnpm.cmd db:migrate antes de pnpm.cmd dev, con PostgreSQL disponible.

1. Abrir /administracion/apariencia. Arriba solo aparece Preferencias; abrirlo,
   elegir idioma, alternar movimiento y cerrar por botón o Escape. Revisar retorno
   del foco y persistencia tras recarga. No cambia el tema institucional.
2. Cambiar color, tipografía, formas, fondo y espaciado. La muestra y el marco se
   actualizan. Opciones cortas usan radios: Tab entra al grupo y flechas seleccionan.
   Cambiar idioma/movimiento conserva el borrador.
3. Cancelar vuelve al tema guardado; salir descarta cambios sin guardar. Guardar,
   recargar y recorrer Inicio/Cursos/Organización conserva las cinco opciones.
   Probar primero con ajustes reversibles; no hay historial/restauración desde UI.
4. En Organización abrir un área. Ruta de nombres sin cápsulas; antecesores permiten
   volver. Añadir/Editar/Mover comparten diálogo y controles, manteniendo permisos.
5. Revisar 320 px, escritorio y teclado. En sistema con movimiento reducido,
   Preferencias debe indicarlo y el control quedar deshabilitado. Esta última prueba,
   zoom 200 %, teléfono físico y lectores de pantalla están pendientes.

Automáticas: pnpm.cmd typecheck, pnpm.cmd test:appearance, pnpm.cmd test:i18n.
Con desarrollo ejecutándose: pnpm.cmd test; para exigir PostgreSQL disponible,
usar EXPECTED_DATABASE_STATUS=available y retirar la variable al acabar.

## Movimiento del LMS, revisión 2.13

1. Abrir Inicio y después Cursos, Sedes y áreas y Apariencia. Las entradas deben
   ser breves; se puede leer y usar el contenido desde el inicio. En escritorio
   las hojas de Inicio flotan suavemente; no oscilan datos ni formularios.
2. Usar tarjetas y botones con ratón y teclado. Elevación solo con puntero fino;
   foco visible con Tab. Abrir una sede/área y Añadir aquí: entrada del diálogo,
   foco en Nombre, Escape y regreso al botón, sin guardar.
3. Abrir Preferencias y pulsar Movimiento activo: aparece Sin movimiento y desaparecen animaciones
   y transiciones. Recargar y cambiar de página: conserva esta elección.
   Volver a activarlo para comparar. No cambia el tema ni reinicia un borrador.
4. Escribir un borrador de curso sin guardar; cambiar movimiento e idioma.
   Conservar nombre/código/descripción. Salir descarta ese borrador habitual.
5. Activar movimiento reducido del sistema en un entorno de prueba: control
   Movimiento reducido deshabilitado y ninguna animación. Volver a la preferencia
   normal respeta la elección anterior. Esta emulación no se ejecutó en la revisión.
6. Revisar a 320 px y escritorio. Cambiar de pestaña pausa ciclos decorativos.
   Alternar es/en: control y ayuda se traducen, datos institucionales no.

Comprobado: tipos web, compilación de producción, cuatro pruebas de idiomas,
revisión de las pantallas y persistencia del control al recargar. Detalle y vista
estudiante se revisaron con un curso en la base temporal; no se añadió a la base
habitual. Resultados completos y limitaciones en el diario y en
docs/deliveries/09-workspace-motion.md. No instala paquetes nuevos.

Ejecutar en PowerShell desde C:\Users\Pc-s\Desktop\Auluniva.
Cada bloque se ejecuta en orden; mantener abierta la terminal que inicia la app.

## Preparación y arranque

Abrir Docker Desktop y esperar a que el motor Linux esté disponible.
`docker info` debe mostrar una sección Server sin errores de conexión.

```powershell
pnpm.cmd install
pnpm.cmd exec node --version
pnpm.cmd typecheck
pnpm.cmd build
docker compose up -d --wait
pnpm.cmd db:migrate
pnpm.cmd dev
```

La versión del proyecto debe ser v24.21.0. No ejecutar build mientras dev está
usando la misma carpeta .next; detener dev con Ctrl+C antes de volver a compilar.
En una copia nueva preparar las variables según README.md.

## Recorrido visual

1. Abrir http://127.0.0.1:3000/instalacion. Se debe ver «Tu institución. Su propio comienzo», con la marca SVG aprobada en encabezado y pie.
2. Servicio y base de datos deben mostrar «Disponible».
3. Pulsar «Volver a comprobar»: se anuncia la comprobación y se actualiza la hora.
4. Navegar con Tab: aparece «Ir al contenido» y el foco del botón es visible.
5. Revisar con zoom de 200 % y una ventana estrecha: el texto y botón deben
   seguir siendo legibles, sin desplazamiento horizontal.
6. Confirmar blanco, grafito y cinabrio, con títulos Bricolage Grotesque y lectura
   Hanken Grotesk. Las fuentes se sirven desde la propia aplicación.

## Acento animado de personalización

En la portada, entrar mediante el enlace «Personalización».

1. Observar «Tu forma de aprender» durante unos cuarenta segundos. La frase pasa
   de una forma cuadrada a una orgánica gooey y a un material translúcido glass,
   y después a papel, relieve suave y contraste expresivo. Cambian las letras y
   superficies con transiciones animadas. El ciclo completo dura 36 segundos.
2. No deben aparecer una maqueta de aula, nombres de temas ni un selector de presets.
3. Pulsar «Pausar» y esperar unos segundos: las formas y letras quedan detenidas,
   incluso si estaban a mitad de una transformación.
4. Pulsar «Reanudar»: continúa desde ese mismo punto. Probar también con Tab y Enter.
5. Cambiar de pestaña y regresar: la animación se pausa mientras no está visible.
6. Con movimiento reducido activado en tu sistema, recargar: se muestra la
   composición estática y el control «Sin animación» queda desactivado.
7. Revisar a 320 px y al 200 %: no debe haber desbordamiento, texto cortado ni
   saltos de altura. Las conexiones reales están en «Mi instalación».

El acento es decorativo y comunica la identidad personalizable de la plataforma.
No es un configurador ni representa el catálogo final de temas institucionales.

## Primer registro de tu institución

En este equipo ya están instaladas las dependencias, aplicadas las migraciones
y generada la clave del instalador. No hace falta repetir la configuración.

1. Abrir http://127.0.0.1:3000/instalacion y buscar «Tu institución» debajo de las conexiones.
2. Introducir el nombre real y un código corto propio; empieza por una letra y usa
   letras sin acentos, números o guiones. Se guarda en minúsculas.
3. Abrir apps/api/.env y copiar solo el valor de SETUP_TOKEN al campo
   «Clave de instalación». No copiar el nombre de la variable ni compartir el archivo.
4. Revisar los datos y pulsar «Guardar institución». Es el primer registro real,
   no una prueba desechable: este incremento todavía no incluye edición.
5. Debe aparecer el nombre y código guardados y desaparecer el formulario.
6. Recargar y reiniciar la API: deben conservarse los mismos datos.
7. «Volver a consultar» vuelve a leerlos desde PostgreSQL, sin caché.

No registrar una institución ficticia en la base habitual para probar. Las pruebas
aisladas descritas debajo cubren el registro sin dejar datos de ejemplo en ella.
Conservar SETUP_TOKEN hasta crear también la primera cuenta administradora.
Después puede retirarse de apps/api/.env y reiniciarse la API: la identidad y
el acceso existentes seguirán disponibles; el registro inicial quedará deshabilitado.

## Configuración institucional en una instalación nueva

Preparar .env y apps/api/.env según README.md. Copiar
apps/api/.env.migration.example a apps/api/.env.migration y reemplazar la contraseña
por la del propietario POSTGRES_USER definido en .env. La URL debe usar el mismo
servidor, puerto y base; el rol de la API permanece separado.

Generar una clave y copiarla como SETUP_TOKEN en apps/api/.env:

```powershell
pnpm.cmd exec node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"
```

No guardar esa clave en código fuente. Reiniciar la API después de cambiar su entorno.
Ejecutar pnpm.cmd db:migrate antes de abrir el formulario. Repetir el comando no
reaplica migraciones ya registradas. No se ofrecen comandos de reversión destructiva.

## Pruebas institucionales aisladas

Con Docker funcionando y .env.migration preparado:

```powershell
pnpm.cmd test:institution
```

Se esperan ocho pruebas aprobadas. Usan una base auluniva_test_<identificador>
temporal y un servidor API en un puerto libre; no usan la base habitual para registros
de ejemplo. Comprueban migraciones, privilegios, claves incorrectas, validación,
dos creaciones simultáneas, conservación tras reiniciar, evolución institucional
y errores de consulta. Al terminar eliminan su propia base temporal.
El propietario local necesita permiso para crear bases de prueba.

Estas pruebas verifican la API y PostgreSQL. El recorrido completo de guardado
desde el formulario se revisa con los datos reales que decida el responsable.

## Prueba automática con los servicios activos

En otra terminal, desde la misma carpeta:

```powershell
Remove-Item Env:\EXPECTED_DATABASE_STATUS -ErrorAction SilentlyContinue
pnpm.cmd test
```

Se esperan tres pruebas aprobadas: API viva, consulta directa de PostgreSQL y
la misma consulta a través de la web. Comprueban código HTTP, fecha y ausencia de caché.

## Caída y recuperación de PostgreSQL

Mantener API y web activas. En la segunda terminal:

```powershell
docker compose stop postgres
$env:EXPECTED_DATABASE_STATUS = 'unavailable'
pnpm.cmd test
```

Las tres pruebas deben aprobarse. Al volver a comprobar en la pantalla, el
servicio sigue disponible y la base de datos aparece «No disponible».
El endpoint /api/v1/health/ready devuelve 503; /health/live sigue devolviendo 200.

```powershell
docker compose up -d --wait postgres
Remove-Item Env:\EXPECTED_DATABASE_STATUS -ErrorAction SilentlyContinue
pnpm.cmd test
```

Volver a comprobar en la pantalla: ambos estados deben ser «Disponible».
Estos comandos conservan el volumen y los datos.

## API sin respuesta

Para probar este caso, detener la terminal conjunta con Ctrl+C y arrancar las
aplicaciones por separado, cada una en su terminal:

```powershell
pnpm.cmd --filter @auluniva/web dev
```

```powershell
pnpm.cmd --filter @auluniva/api dev
```

Detener solo la API con Ctrl+C y volver a comprobar desde la pantalla.
La base de datos debe quedar «Sin confirmar», porque no se conoce su estado.
Reiniciar la API con el mismo comando y volver a comprobar para recuperar el estado.

## Si Docker no arranca

El fallo observado el 2026-10-08 se resolvió conservando el directorio temporal
de Docker como `C:\Users\Pc-s\AppData\Local\Docker\run.backup-auluniva-20261008`
y arrancando Docker para que recreara `run`. Se preservaron los datos y configuraciones.
No ejecutar esta operación como rutina: confirmar primero que Docker esté cerrado
y que sus registros señalen el mismo problema de socket temporal.

Se puede iniciar web y API con pnpm.cmd dev y ejecutar la prueba con
EXPECTED_DATABASE_STATUS=unavailable como en el bloque anterior. Esto comprueba
el manejo del fallo, pero no sustituye la prueba de conexión y recuperación real.
Registrar el error exacto de Docker; no borrar sus datos ni reinstalarlo a ciegas.

## Detener

Ctrl+C en las terminales de las aplicaciones. Para detener solo la base:

```powershell
docker compose stop postgres
```

Compartir resultados y errores antes del siguiente incremento.

## Presentación pública: Apertura viva

1. Abrir http://127.0.0.1:3000. La portada presenta el proyecto sin consultar
   PostgreSQL ni mostrar el formulario de instalación.
2. Confirmar «Aprender. A tu manera.» y la composición blanca y cinabrio.
   Recorrer hacia abajo y volver arriba: los volúmenes de portada se separan al
   salir de la vista; la composición de personalización cambia con el scroll.
   En escritorio acompaña tres capítulos. No debe bloquearse el scroll normal.
3. Usar «Desactivar movimiento»: las composiciones quedan estáticas y el acento
   muestra «Sin animación». «Activar movimiento» habilita los efectos nuevamente.
4. Activar la preferencia de movimiento reducido del sistema y recargar: no deben
   animarse composiciones, texto ni enlaces. El control indica «Movimiento reducido».
5. Abrir Documentación, navegar por su índice y luego ir a Descargas. Descargar la
   guía local: debe obtenerse auluniva-guia-local.txt con instrucciones legibles.
   No hay un instalador ni una release pública del LMS.
6. Usar «Mi instalación». Repetir la comprobación de servicios; el formulario debe
   funcionar en esta ruta, conservando la protección de la clave y el registro único.
7. Revisar en 320 y 390 px, escritorio y zoom de 200 %: enlaces de navegación
   visibles, texto sin recortes y sin scroll horizontal de la página. El bloque de
   código puede desplazarse internamente.
8. Recorrer con Tab y Enter: comprobar foco visible, navegación y enlace de salto.
9. Ocultar la pestaña y volver: el ciclo debe suspenderse y continuar. Probar también
   un navegador sin soporte de animation-timeline: toda la información sigue visible.

La guía TXT y la guía web deben actualizarse juntas cuando cambie la instalación.
STYLE_NAME.md es la referencia para futuras modificaciones visuales.

## Primera cuenta y acceso real

1. Guardar primero tu institución real. Este incremento no incluye edición.
2. En Tu primera cuenta, pulsar Volver a consultar después del registro de arriba.
3. Introducir nombre, correo, contraseña de entre 15 y 128 caracteres y repetición.
   Se admiten frases largas y espacios. Usar de nuevo la clave SETUP_TOKEN.
4. Pulsar Crear cuenta administradora: desaparece el formulario y aparece Entrar
   con tu cuenta. Recargar: el registro debe seguir cerrado.
5. Abrir http://127.0.0.1:3000/acceso. Probar una contraseña incorrecta: mensaje
   genérico, sin entrar al panel. Después usar la correcta.
6. Debe abrirse /administracion con tu nombre, correo e institución. Recargar y
   reiniciar API: la sesión sigue válida hasta su caducidad absoluta de ocho horas.
7. Cerrar sesión. Abrir /administracion directamente: no debe mostrar datos privados,
   solo la invitación a entrar. El cierre revoca la sesión en el servidor.
8. Retirar SETUP_TOKEN y reiniciar API solo después de ambos registros; entrar
   seguirá funcionando. Conservar tu contraseña: recuperación aún no disponible.
9. Revisar con teclado, viewport 320 px y zoom 200 %. Etiquetas y foco visibles;
   errores anunciados; ningún dato personal se carga antes de validar sesión.

WEB_ORIGIN de la API debe ser exactamente http://127.0.0.1:3000 en desarrollo.
No abrir con localhost si ese origen no está configurado. Producción exige HTTPS.
Los límites son diez intentos por correo y veinte por IP en diez minutos.
Después de agotar una cuota hay que esperar; no borrar datos ni cambiar claves.
Tras el proxy local puede compartirse la cuota IP: revisar antes de publicar.

## Pruebas de identidad aisladas

Con Docker disponible y .env.migration preparado:

```powershell
pnpm.cmd test:identity
```

Se esperan catorce pruebas. Crean una base propia auluniva_test_<identificador>;
validan clave, origen, datos, concurrencia, contraseña derivada, permisos de
PostgreSQL, cookie y hash de sesión, pertenencia, rotación, reinicio, caducidad,
cierre, flags de producción y límites de intentos. Eliminan solo su base al terminar.
No crean institución ni cuenta en la base habitual. El propietario necesita CREATEDB.

Para revisión de navegador aislada por un colaborador, detener dev, compilar API y
abrir dos terminales interactivas. En la primera:

```powershell
pnpm.cmd --filter @auluniva/api build
pnpm.cmd --filter @auluniva/api exec node test/identity-preview.mjs
```

En la segunda:

```powershell
$env:API_INTERNAL_URL = 'http://127.0.0.1:3009'
pnpm.cmd --filter @auluniva/web dev
```

La primera imprime credenciales ficticias exclusivas de una base temporal.
Con --empty prepara solo la institución para revisar la creación desde el formulario.
No usar esas credenciales en la base habitual. Al terminar, detener web y escribir
terminar + Enter en la primera terminal: cierra Nest y elimina su base temporal.
Quitar Env:\API_INTERNAL_URL antes de volver a pnpm.cmd dev. No dejar este proceso
activo ni publicar el puerto de revisión; no es un modo de instalación.
Si una herramienta inicia el proceso sin stdin interactivo, no podrá cerrarlo de
esta forma: usar una terminal interactiva para asegurar la limpieza.

## Marca incorporada

Encabezado y pie deben mostrar la misma marca SVG aprobada, con enlace al inicio
de nombre accesible. En móvil mide 160 px, conserva proporción y no se anima.
El icono de la pestaña usa simbolo.svg. Comprobar visualmente su legibilidad en
los navegadores de destino; los SVG originales siguen disponibles en /marca.

## Organización académica y seguridad

Revisión de la separación entre proyecto e instalación:

1. Abrir /administracion. Debe tener Inicio y Sedes y áreas, sin el menú de
   proyecto/personalización/descargas ni el pie de presentación.
2. Ir a Sedes y áreas y volver a Inicio: la navegación activa debe actualizarse
   y los datos reales deben conservarse. No hace falta guardar registros nuevos.
3. Abrir /acceso: marco institucional y formulario de acceso, sin menú público.
   No introducir credenciales solo para revisar el diseño.
4. «Acerca de Auluniva» abre la presentación pública, que mantiene su diseño.
5. Probar Tab, Enter en «Ir al contenido», ayudas y vista a 320 px. Debe haber
   un solo main y navegación accesible, sin desbordamiento horizontal.

Este cambio no añade un instalador ni la vista de estudiantes. El marco público
de las rutas administrativas no contiene datos privados sin sesión. La API
continúa rechazando consultas de organización sin cookie (401).

Revisión de claridad del formulario: la introducción explica sedes y áreas en
una frase. «¿Qué es?» es texto libre sin sugerencias y con una ayuda breve. El código
explica su propósito y unicidad; «Formato del código» está cerrado por defecto y
se puede abrir/cerrar con teclado. Los ejemplos en campos son genéricos, sin
localidades concretas. Revisar a 320 px y con Tab, sin guardar datos solo para
comprobar textos o estilos.

En esta instalación la migración nueva ya está aplicada. En otra copia, detener
dev y ejecutar pnpm.cmd db:migrate, después pnpm.cmd dev. No borrar volúmenes.

1. Entrar con la cuenta administradora y abrir /administracion/organizacion, o
   seguir «Organizar tu institución» desde el resumen.
2. Crear una unidad REAL: nombre, tipo Campus (o uno propio) y código único.
   Elegir datos que deban conservarse: edición disponible; borrado todavía no.
3. Recargar y volver a consultar: la unidad debe permanecer. Registrar otra con
   el mismo código debe dar un mensaje y no duplicarla. Un tipo propio se acepta.
4. Recorrer Nombre, ¿Qué es? y Código corto con Tab; comprobar foco y ayudas. Revisar en
   móvil, 320 px y zoom 200 %. No debe desplazarse horizontalmente toda la página.
5. Cerrar sesión desde el resumen y volver a Organización: no debe mostrar unidades
   ni formulario. Entrar nuevamente debe recuperar la lista autorizada.

Pruebas aisladas desde la raíz: pnpm.cmd test:organization (17 casos). También
test:identity (14) y test:institution (8), porque cambia la guardia global. Usan
bases auluniva_test_<identificador>; nunca completar datos ficticios en la habitual.

## Incremento 06: edición e idiomas

La cuarta migración ya está aplicada en la instalación habitual. En otra copia,
detener dev, ejecutar pnpm.cmd db:migrate y reiniciar pnpm.cmd dev. No borrar datos
o volúmenes. Pruebas automáticas adicionales: pnpm.cmd test:i18n (4 casos).

1. Abrir de nuevo http://127.0.0.1:3000/administracion/organizacion. Si la pestaña
   quedó en error durante el reinicio, introducir esta dirección manualmente.
2. Elegir English en Idioma. Navegación, títulos, ayudas, acciones y fechas deben
   cambiar. Los nombres, tipos y códigos escritos por la institución se conservan.
3. Recargar y navegar a Inicio y acceso: la preferencia debe persistir. Volver a
   Español. La portada, configuración inicial y páginas legales siguen en español.
4. Pulsar Editar en un registro real: debe rellenarse el formulario. Cambiar un
   campo, alternar idioma y comprobar que el borrador permanece. Cancelar debe
   conservar el registro original y devolver el foco a su botón Editar.
5. Solo con una corrección deseada, editar y Guardar cambios. Recargar: los datos
   deben persistir y la tarjeta debe mostrar fecha de actualización.
6. Abrir el mismo registro en dos pestañas y editarlo en ambas antes de guardar.
   Guardar primero una corrección real en una. La otra debe rechazar la versión
   vieja, mantener su borrador y pedir cancelar/consultar; no sobrescribir.
7. Revisar teclado, 320 px y zoom 200 %. Selector, Guardar cambios/Cancelar y
   mensajes deben ser legibles sin desbordamiento. No se da por probada esta
   revisión visual en la entrega actual: control del navegador bloqueado.

La suite de organización usa bases temporales y verifica historial, campos
permitidos, IDs ajenos, sesiones inválidas/caducadas, origen, duplicados, concurrencia
y rollback de edición. No se ha modificado un registro real para probar guardado.
Tipos/compilación: pnpm.cmd typecheck y pnpm.cmd build con dev detenido.
Dependencias: pnpm.cmd audit --prod; interpretar sus resultados con docs/security.md.

La revisión de navegador aislada admite test/identity-preview.mjs --localhost.
Usar el proxy temporal descrito arriba, pero abrir http://localhost:3000. Su cookie
es de otro host y no reemplaza la cuenta real de 127.0.0.1. Este host alternativo
es exclusivo de la fixture; volver a 127.0.0.1 para la instalación habitual.
Al terminar, detener web, escribir terminar en la fixture y reiniciar dev normal
sin API_INTERNAL_URL temporal. No dejar la fixture ni su base activas.

## Términos, privacidad y licencia

Para revisar el espaciado corregido: recargar /terminos y usar «Qué ofrece
Auluniva» en el índice. Título y párrafos deben tener 16 px entre bloques.
Comprobar también /documentacion y /descargar. En /administracion, con sesión
iniciada, debe haber 24 px entre el último párrafo y «Cerrar sesión»; no hace
falta pulsarlo para revisar el espacio. Repetir en móvil (320 px) y comprobar
que no aparece desplazamiento horizontal de la página.

Este complemento no requiere registrar institución ni cuenta:

1. Abrir la portada y bajar al pie. Información legal contiene tres enlaces reales.
2. Abrir Términos y condiciones: informa que es desarrollo y que operador legal,
   contacto y jurisdicción siguen pendientes. No pide una aceptación contractual.
3. Abrir Privacidad: comprobar datos de institución y cuenta, cookie de ocho horas,
   hashes y conservación. No anuncia borrado/exportación ni analítica inexistentes.
4. Abrir Licencia y créditos: muestra GPLv3 o posterior, autoría, ausencia de garantía
   y enlace al texto íntegro. Descargar el TXT y compararlo con LICENSE de la copia.
5. Desde Tipografía y componentes abrir los avisos de Bricolage y Hanken: incluyen
   copyright y SIL Open Font License completa, no solo un enlace externo.
6. Usar el índice de cada documento: debe llevar al apartado correcto. Navegar con
   Tab y Enter y probar Ir al contenido, con foco visible.
7. Revisar a 320 px y zoom 200 %. Pie, aviso y lectura deben adaptarse sin cortar
   texto ni producir desplazamiento horizontal de toda la página.
8. El menú principal conserva su tamaño. Estas rutas siguen disponibles si la API
   o PostgreSQL están detenidos: son páginas estáticas y no consultan datos privados.

Términos y Privacidad llevan noindex durante la revisión del operador.
La licencia está aplicada al material original; esto no publica el repositorio,
registra una marca o certifica cumplimiento legal de un servicio.

Para comprobación de tipos y compilación: pnpm.cmd typecheck y pnpm.cmd build,
deteniendo dev antes de build. No hace falta repetir pruebas de cuentas por este
cambio de contenido y presentación; registrar cada verificación efectivamente hecha.

## Incremento 07: apariencia institucional

1. Abrir /administracion/apariencia con cuenta administradora.
2. Cambiar el color a #245a49, elegir Hanken Grotesk y formas suaves. Deben cambiar
   botones, títulos y paneles, aparecer Vista previa · Sin guardar y habilitar Guardar.
3. Alternar español/inglés: conservar opciones y borrador. #ffffff debe mostrar
   advertencia, impedir Guardar y conservar un tema seguro en la pantalla.
4. Cancelar: consultar estilo actual, descartarlo y devolver foco al campo de color.
   Salir a Inicio también descarta una vista previa que no se haya guardado.
5. Elegir tus opciones y Guardar. Recargar y abrir /acceso en otra pestaña sin cerrar
   la sesión: el tema guardado debe estar allí. Reiniciar dev debe conservarlo.
6. Abrir Apariencia en dos pestañas antes de guardar; una guarda y la otra rechaza
   versión vieja. Cancelar carga versión nueva. No sobrescribe automáticamente.
7. Volver al estilo de Auluniva prepara defaults; solo Guardar los hace persistentes.

Automáticas: pnpm.cmd test:appearance (4 contrato + 11 API en base temporal),
test:identity (14), test:organization (17), test:institution (8), test:i18n (4),
test (3 disponibilidad): 61 aprobadas. Compilación y tipos aprobados.
Navegador: borradores sin guardado real, es/en, color inválido, cancelar/foco,
descartar al salir, desktop y 320 px comprobados. Sin modificar cuenta, sede/área
ni tema persistido del responsable. Guardado real, zoom 200 % y valoración humana
siguen pendientes. No dar estas acciones por verificadas con pruebas de API.

## Incremento 08: cursos, vista estudiante e Inicio

1. Abrir http://127.0.0.1:3000/administracion y recargar. Deben aparecer bienvenida
   con tu nombre, cuenta real y accesos a Cursos, Sedes y áreas y Apariencia.
   Color, fuente y formas deben conservar lo que guardaste; no hay métricas ficticias.
2. Entrar en Cursos. Crear un curso que quieras conservar: nombre, código único
   y descripción opcional. Por ejemplo, un nombre/código de tu propia elección.
   La creación es real; todavía no hay edición o borrado de cursos desde la interfaz.
3. Antes de crear, alternar English/Español: el borrador debe mantenerse. El nombre
   y la descripción escritos por ti no se traducen. Crear muestra confirmación y curso.
4. Abrirlo: ver nombre, código y descripción con sus saltos. Contenido indica que
   aún no se han añadido actividades; no muestra profesores, estudiantes o notas ficticios.
5. Pulsar Ver como estudiante. Mismo contenido, sin controles de gestión, con aviso
   de vista previa usando tu cuenta administradora. Volver a administrar regresa al curso.
6. Recargar y reiniciar el desarrollo: curso y apariencia deben permanecer. No
   borrar volúmenes ni volver a registrar institución/cuenta para hacer esta prueba.
7. Intentar crear otro con el mismo código: debe rechazar duplicado sin sobrescribir.
   No hace falta crear un segundo registro para verificarlo. Código no concede acceso.
8. Revisar Tab/Enter, etiquetas, ayudas, foco, móvil 320 px y zoom 200 %. Nombres
   largos deben envolver, botones ser legibles y paneles no producir scroll horizontal.
9. Opcionalmente, abrir el enlace de curso en una ventana privada sin sesión: debe
   pedir acceso sin mostrar nombre o descripción privados. No cerrar tu sesión habitual
   solo para esta comprobación. Caducidad/revocación se cubren además en base aislada.

Desde la raíz: pnpm.cmd test:courses (15 pruebas aisladas). Regresiones:
test:identity (14), test:organization (17), test:appearance (4 contrato + 11 API),
test:institution (8), test:i18n (4), test (3). Compilar con desarrollo detenido:
pnpm.cmd typecheck y pnpm.cmd build. En otra copia, aplicar pnpm.cmd db:migrate
antes de arrancar; esta entrega añade la sexta migración, sin nuevas dependencias.
Resultados exactos de navegador y pendientes en docs/development-journal.md.

Las pruebas visuales usan la fixture aislada descrita arriba. Cuenta temporal,
curso y eventos se eliminan al cerrar la fixture; no sustituye una matrícula real.

### Revisión complementaria del incremento 08

El 10 de octubre se comprobó Inicio, catálogo, detalle y vista estudiante a
320 px reales, sin desplazamiento horizontal de la página. Tab/Enter, foco visible
y el enlace Ir al contenido funcionaron en los recorridos revisados. Alternar
idioma conservó el borrador y el contenido institucional. Se guardó el tema verde
en la base temporal y se verificó tras recargar Inicio y vista estudiante.
Después de cerrar la sesión temporal, el enlace de preview pidió acceso sin mostrar
nombre ni descripción del curso. Las tres capturas están referenciadas en la entrega.

La fixture se cerró y eliminó; la instalación habitual conserva cero cursos y su
apariencia anterior. Disponibilidad: tres pruebas aprobadas tras volver a desarrollo
normal. No se repitió la suite completa porque esta revisión no cambió código.

Zoom 200 % sigue pendiente: el atajo del navegador integrado no cambió las dimensiones
de forma verificable. Para revisarlo manualmente, elegir 200 % en el menú de zoom del
navegador y recorrer Inicio, Cursos y vista estudiante; comprobar texto completo,
controles accesibles y ausencia de desplazamiento horizontal de toda la página.
Quedan la valoración del responsable, otros navegadores y una auditoría de
accesibilidad completa; estas comprobaciones parciales no equivalen a certificarla.

### Ajuste móvil solicitado tras la revisión

Recargar Inicio, Cursos y vista estudiante con anchos de 320 y 390 px. La marca
y el enlace al proyecto comparten fila, el menú tiene dos columnas y la bienvenida
no lleva un símbolo sobredimensionado. El nombre largo del curso usa todo el ancho
del panel, sin quedar en una columna junto al libro. Revisar también 768 px y
escritorio: no debe desbordar la página ni estirarse el encabezado verticalmente.
Comprobar español/inglés y Tab/Enter, incluido Ir al contenido; conserva foco visible.

Revisión ejecutada con cuenta y curso temporales: Inicio, creación/lista/detalle,
vista estudiante, Sedes y áreas y Apariencia a 320 px; vista estudiante también
a 390, 768 y 1280 px. Tipos API/web aprobados. Resultados finales y limpieza en
el diario. No equivale a prueba en un teléfono físico ni a zoom 200 %; pendientes.

### Revisión visual 2.9 del LMS existente

1. Recargar Inicio: bienvenida con Ir a tus cursos y accesos antes de Tu cuenta.
   Ambos enlaces a Cursos deben llevar al catálogo. La figura de hojas es
   decorativa y desaparece en pantallas pequeñas; no cambia ningún dato.
2. Cursos sin registros: Preparar mi primer curso enfoca Nombre del curso con
   contorno visible. Formato del código despliega la ayuda con Enter. Si ya hay
   cursos, ese estado vacío no aparece. Crear un curso que quieras conservar
   permite revisar tarjeta, detalle y vista estudiante; sigue sin edición/borrado.
3. En Sedes y áreas sin registros, Añadir sede o área abre el diálogo y enfoca Nombre.
   Los campos deben mostrar su límite incluso sin foco. No guardar una sede
   solo para comprobar la estética si no quieres conservarla.
4. Apariencia: preparar color/fuente/formas diferentes y comprobar la muestra.
   Cancelar devuelve el tema guardado. Color blanco impide guardar; no hace falta
   modificar el tema real para probar. Regreso a Inicio conserva su apariencia.
5. Cambiar es/en con borrador de curso: conservar nombre/código/descripción;
   interfaz y acciones nuevas se traducen. Revisar a 320/390 px y escritorio,
   Tab/Enter y movimiento reducido. No hay ciclos automáticos en estas pantallas.

Las capturas de esta revisión muestran una institución temporal con el tema
predeterminado, no registros añadidos a la instalación del responsable.
Resultados ejecutados y comprobaciones pendientes en docs/development-journal.md.

## Entrega 09: estructura para responsables por sector

La instalación habitual ya recibió la migración 7. En otra copia: detener
desarrollo, pnpm.cmd db:migrate y pnpm.cmd dev. No se instalan paquetes nuevos.
La prueba automatizada crea y elimina sus propias bases, sin borrar volúmenes.

Desde la raíz:

```powershell
pnpm.cmd test:organization
pnpm.cmd test:identity
pnpm.cmd test:institution
pnpm.cmd test:courses
pnpm.cmd test:appearance
pnpm.cmd test:i18n
pnpm.cmd typecheck
pnpm.cmd test
```

El último comando requiere web/API en ejecución. Para exigir una base disponible:

```powershell
$env:EXPECTED_DATABASE_STATUS = 'available'
pnpm.cmd test
Remove-Item Env:\EXPECTED_DATABASE_STATUS
```

Para revisar la interfaz sin añadir registros a tu instalación, detener desarrollo
habitual, ejecutar pnpm.cmd --filter @auluniva/api build y después:

```powershell
cd apps/api
node test/identity-preview.mjs --localhost
```

En otro panel, desde la raíz:

```powershell
$env:API_INTERNAL_URL = 'http://127.0.0.1:3009'
pnpm.cmd --filter @auluniva/web dev
```

Abrir http://localhost:3000/acceso. Cuenta temporal: revision@example.test;
contraseña: Un espacio abierto para aprender 2026! Son datos de prueba, no los
del responsable. No abrir la institución habitual mientras el proxy apunta al
fixture. Al finalizar: detener la web temporal, escribir terminar en el panel
del fixture, retirar API_INTERNAL_URL del segundo panel y ejecutar pnpm.cmd dev
desde la raíz para volver a la instalación habitual.

Revisión manual:

1. Sedes y áreas: aparece la lista antes que el formulario. Añadir sede o área
   abre tres campos y confirma «Se guardará dentro de…». Escape cierra y vuelve
   al botón; no guardar datos de prueba en la instalación habitual.
2. En la base temporal, crear una parte y pulsar Abrir. Añadir aquí guarda dentro
   de ella. Crear un tercer nivel: la ruta muestra institución y todos los niveles.
   Volver a… y los nombres anteriores consultan solo los hijos del lugar elegido.
3. Editar cambia nombre, tipo y código, manteniendo la ubicación. Mover muestra
   solo el destino; guardar abre esa ubicación y devuelve foco a Mover. Los hijos
   se conservan. Cancelar no cambia los datos; sin cambio de destino no permite guardar.
4. Intentar colocar una raíz dentro de su descendiente: mensaje de ciclo y ningún
   cambio guardado. La opción de la propia parte está deshabilitada en el selector.
5. Abrir la misma parte en dos sesiones de navegador de la base temporal; guardar
   una y después la versión anterior: rechazo de conflicto sin sobreescribir.
6. Cambiar es/en antes de abrir el diálogo: nombres, tipos y códigos propios no
   se traducen. Con diálogo abierto, la navegación de fondo queda inactiva.
   Revisar 320, 768 y escritorio, campos, ayuda desplegable, desplazamiento del
   diálogo, Tab/Enter, Escape y retorno de foco al cancelar y guardar.
7. Con más de 20 partes, Más ubicaciones cambia la página del selector sin cambiar
   la ubicación elegida. Primeras ubicaciones vuelve al inicio y enfoca el selector.
8. Recargar: datos persistidos y vista en el nivel principal. Cerrar sesión:
   listados y formulario desaparecen; la API debe rechazar la cookie revocada.

Se verificaron automáticamente 29 casos de organización/estructura y regresiones
de identidad, institución, cursos, apariencia e idiomas. Los resultados de UI
realmente ejecutados se detallan en el diario. Revisión humana, teléfono físico,
zoom 200 %, navegadores alternativos y delegación entre cuentas siguen pendientes.

## Responsables por área: incremento 11

1. Tras migrar y ejecutar, entra como administrador y abre Sedes y áreas → Abrir
   un lugar → Responsables de este lugar → Invitar responsable. Usa un correo de
   prueba distinto: las cuentas existentes no se vinculan en esta etapa.
2. Completa nombre/correo/cargo. Consultar está incluido; Editar y Añadir son
   independientes. Añadir exige incluir lugares interiores. Elige el mínimo acceso
   que quieras comprobar. Guarda; copia el enlace privado que aparece una vez.
3. Abre ese enlace en otro navegador o ventana privada. Elige y confirma contraseña
   de al menos 15 caracteres, activa y entra con el correo invitado. No usar la
   cuenta administradora para simular al responsable. No se envía un email.
4. Comprueba Tus áreas: solo su lugar, con hijos cuando los incluiste; sin acceso a
   hermanos ni ancestros externos. Consulta sola no muestra edición/creación.
   No deben aparecer Cursos, Apariencia, Mover o invitaciones para esta cuenta.
5. Administración → mismo lugar → Qué puede hacer permite reducir acciones o
   desactivar Acceso habilitado. Recarga como responsable: la sesión pierde acceso.
   Restaurar tras revocar la última asignación exige entrar de nuevo. Una cuenta
   pendiente restaurada necesita Generar nueva invitación; anula la anterior.
6. Reabrir un enlace usado o vencido debe rechazar la activación. Cambios de permisos
   desde dos ventanas con la misma versión deben producir un conflicto. Mover una
   rama con responsabilidad activa debe pedir revisar/revocar antes de cambiarla.
7. Cambia es/en y prueba Tab, Espacio, Escape y móvil. Los nombres institucionales
   y cargos no se traducen. No compartir enlaces de prueba en capturas públicas.

pnpm.cmd test:responsibilities compila la API y ejecuta 14 casos en una base
PostgreSQL temporal con cuentas distintas, activación, alcance, permisos reducidos,
revocación, concurrencia, privilegios y rollback de auditoría. No borra la base
habitual. La revisión visual aislada se inicia con:

    cd apps/api
    pnpm.cmd exec node test/identity-preview.mjs --localhost --responsibilities

Con la web habitual detenida, en otra terminal desde la raíz:

    $env:API_INTERNAL_URL = 'http://127.0.0.1:3009'
    pnpm.cmd --filter @auluniva/web dev

Las credenciales ficticias se imprimen en la terminal del entorno temporal. Abre
http://localhost:3000/acceso; su cookie queda separada de 127.0.0.1. Al terminar:
cierra esa web, escribe terminar en la API temporal; en la terminal web quita
Remove-Item Env:\API_INTERNAL_URL antes de pnpm.cmd dev. No editar archivos env.
Resultados exactos, límites y archivos de esta entrega en el diario y entrega 11.
Teléfono físico, lector, zoom, otros navegadores y activación humana en navegador
siguen pendientes de revisión; la activación sí se prueba por HTTP/PostgreSQL.

## Incremento 12: registro docente por área

1. Entra como administrador, Sedes y áreas → abre un lugar → Registrar docente.
   Usa datos ficticios. Nombre obligatorio; contacto y categoría opcionales.
2. Guarda y recarga; abre Editar registro, modifica categoría y desactiva En el
   equipo activo. Debe conservarse con estado Inactivo, sin crear cuenta.
3. En Qué puede hacer de un responsable, concede Consultar registros docentes
   y, si corresponde, Registrar y editar docentes. Gestionar incluye consulta;
   retirar consulta retira gestión. No amplía permisos de áreas ni de cuentas.
4. En ventana privada con la cuenta responsable, abre su área: consulta no muestra
   Registrar/Editar; gestionar sí. Descendencia solo cuando se concedió. Al abrir
   un interior se muestra el equipo de ese nivel. No aparecen equipos ajenos.
5. Reduce permisos/revoca desde administración y recarga como responsable. Abrir
   dos formularios de igual versión y guardar ambos debe rechazar el segundo.
6. Revisa es/en, fechas, Tab/Espacio/Escape, retorno de foco, recargar, móvil y pausa.
   No se traducen automáticamente nombres, categorías o contenidos institucionales.

    pnpm.cmd test:teachers
    pnpm.cmd typecheck
    pnpm.cmd test:i18n

La suite docente usa PostgreSQL temporal, rol API real y cuentas distintas; no
escribe docentes de prueba en la base habitual. Para revisión visual aislada, el
script anterior admite --localhost --teachers en lugar de --responsibilities,
incluyendo cuenta responsable activada y un registro ficticio. Mantener las mismas
instrucciones de web temporal y limpieza. Resultados en entrega 12 y diario.

## Asignaturas: incremento 13

1. Entra como administrador y abre Asignaturas → Crear asignatura. Usa un nombre
   ficticio, código único (p. ej. test-101) y descripción opcional. Guarda y recarga.
2. Edita y desactiva Disponible en el catálogo. Debe conservarse como Inactiva.
3. Prueba otro nombre con el mismo código: error comprensible, ningún duplicado.
4. Abre edición en dos ventanas; guarda ambas versiones. La segunda debe pedir
   reconsulta, sin sobrescribir silenciosamente. Cierra y vuelve a consultar.
5. Revisa Español/English, fechas, Tab/Escape, retorno de foco, móvil y Preferencias
   → movimiento. No se traducen nombres/descripciones institucionales.
6. Un responsable, incluso gestor docente, no debe ver Asignaturas; su acceso
   directo a /api/v1/subjects debe dar 403. Sin sesión, 401.

    pnpm.cmd test:subjects
    pnpm.cmd typecheck
    pnpm.cmd test:i18n

Suite con PostgreSQL temporal y rol SQL real: 7 casos de validación, CSRF,
autorización, aislamiento, duplicados, concurrencia, paginación, atomicidad,
privilegios y sesión revocada mientras espera bloqueo. No usa registros habituales.
La revisión visual aislada admite --localhost --subjects en identity-preview.mjs;
crea catálogo y responsable ficticios. Usa las instrucciones existentes de API
3009/web temporal; al terminar cierra pestaña y envía terminar al proceso con stdin
abierto. Restaurar web habitual, sin cambiar .env, contraseñas o configuración global.
Resultados reales y límites en entrega 13 y diario.

## Corrección 13a: login al caducar

1. Sin sesión, abre /administracion/asignaturas (por ejemplo, en ventana privada).
   Debe llevar automáticamente a /acceso?returnTo=… con formulario de entrada.
2. Entra con una cuenta autorizada: debe volver a Asignaturas. Desde un acceso
   directo a /acceso sin destino, entra a Inicio como antes.
3. Una sesión vencida al estar dentro lleva al mismo login y desmonta formularios.
   Al regresar a una pestaña se reconsulta sesión. No se recuperan campos sin guardar.
4. Un fallo de red o una acción prohibida (403) conserva su error, sin forzar login.
   No acortes ni revoques sesiones habituales para probar: usa el entorno temporal.

    pnpm.cmd test:session-navigation
    pnpm.cmd --filter @auluniva/web typecheck

4 casos automatizados de retorno permitido, rechazo de URL peligrosa/bucles,
401 frente a 403/503/abort y ejecución sin window. Validación de temporizador y
401 en formulario realizada con PostgreSQL/cuenta ficticios aislados; pasos y
límites en [entrega 13a](deliveries/13a-session-redirect.md).

## Incremento 14: periodos y grupos

pnpm.cmd test:academics: nueve pruebas reales en PostgreSQL temporal aislado.
Validación de calendario/rango/campos; sesión, CSRF y permisos; referencias
ajenas/inactivas; versiones/concurrencia; vinculación una vez; paginación/búsqueda
literal; rollback/FKs/privilegios y revocación mientras espera el bloqueo.

Manual: /administracion/planificacion → Periodos → Crear periodo, fechas opcionales
ambas completas; crear grupo con asignatura y opcionalmente periodo/curso. Recargar,
editar/inactivar/reactivar y Abrir curso. Código repetido debe fallar sin duplicar;
fecha final anterior debe impedir guardar. Dos pestañas editando misma versión:
segunda requiere reconsultar. es/en desde Preferencias, teclado/Escape/foco, móvil
320 píxeles. No crean cuentas, matrículas ni horarios.

Revisión ficticia: pnpm.cmd --filter @auluniva/api exec node test/identity-preview.mjs
--localhost --academics (en una sola línea). API temporal puerto3009, web con
API_INTERNAL_URL temporal puerto3000. Detener desarrollo habitual primero. Al cerrar
por terminar o Ctrl+C elimina la base aislada; restaurar proxy habitual antes de
probar tu cuenta. No introducir datos reales ahí. Resultados en entrega14.

## Incremento15: cuentas docentes

pnpm.cmd test:teaching compila y ejecuta14casos PostgreSQL aislado: invitación,
rotación/consumo, permisos sector/curso, cuerpos estrictos/CSRF, versiones/rollback,
paginación, revalidación tras lock, inactivación perfil/cuenta y varias adscripciones.
Actualiza test:courses al contrato con version/updatedAt/permisos y PATCH permitido.

Manual: Sedes y áreas → abrir área → registrar docente → Cuenta y acceso → invitar
correo nuevo que controles. Enlace privado → persona activa → entra. Cursos → abrir
curso → Añadir docente → elegir cuenta activada → Consultar y opcional editar.
Docente debe ver solo cursos concedidos y editar solo si se permitió. Revocar
concesión elimina ese curso; conservar otros. Inactivar cuenta/perfil con último
alcance lleva a login; restaurar requiere nueva entrada y puede reactivar sus
concesiones guardadas. Comprobar conflicto entre dos pestañas, es/en, móvil320/Escape.

Revisión ficticia: identity-preview.mjs --localhost --teaching. Detener desarrollo,
API temporal3009 y proxy web temporal API_INTERNAL_URL3009. Cerrar por terminar y
volver al proxy habitual antes de usar cuenta real. Capturas no son datos reales.
No guardar credenciales de prueba ni transmitir enlaces a terceros para revisión.
## Incremento16: anuncios

`pnpm.cmd test:announcements`: diez casos reales HTTP/PostgreSQL aislado sobre
permisos independientes, entradas/contexto, texto literal, ámbito, estado/paginación,
versiones concurrentes, atomicidad/SQL y revocación durante bloqueo. Crear/eliminar
solo su base temporal validada, sin tocar registros habituales.
Guía manual en [announcements.md](announcements.md). Revisión visual aislada:
API con identity-preview.mjs --localhost --teaching --announcements; web con
API_INTERNAL_URL temporal3009, sin editar .env. Cerrar API con terminar y web
con Ctrl+C, restablecer desarrollo habitual antes de entregar. Las cuentas y
concesiones se preparan en fixture; no introducir credenciales reales o ampliar
permisos mediante revisión de navegador sin autorización específica.

## Incremento17: tareas

`pnpm.cmd test:assignments`: once casos HTTP/PostgreSQL aislado sobre sesión/CSRF,
capacidad independiente, cuerpos estrictos, calendario, ámbito, estados y filtrado
antes de páginas20, versiones concurrentes, rollback/SQL, revocación mientras
espera bloqueo, servicio directo y persistencia. `pnpm.cmd test:assignment-dates`:
tres pruebas de calendario/localización es/en y zonas LA/Kiritimati/Tokio.
Guía manual en [assignments.md](assignments.md). Revisión visual ficticia:
identity-preview.mjs --localhost --teaching --announcements --assignments, API3009
y proxy web temporal; cuentas/concesiones preparadas por fixture. Cerrar con terminar,
restaurar proxy/desarrollo habitual y verificar PostgreSQL antes de entregar.
No datos reales, cambios globales, .env o volúmenes. Inventario/resultados en entrega17.


## Incremento18: estudiantes y matrícula

pnpm.cmd test:students: doce casos HTTP/PostgreSQL aislado sobre sesión/rol,
CSRF/validación, invitación/rotación/vencimiento/consumo concurrente, matrícula
pendiente, objeto/estado/contenido publicado, ámbito institucional, versiones,
suspensión/restauración, espera de lectura durante revocación, SQL/rollback,
paginación/búsqueda, servicio directo/reinicio y expiración. Navegación añade
caso de destino por rol y destinos /aula permitidos: test:session-navigation.
Guía manual students.md. Revisión visual aislada: identity-preview.mjs --localhost
--students, API3009 y proxy web temporal; datos/concesiones preparados por fixture.
No crear credenciales o ampliar permisos con inspección UI. Cerrar con terminar,
restaurar proxy/desarrollo habitual y comprobar PostgreSQL. Resultados en entrega18.

## Incremento19: aula modular

pnpm.cmd test:course-structure ejecuta8 pruebas del paquete compartido (3 nuevas)
y10 HTTP/PostgreSQL sobre capacidad independiente, defaults/registro/cuerpos/origen,
layout/versión, unidad/publicación, ámbito/paginación, intercambio concurrente/
versiones, SQL/rollback, revocación durante bloqueo y persistencia/servicio directo.
Manual en course-structure.md. Revisar nombres/orden/tarjetas/lista/ocultación,
cancelar/reload, todas desmarcadas sin crash/guardado, unidades reales/archivo/mover,
student sin privadas/gestión, es/en,320px, Escape y flechas/Inicio/Fin de navegación.
Fixture identity-preview.mjs --localhost --students --teaching --structure: API3009/
proxy temporal, concesiones preparadas por fixture. Cerrar con terminar, restaurar
proxy habitual y verificar PostgreSQL. Resultados/inventario en entrega19.

## Incremento20: tareas en unidades

pnpm.cmd test:assignments ejecuta11 casos previos y14 nuevos HTTP/PostgreSQL
temporal: metadatos/capacidades, tarea/unidad/preview/cursor privados, estados,
traslado/desvinculación, edición compatible, ámbitos/FKs/queries, paginación
escoped, versiones, rollback, revocación en espera, servicio directo y reinicio.
Manual: assignment-units.md. Fixture identity-preview.mjs --localhost --students
--structure --linked-tasks crea publicadas/privadas vinculadas en API3009 y curso
ficticio. Compilar/proxy temporal con API_INTERNAL_URL3009, sin cambiar .env.
Cerrar con terminar; restaurar compilación y desarrollo normal, aplicar migración18
y verificar disponibilidad. Usar localhost solo para revisión aislada, nunca
intercambiar el origen de la instalación real 127.0.0.1. Inventario en entrega20.

## Revisión20a: acceso

Recargar /acceso en Chrome. Ver encabezado sin barra lateral, bienvenida/arte y
formulario. Probar320px sin arte decorativo/desbordamiento; teclado email→contraseña,
Preferencias español/inglés y pausa del movimiento. Los campos mantienen
autocomplete=username/current-password. Entrar con la cuenta del responsable debe
regresar al destino returnTo autorizado; no modificar/restablecer credenciales para
esta revisión. Activación sin token muestra estado inválido con marco compacto.
Regresiones existentes: test:i18n, test:session-navigation, test:identity y test
con PostgreSQL esperado available. Ver resultados y límites en entrega20a.

## Revisión20b: base visual y pestañas

Recorrer catálogos/Inicio/organización/Apariencia en Chrome; comprobar cabecera
y tema común. Grupos/Periodos y aula usan WorkspaceTabs: flechas/Inicio/Fin, foco,
paneles ligados y solo activo montado. Modal/Escape/retorno sin guardar pruebas.
Preview color/fuente/formas y Cancelar; idiomas/pausa,320px sin desbordamiento.
Automatización: paquete appearance, test:i18n, test:session-navigation y test con
base esperada available. No pruebas nuevas que imiten CSS. Resultados/limitaciones
en entrega20b; curso con datos pendiente de revisión manual si catálogo vacío.

## Incremento21: Studio

Con la migración19 aplicada, abrir Administración → Apariencia. Editar Color,
Tipografía y Superficies desde panel/lienzo; comprobar que el marco conserva el
publicado. Guardar borrador, recargar, comprobar persistencia y acceso sin cambio.
Publicar, recargar otra página y comprobar aplicación. Recuperar una versión,
guardar/publicar y comprobar que el contador avanza. Deshacer es local; Descartar
elimina el borrador compartido con confirmación. Consultar estado pierde lo local.
Probar dos editores para provocar conflicto; conservar texto/bloquear reintento.

pnpm.cmd test:appearance verifica contrato8 y API/PostgreSQL22 en bases propias.
pnpm.cmd test:studio-preview usa la web en3000 y comprueba encuadre limitado y
lienzo sin envío de credenciales. test:i18n4, test:session-navigation5, test:identity14,
tipos y compilación complementan el cambio. Vista móvil390 y app320, selección
con teclado, confirmación/Escape/retorno, es/en y pausa compartida. Los controles
del panel tienen tamaño normal aunque el lienzo esté a escala. No prueba exhaustiva
de lectores de pantalla, teléfonos físicos ni auditoría completa de seguridad.
Ver resultados e inventario en [entrega21](deliveries/21-studio-foundation.md).

## Incremento22: elementos editables

En Apariencia seleccionar Bienvenida o Tarjeta de entrada desde panel/lienzo.
Escribir títulos/descripciones y nota de bienvenida. Ver cambio al instante sin
publicar; cambiar Texto en y comprobar variantes y herencia original con campo
vacío. Abrir Estilo de este título: fuente, tamaño y color cambian solo su título.
Color claro/inválido debe bloquear guardado y conservar última vista válida.
Guardar/recargar/Publicar y abrir acceso aparte para comparar. Restablecer un elemento
no afecta al otro; recuperar versión y guardar/publicar devuelve textos/estilos.

pnpm.cmd test:appearance pasa contrato13 y API27 con PostgreSQL temporal; incluye
migración sobre un borrador anterior, clientes antiguos, contraste del fondo y
recuperación de snapshots sin acceso. test:studio-preview2 mantiene encuadre y
formulario inerte sin asumir títulos originales. Identidad14, i18n4, navegación5,
disponibilidad3, tipos/build y revisión320px completan este incremento. Resultados
reales y límites en entrega22. No guardar configuraciones de prueba en la institución.

## Incremento24: composición del acceso

1. En Apariencia → Composición elige Una columna y mueve Tarjeta de entrada antes
   de Bienvenida con su botón o arrastrando el nombre en el panel. Orden DOM y móvil
   deben coincidir; el primer título pasa a h1 y el segundo a h2.
2. Abre Dentro de la bienvenida. Añade texto, muévelo, cambia es/en y oculta el arte.
   Un idioma vacío no muestra ese texto. El formulario siempre permanece disponible.
3. Guarda, recarga y publica; comprueba acceso real y login/destino de retorno.
4. Restablece composición, publica y recupera la revisión anterior desde historial.
   Guarda/publica la recuperación: debe restaurar orden, textos y visibilidad.
5. Prueba Móvil, Simplificar en móvil y viewport320; al añadir/eliminar/mover comprueba
   foco y anuncios. Mantén credenciales y temas reales fuera de las pruebas aisladas.

Resultado64 casos: contrato21, API29, i18n4, navegación5, previewHTTP2, disponibilidad3.
Tipos web/API y build completo correctos. Seis casos nuevos de contrato y dos de API;
se conserva prueba de política/CSRF/conflictos/auditoría/revocación. Evento de auditoría
de pruebas se identifica por versión, no por una fecha asumida como última. Browser
IAB: arrastre real, botones/teclado, contenido literal, ambos idiomas, publicación,
login/returnTo, reset/recuperación, pausa y móvil320 sin desbordar. No todas las suites
académicas, navegadores, lector de pantalla completo o teléfono físico. Entrega24.

## Incremento25: estilo del acceso

En Apariencia → Estilo del acceso elige Cristal y cambia forma, interior y separación.
Comprueba el lienzo, guarda/recarga y publica; compara con acceso real. Cambia el
orden en Composición: superficie y orden deben conservarse juntos. Restablecer
estilo debe conservar contenido/orden y Deshacer recuperar el estilo guardado.
Un título #767676 válido sobre sólido blanco debe impedir guardar en cristal;
usa un color oscuro o el original y comprueba que vuelve a ser válido.

Resultado70 casos: contrato25, API31, idiomas4, navegación5, previewHTTP2 y
disponibilidad3. Cuatro casos compartidos y dos de API añadidos: enumeraciones,
omisión histórica, copias independientes, contraste contextual, guardado/reinicio,
publicación/recuperación y rechazo atómico. Build completo final correcto.
Navegador IAB: formas por teclado, último lienzo válido ante color inválido,
guardar/recargar/publicar, composición preservada, acceso real y login con returnTo.
Formulario y panel320:305/305 sin desbordar; campos225×51.6px en acceso amplio móvil.
Opacidad final0.94/desenfoque18px/radios40px comprobados. Fallback, preferencias de
transparencia/colores forzados, todos navegadores/teléfono/lector de pantalla no
verificados exhaustivamente. Pruebas y archivos completos en entrega25.


## Incremento28: inicio personal

Abrir /administracion con una cuenta administradora o docente; /aula con una
cuenta estudiante activada y matriculada. Sin sesión, entrar por /acceso.

1. Comprobar saludo, institución y acciones correspondientes al rol. Sin cursos,
   debe aparecer un estado vacío real; sin fechas publicadas, la agenda lo indica.
2. Buscar nombre o código y pulsar Buscar. Probar un texto inexistente. El conteo
   y las tarjetas deben coincidir; la agenda no cambia por esos filtros.
3. Marcar la estrella de un curso, elegir Favoritos y recargar. El favorito se
   conserva para esa cuenta en ese navegador. Otra cuenta no lo hereda.
4. En Orden y presentación, alternar nombre/código y tarjetas/lista. Con más de20
   resultados, revisar Siguiente/Primera; búsqueda y favoritos reinician página.
5. Abrir un curso y volver. Comprobar datos de cuenta, idioma y cerrar sesión.
6. Publicar una tarea con fecha futura en un curso autorizado. Debe aparecer en
   Lo que viene. Borradores, unidades privadas y cursos sin acceso no aparecen.
   Revocar acceso y volver a consultar retira el curso y sus fechas. La agenda
   abre el curso y muestra fechas orientativas, sin estado de entrega.
7. Reducir a320/390px: una columna sin desbordamiento horizontal. Probar es/en,
   teclado y Preferencias de movimiento. No hay puntito decorativo de cabecera.

Comprobaciones reproducibles:

```powershell
pnpm.cmd test:home
pnpm.cmd test:i18n
pnpm.cmd --filter @auluniva/api exec node --test --test-concurrency=1 test/courses.test.mjs test/students.test.mjs test/teaching.test.mjs
pnpm.cmd typecheck
pnpm.cmd build
```

Ejecutar las suites de integración por archivo secuencialmente: las comprobaciones
existentes de bloqueo consultan pg_locks sin restringir la base de datos. El
detalle de resultados y límites de la entrega está en deliveries/28-personal-home.md.

## Incremento35 · Plazos opcionales

Guía actual e inventario: deliveries/35-assignment-schedules.md. Ejecutar
pnpm.cmd test:scheduling, test:submissions, test:assignments, test:students y test:i18n.
Los casos de API usan bases temporales. Se prueban huecos/solapamientos DST,
medias y cuartas horas, cruce de calendario, límites exactos, espera de bloqueo
que cruza cutoff, prioridad manual, versiones, recibos inmutables y rollback.
No modificar timeouts para acomodar pruebas. Revisión manual queda diferida.
La fixture identity-preview admite --students --schedules con tareas ficticias
abierta/tardía/cerrada; nunca aplicarla a la instalación habitual.
