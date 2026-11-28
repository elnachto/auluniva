# language: es
@HU-06 @RF-12
Característica: HU-06 Consultar materiales
  Como estudiante quiero descargar materiales publicados para estudiar los recursos del curso al que pertenezco.

  Escenario: Descarga autorizada
    Dado que tengo matrícula activa y un material de archivo publicado
    Cuando solicito descargar el archivo desde el curso
    Entonces la API autoriza la descarga y devuelve el material

  Escenario: Objeto ajeno
    Dado que no tengo acceso a otro curso
    Cuando solicito un archivo de ese curso usando su identificador
    Entonces el servidor rechaza la solicitud sin entregar el archivo
