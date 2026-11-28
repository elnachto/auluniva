# language: es
@HU-09 @RF-06 @RF-19
Característica: HU-09 Importar estudiantes por CSV
  Como administrador quiero importar estudiantes mediante CSV con vista previa para reducir el registro manual y detectar errores antes de confirmar.

  Escenario: Vista previa sin escritura
    Dado que tengo permiso para gestionar estudiantes y un CSV con filas válidas e inválidas
    Cuando ejecuto la vista previa de importación
    Entonces obtengo resultados por fila sin crear cuentas ni invitaciones

  Escenario: Confirmar filas válidas
    Dado que revisé un lote con una fila válida nueva y otra con correo inválido
    Cuando confirmo la importación
    Entonces se crea la cuenta e invitación de la fila válida y la fila inválida se informa sin crearla
