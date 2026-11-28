# language: es
@HU-04 @RF-13
Característica: HU-04 Consultar Mis notas
  Como estudiante quiero consultar Mis notas para conocer mis resultados y el promedio disponible del curso.

  Escenario: Notas propias
    Dado que estoy matriculado en un curso con calificaciones publicadas
    Cuando abro Mis notas
    Entonces veo mis resultados y el promedio calculado según las categorías del curso

  Escenario: Resultados restringidos
    Dado que un cuestionario tiene resultados todavía ocultos por su política
    Cuando consulto Mis notas
    Entonces no recibo el puntaje restringido antes del momento autorizado
