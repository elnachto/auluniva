# ADR 0016: asignaturas separadas de cursos impartidos

Aceptada, 11 de octubre de 2026. Incremento 13.

## Contexto

El responsable pregunta si un docente crea su materia basándose en pensum y
horarios. Necesitamos distinguir definición académica, plan y espacio de enseñanza
sin imponer un modelo universitario a escuelas o formación independiente.

## Decisión

Crear subjects como catálogo institucional: UUID estable, nombre, código único
normalizado, descripción opcional, active y version. Creación, consulta y edición
institucionales por administrador con subject:read/create/update explícitos. No
delegar a responsables todavía: gestionar equipo docente no concede catálogo.
Inactivar conserva datos y código reservado. No borrar ni reutilizar códigos
automáticamente. Cambiar código no cambia UUID. Código no es credencial.

SubjectsModule no crea cursos, cuentas, horarios, matrículas ni relaciones
docentes. Validación pura reutiliza las reglas existentes de texto/código; tablas,
servicio y autorización son independientes. Códigos ASCII, contenidos Unicode.
Es/en para interfaz, fechas por idioma; datos institucionales sin traducción.

Migración 11: subjects y eventos con ámbito/FK institucional, permisos SQL
limitados. Guardado y evento en misma transacción; versión evita sobrescritura.
Revalidar sesión tras bloqueo compartido institucional para lecturas, exclusivo
para escrituras. Historial incluye valores académicos antes/después; evitar datos
personales en descripciones. Sin API de historial ni eliminación automática.

## Evolución prevista, todavía sin implementar

- Plan de estudios opcional y versionado: puede referenciar muchas asignaturas,
  con agrupación, requisitos y créditos según la institución. La misma asignatura
  puede participar en varios planes. No añadir estos campos obligatorios al catálogo.
- Oferta impartida: asignatura opcional, periodo, grupo/paralelo y asignación
  docente. El course actual podrá vincularse a una oferta manteniendo su ID y
  contenido; cursos independientes seguirán siendo válidos. No crear vínculos
  mediante coincidencia de nombre/código ni reinterpretar datos anteriores.
- Horario: eventos de una oferta, con zona horaria, recurrencia y excepciones;
  no propiedad permanente de la asignatura. LMS podrá funcionar sin horario.
- Docente: identidad verificada y autorización explícita sobre ofertas; no
  deducir cuenta, acceso a notas o permiso de creación de su registro/categoría.
- Organización: vínculos opcionales con áreas, admitiendo asignaturas compartidas
  y permisos por objeto. No imponer campus → facultad → carrera → asignatura.
- Cada relación futura conservará institución en FK compuesta. Varias instituciones
  requerirán contexto de instalación autorizado y pruebas cruzadas, sin confiar en
  un institutionId del cliente. No implementar multitenancy completo ahora.

## Consecuencias y límites

Los cursos actuales siguen funcionando independientemente. No se obliga a escoger
una asignatura para crear uno. Usuarios pueden probar catálogo real ahora; los
planes, ofertas, horarios, responsables del catálogo y cuentas docentes requieren
incrementos posteriores revisados, migraciones y políticas propias. No se promete
seguridad perfecta ni disponibilidad para producción por tener estas pruebas.
