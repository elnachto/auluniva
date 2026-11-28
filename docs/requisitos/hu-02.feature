# language: es
@HU-02 @RF-08 @RF-09
Característica: HU-02 Entregar una tarea
  Como estudiante quiero guardar y enviar mi tarea para presentar una evidencia de mi trabajo dentro del plazo.

  Escenario: Confirmar una entrega
    Dado que tengo matrícula activa y una tarea publicada que admite respuestas
    Cuando guardo mi borrador y confirmo el envío definitivo dentro del plazo autorizado
    Entonces obtengo un recibo con el contenido enviado y los adjuntos congelados

  Escenario: Recepción cerrada
    Dado que una tarea tiene cerrada la recepción y mi respuesta sigue en borrador
    Cuando intento enviar la respuesta
    Entonces el servidor rechaza el envío y no crea un recibo final
