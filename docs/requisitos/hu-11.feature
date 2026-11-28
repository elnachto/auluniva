# language: es
@HU-11 @RF-17
Característica: HU-11 Personalizar con Studio
  Como administrador quiero previsualizar y publicar la apariencia institucional para adaptar la identidad del aula a mi universidad.

  Escenario: Borrador separado del publicado
    Dado que tengo permiso de apariencia y un tema publicado
    Cuando modifico un color permitido en el borrador de Studio
    Entonces veo el cambio en la previsualización sin cambiar todavía el tema público

  Escenario: Publicación controlada
    Dado que revisé un borrador válido y su versión sigue vigente
    Cuando confirmo la publicación con permiso de actualización
    Entonces el tema validado se publica y queda registrada una revisión
