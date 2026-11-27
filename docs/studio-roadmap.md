# Primer alcance de Auluniva Studio

Estado al16 de octubre de2026: incremento27 añade historial local Deshacer/Rehacer
para los ajustes existentes y las importaciones. Guardar conserva pasos, mientras
publicar/descartar/cargar comienzan otra base. No altera las versiones publicadas.
Revisar entrega27, incluido su límite de verificación visual, antes de continuar.

Estado al16 de octubre de2026: incremento26 añade transferencia del diseño por
JSON, con validación, revisión antes de reemplazar, exportación del editor y
persistencia/publicación existentes. No es un editor de CSS ni un backup del LMS.
Revisar entrega26 antes de ampliar Studio a otros elementos o código avanzado.

Estado al13 de octubre de2026: el responsable autoriza comenzar Studio tras revisar
el modelo de Moodle. Incremento21 implementa la primera base con lienzo del acceso,
los cinco ajustes institucionales vigentes, borrador compartido, publicación e
historial/recuperación como versión nueva. Guía/pruebas/inventario en entrega21 y
decisiones en ADR0024. No iniciar la siguiente ampliación sin revisión del responsable.
Las propuestas siguientes se conservan como referencia histórica y ruta futura.

Propuesta original del 11 de octubre de 2026 tras revisión20b. El responsable pide recuperar Apertura viva y saber
cuándo comenzar Studio. Ya existe base suficiente para proponerlo como siguiente
incremento; no depende de terminar todo el dominio de evaluación o asistencia.

## Base disponible antes del incremento21

Tema institucional persistente/versionado: color, fuente de títulos, formas,
lienzo y densidad. Componentes y estilos comunes consumen tokens. Apariencia
previsualiza en su página y permite guardar/cancelar; no publica borradores por
separado ni restaura versiones desde interfaz. Aula tiene cuatro módulos registrados,
nombre/orden/visibilidad y unidades/tareas reales. Composición no es autorización.
Pestañas, cabeceras y arte compartidos en revisión20b; es/en, teclado y Preferencias.

## Propuesta original de la primera entrega

- Un espacio de edición con panel y lienzo, usando vistas reales autorizadas y
  modos escritorio/móvil. Acceso público solo muestra identidad/tema públicos;
  datos privados mantienen comprobaciones del servidor.
- Seleccionar familias de elementos —títulos, superficies, controles— y editar
  propiedades del contrato vigente. Explicar cuando un cambio es institucional
  y afecta a varios elementos; no fingir edición individual si modifica un token.
- Borrador persistente separado del tema publicado; previsualizar antes de aplicar.
- Publicar con versión y permiso, conservar una configuración anterior y permitir
  restaurarla como revisión nueva. Resolver conflicto/resultado incierto sin
  sobrescribir un cambio de otra persona.

El diseño técnico y el inventario de esa entrega se revisarán antes de comenzar.
Hay que acordar la primera vista del lienzo y el alcance exacto de propiedades;
esta lista es propuesta, no una especificación ya aprobada para todos los módulos.

## Ampliaciones posteriores

1. Composición con bloques registrados y ubicaciones válidas, movimiento por
   teclado y arrastre complementario. Evolucionar el documento por curso existente
   sin cambiar los IDs de actividades o conceder autoridad por presentación.
2. Identidad institucional, variaciones adicionales de formas y materiales y
   nuevas propiedades tipadas de diseño. Datos de tema y contenido separados.
3. Modo avanzado para CSS/código de configuración: definir alcance, validación,
   recursos permitidos, previsualización y recuperación antes de ejecutarlo. No
   ofrecer un editor vacío sin publicación real ni aceptar JavaScript institucional
   arbitrario con acceso a sesiones. Glass/gooey/cuadrado son objetivos visuales
   editables, no funcionalidades académicas o permisos.
4. Campos personalizados con tipos/valores/versiones y reglas de lectura/edición
   propias. Nota oficial, matrícula y asistencia mantienen modelos y auditoría.

## Permisos y continuidad

appearance:update controla tema institucional; course:structure controla composición
del curso concedido. No convertir esos permisos en gestión de tareas, personas o
calificaciones. Editor autorizado no puede previsualizar información que su cuenta
no pueda leer. Roles por sector no conceden Studio institucional automáticamente.
Una institución por instalación y contexto explícito en documentos, revisiones y
eventos; no multitenancy completo. Mantener GPL-3.0-or-later/avisos, catálogos y
accesibilidad. Cada incremento se prueba y revisa antes de iniciar el siguiente.

## Estado del14 de octubre de2026: incremento22

El responsable autoriza continuar con edición de títulos/textos/estilos en vivo.
Dos elementos reales del acceso ya tienen copia es/en y tamaño/fuente/color del
título con herencia, contraste y publicación del documento completo. No edición
individual de cualquier página ni bloques todavía. Revisar entrega22 antes de
composición registrada/arrastre, nuevas propiedades o modo avanzado con CSS.
La vista estudiante y permisos académicos permanecen independientes de estos textos.

## Estado del 14 de octubre de 2026: incremento24

Tras alineación de títulos del23, el responsable pide un avance grande. Se entrega
composición registrada del acceso real: orden DOM de bienvenida/formulario, una o
dos columnas, partes visibles/reordenables y cuatro textos adicionales por idioma.
Botones y arrastre en panel, vista en vivo, publicación e historial comprobados.
Formulario/títulos permanecen presentes. No es edición libre de cualquier página.
Revisar entrega24 antes de añadir tipos/zonas, identidad o CSS. La expansión al
aula debe reutilizar su documento/permisos propios, sin convertir estilo en autoridad.

## Estado del 15 de octubre de 2026: incremento25

Estilo del acceso ya ofrece material sólido/cristal, formas y espacios acotados,
con lectura validada, vista en vivo y persistencia/historial reales. Conserva
composición por bloques y tema general. Revisar entrega25 antes de añadir materiales,
CSS/código avanzado, identidad subida o composición de otras páginas. No se ha
implantado un editor de CSS ni una biblioteca completa de estilos.

