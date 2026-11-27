# ADR0021: identidad estudiantil y matrícula por curso

2026-10-11. Implementado para revisión del incremento18.

Continuación autorizada después de tareas. Primera cuenta estudiantil real y acceso
matriculado, separado del preview administrador. Pertenencia student nueva y explícita,
cuenta nueva por invitación privada. No vincular identidad por coincidencia de correo
ni modificar clave activa. Directorio/matrícula solo student:read/manage administrativo.
No ampliar capacidades de docentes/responsables; preservarlas al migrar.

StudentsModule conserva cuenta, invitación, matrícula y eventos. Activación reutiliza
contraseñas/CSRF/límites, función estrecha72h/hash/consumo único. API comprueba matrícula
viva por objeto en CoursesService/withCourseAccess, filtrado antes de páginas20 y
revalidación tras bloqueo. Lectura publicada sin preview, edición, pares o directorio.
Sesión sin matrícula sigue válida con lista vacía. Suspender matrícula retira solo
ese curso; suspender cuenta elimina sesiones. Restaurar conserva matrículas, no
sesiones eliminadas. Contexto inmutable/versiones/eventos/FKs/SQL limitado.

Matrícula actual al contenido común del curso, independiente de jerarquía, grupos,
periodos o pensum. No fingir separación estudiantil por grupo. Antes de entregas,
notas o listado docente definir relación/autoridad propia y migrar sin ampliaciones
silenciosas. Identificadores estables permiten añadir relación opcional por grupo.
Un rol por pertenencia actual; futuro multirrol requiere afiliaciones/capacidades
separadas, aceptación y revocación, sin inferir por correo. Varias instituciones
requieren resolvedor autorizado/aislamiento, no solo columna institution_id.

/aula comparte tema/controles/movimiento y componentes de Inicio, Cursos y lectura.
Login devuelve destino seguro según rol; shell evita montar administración para
estudiante. /activar-estudiante comparte formulario de activación. es/en, contenido
institucional literal, fechas locales y móviles. No estilos locales o dependencia.
Doce pruebas nuevas reales y navegación por rol. Guía students.md/entrega18.
Sin correo verificado/automático, MFA, recuperación, doble rol, eliminación/retención,
importaciones, grupos privados, entregas/notas o revisión externa todavía.
