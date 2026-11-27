# ADR0032: matrícula individual revisada desde integrantes

2026-10-17. Implementado para revisión del incremento30.

El grupo29 organiza estudiantes y no concede acceso. Añadimos una acción explícita
por integrante para crear o restaurar su matrícula en el curso vinculado, con
revisión de persona, curso y efecto antes de confirmar. Agregar/retirar pertenencia
continúa sin crear o suspender matrículas. No matriculación masiva en esta etapa.

POST /api/v1/academics/groups/:groupId/members/:id/enrollment exige sesión
administrativa y capacidad group:enrollment:manage en el guard. El servicio exige
también group:members:manage y student:manage, y revalida sesión tras adquirir el
bloqueo institucional exclusivo común. No delegación por cargos o apariencia.

Contrato estricto: courseId, groupVersion, memberVersion y enrollment (null para
creación o id/version de la matrícula suspendida revisada). Resuelve grupo y
pertenencia en la institución de la sesión; exige grupo, pertenencia y cuenta
activos, curso vinculado idéntico al revisado y versiones actuales. Una referencia
ajena y una ausente responden igual. Estado distinto al revisado devuelve409, sin
upsert, sustitución o activación silenciosa de una matrícula existente.

Una cuenta pendiente sí puede matricularse, pero debe activarse para entrar. No se
modifica identidad, invitación, pertenencia o roles. Cursos compartidos conservan
una única matrícula por cuenta/curso; restaurar conserva su id y aumenta versión.
Retirar pertenencia o desactivar grupo no suspende la matrícula independiente.

StudentsService y GroupMembersService reutilizan dos operaciones internas de
persistencia de matrículas. No son entradas públicas: el llamador autoriza y mantiene
la transacción y el bloqueo. Se conserva el contrato de las rutas anteriores.
Escritura y student_events atómicos; las acciones desde grupo añaden source con
groupId/memberId a changes, sin duplicar nombres, correos o secretos. Sin migración
o ampliación de privilegios SQL. Datos nuevos de lectura: versión del grupo,
accountActive y referencia mínima de matrícula para preparar la revisión.

La interfaz conserva una captura del contexto revisado y no la sustituye por datos
nuevos mientras confirma. Doble envío bloqueado; conflicto/fallo incierto exige cerrar
y revisar de nuevo. Pausa refresco local durante formularios; el shell sigue
comprobando sesión/foco/caducidad y el servidor revalida cada operación. Foco vuelve
al control original o a Editar de la misma persona si Matricular desapareció.

Desplegar API antes que web para que la proyección ampliada esté disponible.
Futuro masivo necesita revisión acotada, estados/versiones por matrícula y política
clara de fallos parciales; no inferir consentimiento desde pertenencias. No aislamiento
de contenido/notas/entregas por grupo, multitenancy o permisos delegados nuevos.
Resultados exactos y límites en diario y entrega30.
