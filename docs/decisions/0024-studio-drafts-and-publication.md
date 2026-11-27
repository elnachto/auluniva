# ADR0024: borrador y publicación del primer Studio

Fecha: 13 de octubre de 2026. Apertura viva2.27. Implementación para revisión.

## Recorrido

Administración → Apariencia conserva su ruta y abre Studio. Selecciona Color,
Tipografía o Superficies en el panel, o usa los botones del lienzo. Son familias
globales: un cambio afecta a los elementos correspondientes de toda la institución,
no solo a un título o tarjeta individual. El lienzo usa AccessWelcome, LoginCard y
los mismos tokens/estilos que el acceso real; sus campos están inertes y no permiten
iniciar sesión. Su cabecera sustituye Preferencias por el selector de color y su
pie indica que es vista previa. No es una captura ni una maqueta de un curso.

Escritorio tiene un viewport real de1100px; Móvil390px. Se ajusta a escala al ancho
disponible y mantiene scroll interno. El panel conserva controles de tamaño normal,
incluido en móvil; ofrece las mismas selecciones sin depender del lienzo a escala.
La portada pública y los datos académicos conservan sus reglas.

1. Editar modifica solo el lienzo, sin afectar el tema del marco ni la instalación.
2. Guardar borrador lo conserva en PostgreSQL para retomarlo después.
3. Publicar exige un borrador guardado y sin cambios locales pendientes. La
   confirmación informa que afecta al acceso y al LMS. Crea una revisión nueva,
   actualiza el publicado y vacía el borrador en la misma transacción.
4. Recuperar en Versiones publicadas prepara una configuración en el editor.
   Guardar y Publicar crean otra versión; no se borra ni se rebobina el historial.
5. Deshacer vuelve al borrador guardado, o al publicado si no hay borrador.
   Descartar borrador es compartido y pide confirmación. Consultar estado y salir
   a otra sección descartan cambios locales; guardar antes de salir los conserva.

## Persistencia y autoridad

La migración19 agrega appearance_drafts, appearance_revisions y
appearance_draft_events, siempre con institution_id. Hay un borrador compartido
por institución, no uno por persona. version del publicado y version del borrador
son independientes; base_version identifica el publicado sobre el que se revisó.
Un borrador vacío conserva su contador para que no haya reutilización de versiones.

La migración conserva el tema previo y agrega una revisión de su configuración
vigente si existe. No reconstruye todas las ediciones históricas anteriores a
Studio. Una instalación sin tema guardado empieza en defaults/versión0; el botón
de valores predeterminados permite prepararlos otra vez.

GET appearance/studio y GET appearance/revisions requieren appearance:read.
PATCH appearance/draft, POST appearance/draft/publish y
POST appearance/draft/discard requieren appearance:update, origen y cabecera
propia. El contexto se resuelve desde la sesión; no admite IDs institucionales,
actores, CSS, HTML, URLs o permisos en el documento visual.
GET appearance público continúa entregando solamente el publicado.

Publicado/borrador comparten el bloqueo institucional previo. La sesión y sus
permisos se vuelven a comprobar después de esperarlo, incluida caducidad de reloj
real. No se conceden privilegios SQL de edición sobre sesiones/pertenencias para
hacer bloqueos de filas. Una revocación posterior al punto de revalidación conserva
la ventana habitual de una operación en curso; no se promete revocación instantánea
a mitad de una transacción ni seguridad absoluta.

Publicado, revisión y eventos se confirman juntos. El runtime tiene SELECT/INSERT
de revisiones, sin UPDATE/DELETE; los eventos solo INSERT. El borrador permite
actualizar únicamente su configuración, base, contador y fecha. No hay DELETE.
No equivale a auditoría inmutable frente al propietario SQL o credenciales de API.

Versiones obsoletas y resultados de red inciertos bloquean nuevos intentos hasta
Consultar estado. Si un cliente anterior publica por PATCH appearance, registra
una revisión y deja el borrador intacto con base obsoleta: revisarlo y guardar de
nuevo es una elección explícita antes de publicar. El contrato de tema sigue en2,
con los mismos cinco ajustes; no se añade otro esquema de bloques en esta entrega.

Historial ordenado por versión descendente, páginas de20 y cursor before.
Solo configuraciones/fechas/versiones autorizadas; sin actores ni datos personales.
La restauración revalida la configuración por la misma escritura del borrador,
sin crear una ruta que publique directamente una revisión arbitraria.

## Lienzo y límites

/vista-previa/apariencia es una ruta pública sin usuarios ni llamadas a identidad,
con los campos sin name y readOnly dentro de una región inert. Solo esta ruta
acepta SAMEORIGIN/frame-ancestors self. Acceso, administración y demás rutas
conservan DENY/frame-ancestors none. Es una vista de código confiable de la app:
el iframe no es una frontera de aislamiento para CSS/JS institucional futuro.

Mensajes entre editor/lienzo verifican origen, ventana emisora, familia y contrato
visual. Solo proyectan tokens conocidos. El iframe no transmite ni solicita
credenciales, contenido privado o ejecución de código. Es/en y movimiento compartido
con Preferencias/sistema. Si no llega la confirmación del lienzo se ofrece reintento.

No CSS libre, fuentes nuevas, glass/gooey, arrastre, bloques nuevos, propiedades
individuales, archivos de marca, campos académicos, entregas o notas. No nueva
delegación por sector ni multitenancy. Otra pestaña recibe el tema publicado
al recargar; no sincronización instantánea del publicado ni borradores por persona.
El historial comienza con la migración y guarda todas las publicaciones siguientes;
las versiones antiguas del esquema de tema necesitarán adaptador al ampliarlo.

## Probar localmente

En esta instalación se aplicó la migración19 y se comprobó que el tema previo se conserva.
En otra copia, con Docker operativo, detener desarrollo y ejecutar:

    pnpm.cmd db:migrate
    pnpm.cmd dev

Desde otra terminal:

    pnpm.cmd test:appearance
    pnpm.cmd test:studio-preview
    pnpm.cmd test:i18n
    pnpm.cmd test:session-navigation

Entrar en http://127.0.0.1:3000/acceso y abrir Apariencia.
Cambiar color, comprobar que solo cambia el lienzo y Guardar borrador.
Recargar y comprobar que sigue; abrir el acceso en otra pestaña para comprobar
que conserva el publicado. Publicar, recargar el acceso y comprobar el cambio.
Publicar un segundo estilo y recuperar el primero, guardarlo y publicarlo de nuevo.
Probar selección desde el lienzo/panel, Móvil, idioma y Preferencias.
Con dos editores abiertos, guardar en uno y después en el otro: el segundo debe
mostrar conflicto y conservar lo escrito hasta consultar de nuevo.

Para probar sin aplicar un cambio a tu institución, limitarse a editar y Deshacer
o a guardar y descartar el borrador. Publicar cambia la instalación.
La prueba API usa bases temporales propias, no cuentas ni temas reales.

