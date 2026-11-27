# ADR0029: deshacer y rehacer en Studio

Fecha: 16 de octubre de2026. Incremento27; implementación para revisión.

## Decisión y alcance

El responsable pide continuar Auluniva después de la defensa escrita. Studio
incorpora un historial local de edición, distinto de Versiones publicadas. Permite
deshacer/rehacer tema, textos es/en, composición, superficie, importación,
restablecimiento y recuperación de una publicación dentro del editor.

Hasta50 pasos con snapshots JSON independientes. Una escritura consecutiva del
mismo campo de texto/color se agrupa si transcurren como máximo750ms entre cambios.
Un cambio de idioma/campo, cambios múltiples o una acción explícita separan el
paso. Importar un archivo es una acción completa. Un cambio nuevo después de
Deshacer descarta la rama Rehacer; una acción sin cambios no añade un paso.
Los valores temporalmente inválidos también se pueden recuperar: no se ocultan
ni se normalizan como configuraciones válidas. El lienzo conserva su última vista
válida mientras los controles muestran el error y bloquean guardar/publicar.

## Guardado y publicación

Guardar borrador conserva el historial local y acepta la configuración normalizada
que devuelve el servidor. Es posible Deshacer después de guardar: prepara cambios
locales respecto al borrador, sin modificarlo hasta guardar de nuevo. Rehacer puede
volver al borrador guardado. Publicar, Descartar y Consultar estado/recargar crean
una base limpia. La navegación o desmontaje elimina la memoria del editor.

La antigua acción Deshacer cambios locales pasa a llamarse Volver al borrador
guardado o Volver al diseño publicado. Su efecto es el mismo y ahora constituye
una acción recuperable por Deshacer. Volver al diseño de Auluniva también lo es.
Las versiones publicadas conservan recuperación e historial persistente actuales.

## Interacción y autoridad

Botones Deshacer/Rehacer, desactivados si falta un paso, durante carga/guardado,
conflicto/resultado incierto o confirmación. Mensajes, grupo y ayudas en es/en;
controles y tokens existentes, sin nuevos movimientos automáticos.

Atajos: Ctrl/Meta+Z para Deshacer; Ctrl/Meta+Mayús+Z o Ctrl+Y para Rehacer. Los
eventos atendidos, composición IME y Alt se ignoran. Los campos input/textarea/select
y contenido editable conservan su manejo nativo; no se captura el teclado de
otros documentos ni del iframe. Los botones siguen disponibles fuera del lienzo.

El historial existe solo en memoria; no va a PostgreSQL, localStorage, URL,
exportación o mensajes al iframe. Solo los ajustes presentes se envían al lienzo
y, mediante Guardar, a la API. La API sigue validando sesión, institución, permisos,
contraste y versiones. Deshacer no concede autoridad ni revierte datos académicos.
Sin migraciones, dependencias o permisos nuevos; una institución por instalación.

La lógica se prueba sin navegador. La revisión visual y el teclado nativo quedan
pendientes por un fallo de arranque de la herramienta de navegador, documentado
en entrega27. No se afirma verificación visual/móvil/lector de pantalla de esta
entrega ni una pila de deshacer persistente entre sesiones.
