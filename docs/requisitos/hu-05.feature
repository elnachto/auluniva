# language: es
@HU-05 @RF-14
Característica: HU-05 Consultar el calendario
  Como estudiante quiero consultar los plazos por curso en un calendario para organizar mis próximas actividades.

  Escenario: Agenda y mes
    Dado que tengo cursos matriculados con actividades publicadas y plazos configurados
    Cuando abro el calendario y alterno agenda y mes
    Entonces puedo identificar las fechas de las actividades accesibles

  Escenario: Filtrar por curso
    Dado que mi calendario contiene actividades de dos cursos
    Cuando selecciono uno de los cursos en el filtro
    Entonces la vista muestra los eventos correspondientes al curso seleccionado
