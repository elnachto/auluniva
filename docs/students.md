# Estudiantes y matrícula en cursos

Desde incremento34, una tarea puede cerrar manualmente su recepción sin desaparecer.
Tu respuesta muestra el borrador guardado como texto o el recibo/devolución, según
corresponda. Cerrar bloquea guardados/envíos nuevos; una página antigua recibe aviso
y permite copiar texto pendiente antes de consultar. Reabrir conserva lo guardado y
requiere revisar/guardar con la versión vigente antes de enviar. No convierte una
respuesta final en editable ni concede lectura de compañeros. Entrega34.

Desde incremento33, Tu respuesta muestra también la devolución publicada por el
personal autorizado, con nombre del autor y fecha localizada. Solo se recibe la
correspondiente al recibo propio; no comentarios de otras personas. La respuesta
original conserva texto, fecha e instrucciones. Sin nota, edición, correo o nueva
capacidad estudiantil. Sigue requiriendo matrícula/cuenta y publicación vigentes.
Guía de revisión: entrega33 y [respuestas](submissions.md).

Desde incremento32, el estudiante matriculado puede abrir Tareas → Tu respuesta,
guardar texto privado y enviarlo definitivamente. Ver como estudiante no permite
enviar ni crea una matrícula. Sin notas o adjuntos. Fechas orientativas. El personal
solo ve respuestas enviadas con permiso explícito por curso; no obtiene directorio
de pares. Guía vigente: [respuestas](submissions.md) y entrega32.

Incremento18. Una institución por instalación, datos persistentes, sin dependencias
nuevas. Estudiante, docente y administrador son accesos distintos; no se registra
una persona en un servicio central de Auluniva.

## Cómo usarlo

1. Entra como administrador y abre Estudiantes → Invitar estudiante. Escribe nombre
   y un correo nuevo que controles para la revisión. Confirma la identidad antes
   de compartir enlaces con otras personas. Crea la invitación, copia el enlace
   privado y consérvalo: solo se muestra al emitirlo. No se envía correo automático.
2. La persona abre /activar-estudiante#token, elige contraseña propia de15–128
   caracteres y la confirma. El fragmento se retira de la URL; recargar antes de
   terminar exige abrir de nuevo el enlace original. Dura72horas/consumo único.
3. En Cursos → abrir curso → Estudiantes de este curso → Matricular estudiante,
   busca y elige cuenta. Puede estar pendiente de activar; acceso comienza tras
   activación. No hay autoinscripción, enlace público o entrada por código del curso.
4. En otra sesión/navegador, entra como estudiante en /acceso. Abre su /aula y Mis
   cursos: solo cursos matriculados. El curso muestra descripción y anuncios/tareas
   publicados; sin borradores, archivadas, administración o directorio de compañeros.
5. Revisar matrícula → desmarcar habilitada → Guardar retira ese curso y conserva
   otros. Cuenta y acceso → desmarcar cuenta habilitada suspende todo el acceso y
   elimina sesiones. Restaurar conserva matrículas previas y exige nueva entrada
   si se eliminaron sesiones. Revisar matrículas antes de restaurar.
6. Una cuenta pendiente suspendida pierde su invitación. Después de restaurar,
   Generar nueva invitación emite otro enlace e invalida el anterior. No recupera
   contraseña de cuentas activadas. Si se pierde el enlace recién emitido, reemitir.

Crear cuentas/matrículas conserva registros. No hay borrado. En esta instalación
no se introdujeron estudiantes ficticios de la revisión; usa datos de prueba que
quieras conservar y adapta operador/privacidad antes de recibir personas reales.

## Alcance y permisos

student:read/manage solo administración explícita. Docentes y responsables no
reciben directorio, matrículas o delegación por gestionar un curso/sector.
Una cuenta student activa/activada recibe session:read/course:read/submission:write; cada objeto
requiere matrícula activa. No preview/update, announcement:manage/assignment:manage,
acceso a pares o autoridad por cargo/CSS. Sin matrícula puede entrar y ve lista vacía.
Session agregado permite pedir datos; la API comprueba relaciones y filtra antes
de paginar20. Revalida sesión/objeto después del bloqueo institucional común.

Matrícula al curso completo: si varios grupos comparten curso, comparten el contenido
publicado. No atribuye carrera, periodo, grupo, horario, sede o plan ni permite leer
datos privados de otros grupos. Antes de entregas/notas/roster docente definir
ámbitos por grupo/estudiante y permisos propios. Las respuestas32 se limitan al
autor y tarea de curso; las calificaciones siguen pendientes.

Una identidad nueva por invitación; correo existente se rechaza sin vincular,
cambiar nombre/clave ni ampliar permisos. No verificación de propiedad de correo,
MFA, recuperación, edición de nombre/correo, importación masiva, autoinscripción,
doble rol o vinculación a cuentas existentes. Introducir roles múltiples requerirá
separar afiliaciones/capacidades, consentimiento y revocación verificables; no
promover automáticamente por correo. Una institución; institution_id/FKs preparan
evolución, no constituyen multitenancy completo.

## Datos y contrato

student_accounts/invitations/course_enrollments/student_events, FKs institucionales
y relación inmutable cuenta/curso. Estado/versiones y eventos atómicos. Eventos
con actor/contexto/estado/versiones/fecha, sin nombre/correo/token/contraseña.
No historia consultable, eliminación, retención automática o recuperación de versión.
Runtime SQL no mueve contexto, borra registros, lee/edita historia ni actualiza
contraseñas directamente; activación con función estrecha SECURITY DEFINER,
search_path fijo y sin EXECUTE público. Contraseñas scrypt, tokens solo hash.

GET /students/accounts: q/after; POST: name/email. PATCH /accounts/:id: active/version.
POST /accounts/:id/invitation: version. POST /activate: token/password, público con
origen/CSRF/límites. GET /enrollments: courseId/after; POST: accountId/courseId;
PATCH /enrollments/:id: active/version. Página20, búsqueda literal, sin campos extra.
La pertenencia procede del servidor. 409 requiere reconsulta; escritura no confirmada
no se reenvía sin consultar. Cookies/sesiones siguen el mecanismo existente.

## Comprobación

pnpm.cmd test:students, test:i18n, test:session-navigation y test:assignment-dates.
Probar pasos anteriores, es/en,320px/Escape, retorno al curso tras login y dos
pestañas editando la misma matrícula: solo primera guarda, segunda exige reconsulta.
Intentar otro curso por URL debe resultar no disponible. Pruebas aisladas comprueban
revocación mientras espera, SQL y rollback; no garantías de cero vulnerabilidades.
Resultados/inventario en [entrega18](deliveries/18-students-and-enrollments.md).

Incremento19: el aula real usa la composición guardada del curso y abre su primera
sección visible. Unidades solo publicadas; no borradores/archivadas/gestión. Secciones
pueden renombrarse/reordenarse/ocultarse, pero ocultar no revoca lectura en la API.
Unidades no están vinculadas todavía a tareas/grupos. Guía course-structure.md.

## Incremento35 · Plazos visibles en el aula

Tareas con horario muestran zona, límite y cierre; las demás conservan su fecha
orientativa. Durante el margen se permite entregar con atraso; desde el cierre
no se guarda ni envía. El reloj de PostgreSQL decide. Texto local pendiente no se
borra al avanzar el estado visible; queda para copiar. El recibo muestra estado y
plazos originales, incluso tras editar la tarea. La agenda muestra próximo límite
o cierre y filtra acceso, pero no es una lista de pendientes personales. Guía35.
