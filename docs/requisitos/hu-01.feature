# language: es
@HU-01 @RF-02
Característica: HU-01 Acceder y cerrar sesión
  Como estudiante quiero acceder con mi cuenta y cerrar sesión para proteger mi información académica.

  Escenario: Acceso válido
    Dado que tengo una cuenta estudiantil activada
    Cuando inicio sesión con credenciales válidas
    Entonces recibo una sesión y puedo consultar mis cursos matriculados

  Escenario: Sesión revocada
    Dado que inicié sesión y luego cerré sesión
    Cuando reutilizo la cookie anterior en una operación privada
    Entonces el servidor rechaza el acceso sin devolver datos del aula
