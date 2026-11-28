# language: es
@HU-08 @RF-13
Característica: HU-08 Exportar el libro de calificaciones
  Como docente quiero exportar el libro de calificaciones a CSV para revisar los resultados en una hoja de cálculo.

  Escenario: Exportación válida
    Dado que tengo los permisos requeridos para consultar y exportar las notas de un curso
    Cuando solicito exportar el libro de calificaciones
    Entonces recibo un CSV con BOM UTF-8 y separador punto y coma que corresponde al curso autorizado

  Escenario: Sin capacidad de revisión
    Dado que solo tengo lectura del curso sin capacidad para revisar entregas
    Cuando intento exportar las notas de los estudiantes
    Entonces el servidor deniega la exportación de los resultados ajenos
