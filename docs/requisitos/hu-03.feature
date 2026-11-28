# language: es
@HU-03 @RF-11
Característica: HU-03 Rendir un cuestionario con tiempo del servidor
  Como estudiante quiero rendir un cuestionario con un límite de tiempo controlado por el servidor para ser evaluado con reglas consistentes.

  Escenario: Inicio explícito
    Dado que tengo matrícula activa y un intento disponible de un cuestionario abierto
    Cuando consulto la pantalla previa y después confirmo el inicio
    Entonces la consulta previa no crea intentos y el inicio devuelve el intento con su fecha límite y la hora del servidor

  Escenario: Plazo vencido
    Dado que la fecha límite del intento ya venció según el servidor
    Cuando cambio el reloj del navegador e intento guardar una respuesta
    Entonces el cambio local no amplía el plazo y el servidor no acepta una nueva respuesta fuera de tiempo
