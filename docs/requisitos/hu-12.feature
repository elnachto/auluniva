# language: es
@HU-12 @RF-15 @RF-16
Característica: HU-12 Participar en un foro
  Como estudiante quiero responder en el foro de consultas para resolver dudas con mi curso.

  Escenario: Conversación habilitada
    Dado que tengo acceso a un foro de debate y el tema está abierto
    Cuando envío una respuesta válida
    Entonces la respuesta aparece en el hilo con mi autoría

  Escenario: Anuncios de solo lectura
    Dado que accedo como estudiante a un foro de anuncios
    Cuando intento crear un tema o una respuesta
    Entonces el servidor rechaza la escritura del estudiante en ese foro
