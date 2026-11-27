# ADR 0040: administración a escala (docentes sin área, lotes y cursos vinculados)

Estado: aceptada en la rama ronda2/admin, pendiente de revisión del orquestador.
Fecha: 27 de noviembre de 2026.

## Contexto

La auditoría (C1, C2, C3, C6) mostró que dar de alta un docente exigía crear antes
un área, que invitaciones y matrículas eran de una en una y que los cursos no se
relacionaban con asignaturas ni periodos. El inicio de administración no mostraba
datos útiles.

## Decisiones

1. `teachers.unit_id` admite `NULL`. `POST /teaching/directory` crea en una sola
   transacción el registro docente sin área, el usuario, la membresía `staff`, la
   cuenta docente, la invitación (72 h) y los eventos `teacher.created` y
   `account.invited`. Exige rol de administración con `teaching:manage` y
   `teacher:manage`. El alcance por áreas sigue funcionando: un docente sin área
   no aparece en listados delegados por área, solo en la administración global.
2. Una concesión por curso puede crearse para una cuenta docente aún no activada.
   No tiene efecto hasta la activación porque la sesión exige `activated_at`; la
   proyección añade `pending` y la interfaz lo explica. Antes devolvía 409.
3. Las plantillas Titular, Auxiliar y Solo lectura son conjuntos de capacidades
   definidos en el cliente (`lib/teaching-templates.ts`). El servidor sigue
   validando capacidades individuales; no hay una entidad «plantilla» persistida.
   La validación del servidor y del cliente aceptan ahora `quiz:manage` y
   `quiz:grade`, que la base ya permitía.
4. Lotes (`/teaching/directory/batch`, `/students/accounts/batch`,
   `/students/enrollments/batch`, `/subjects/batch`) con `dryRun`. La vista previa
   no escribe nada. La confirmación crea solo las filas válidas en una
   transacción con el bloqueo institucional y devuelve un resultado por fila
   (`name`, `email`, `duplicate`, `taken`, `exists`, `notFound`, `inactive`).
   Máximo 200 filas (300 asignaturas). Una sola contraseña provisional aleatoria
   por lote evita 200 cálculos scrypt; nadie puede entrar sin activar la cuenta.
5. `courses.subject_id` y `courses.period_id` son claves opcionales con FK
   compuesta por institución. Solo administración puede cambiarlas; un docente con
   `course:update` puede editar nombre y descripción, pero no la vinculación.
   `GET /courses?periodId=<uuid>|none` filtra. Los grupos docentes existentes
   (`teaching_groups`) no cambian: siguen pudiendo apuntar a un curso.
6. `GET /courses/summary` (solo administración) calcula totales y actividad a
   partir de las tablas de dominio. Las tablas de eventos siguen siendo de solo
   inserción para el rol de la aplicación; no se amplían permisos de lectura.

## Consecuencias

- Una institución puede incorporar un paralelo de 40 estudiantes y su equipo
  docente desde dos archivos CSV y una selección múltiple.
- Las invitaciones siguen sin enviarse por correo: la administración copia los
  enlaces (uno a uno o todos con nombre y correo). El envío por correo requiere
  configurar un operador de correo y queda fuera de este bloque.
- Evolución multiinstitución: todas las consultas nuevas filtran por
  `institution_id` de la sesión y las FK son compuestas, sin multitenancy completo.
