# language: es
@HU-07 @RF-10
Característica: HU-07 Calificar con J/K/N
  Como docente quiero recorrer entregas con J y K y abrir la nota con N para corregir con menos interacciones.

  Escenario: Atajos de corrección
    Dado que tengo permisos de revisión y calificación y hay entregas finales seleccionables
    Cuando pulso J para avanzar y K para retroceder fuera de campos de escritura y pulso N
    Entonces se seleccionan las entregas correspondientes y se abre el formulario de nota

  Escenario: Escribir sin activar atajos
    Dado que estoy escribiendo en un campo del formulario de corrección
    Cuando introduzco las letras J, K y N
    Entonces las letras se escriben sin cambiar de entrega ni activar la apertura de nota
