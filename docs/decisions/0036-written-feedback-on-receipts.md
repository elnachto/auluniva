# ADR0036 · Devolución escrita separada del recibo

21 de octubre de2026. Incremento33, implementado para revisión del responsable.

## Decisión

Tras respuestas32, el responsable autoriza continuar. Añadir primera devolución
escrita, sin notas o nuevo motor de evaluación. Una publicación por entrega final,
con tabla propia y FK institucional/curso/tarea/entrega y autor. No actualizar el
recibo estudiantil inmutable. Texto literal hasta4.000 unidades UTF-16 y fecha DB.
Actor resuelto desde sesión viva, nunca payload. Mismo curso implica revisión de
sus grupos compartidos; no fingir una segmentación privada por grupo.

## Permisos y evidencia

submission:feedback es independiente de submission:review y assignment:manage;
requiere review en la misma concesión y al operar. Migración amplía allowlist sin
ampliar grants docentes existentes. Administración contiene la nueva capacidad
explícita; no un comodín. Preview y estudiantes no publican. Consulta propia del
estudiante agrega solo su devolución y recepción agrega las de su página elegible,
sin correos. Nombre actual del autor y su ID estable solo en SQL/eventos.

Publicación y evento en transacción con bloqueo común y autorización revalidada.
Trigger rechaza comentarios sobre borradores o contexto ajeno. Runtime no puede
UPDATE/DELETE devoluciones; propietario SQL/infraestructura siguen en frontera de
confianza. Unicidad evita sobrescritura; mismo autor/texto reintenta con mismo recibo
de comentario, otro contenido/autor recibe409. Evento conserva referencias y
versión, no comentario. No cambios de texto/fecha/version/snapshot de la respuesta.

## Experiencia y límites

Publicar es inmediato y definitivo en esta etapa; no borrador persistente, edición,
retiro, calificación, segunda devolución, autosave, archivo o envío por correo.
Texto pendiente solo en memoria del diálogo. Cierre/Escape avisa y restaura foco;
resultado incierto bloquea nuevas publicaciones hasta consultar lo confirmado.
Una consulta reemplaza estado local; copiar aparte lo pendiente que se quiera guardar.
Interfaz es/en y tokens/movimiento existentes; contenido institucional literal.

Devolución permanece si se suspende matrícula o archiva tarea; consulta estudiantil
sigue necesitando cuenta/matrícula/publicación vigentes. No retención o exportación
personal automáticas. Futuras correcciones serán revisiones o retiros auditados,
sin alterar en silencio autor/comentario/hora previos. Notas con entidad, permisos,
escala y auditoría propios. Preparar institución y relaciones antes de evolucionar
multitenancy; este incremento mantiene una institución por instalación. Pruebas,
recorridos y archivos en entrega33. Esperar revisión antes de continuar.
