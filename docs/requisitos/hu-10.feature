# language: es
@HU-10 @RF-04 @RF-20
Característica: HU-10 Asignar plantillas de acceso docente
  Como administrador quiero asignar plantillas de acceso por curso para conceder a cada docente las capacidades que necesita.

  Escenario: Plantilla Solo lectura
    Dado que administro un curso y tengo un docente activado al que asignar acceso
    Cuando selecciono Solo lectura y confirmo la concesión
    Entonces el docente puede leer ese curso sin obtener capacidades de edición ni de calificación

  Escenario: Alcance de Auxiliar
    Dado que selecciono la plantilla Auxiliar para una concesión docente
    Cuando reviso las capacidades antes de guardar
    Entonces puedo conceder revisión y calificación sin conceder gestión de cuestionarios ni edición de la estructura del curso
