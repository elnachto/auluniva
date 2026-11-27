# Incremento29: integrantes de grupos

La administración puede agregar estudiantes por grupo, retirar/restaurar su
pertenencia y distinguirla del acceso al curso. Se conservan las matrículas,
cuentas y cursos existentes. Solo el administrador tiene estas capacidades ahora.

## Cómo probar

1. Abre http://127.0.0.1:3000/administracion/planificacion con tu cuenta administradora.
   Si no tienes grupos, crea una asignatura y luego un grupo; periodo y curso son
   opcionales. Usa las cuentas del directorio de Estudiantes.
2. Abre **Integrantes → Agregar estudiante**, busca una cuenta y guarda. Verás su
   pertenencia y acceso al curso por separado. Una cuenta pendiente también puede
   pertenecer al grupo; esto no activa su cuenta ni la matricula.
3. Edita y desmarca **Forma parte del grupo**. Guarda y vuelve a editar para
   restaurarla. Si ya tenía matrícula, seguirá matriculada al retirar pertenencia.
4. Si hay curso vinculado, **Ir al curso y sus matrículas** permite administrar el
   acceso desde la sección de matrículas del curso. Regresa y consulta de nuevo.
5. Intenta incorporar dos veces la misma cuenta: debe pedirte revisar/restaurar su
   pertenencia existente, sin duplicarla. Revisa también teclado, móvil y English.

Arranque si hace falta: Docker Desktop abierto, `docker compose up -d`,
`pnpm.cmd db:migrate` y `pnpm.cmd dev` desde la raíz. Migración aditiva, sin borrar
volúmenes; la revisión ya aplicó la nueva migración a la instalación local.

Prueba nueva: `pnpm.cmd test:group-members` usa y elimina su propia base temporal.
Resultados: nueve nuevas,22 de academics/students, cuatro de idiomas y cinco de
navegación:40 aprobadas, más tres de disponibilidad al restaurar el entorno (43).
Tipos y build de producción correctos. Detalle en diario.

## Límites

No matriculación automática, correo, permisos delegados, notas, entregas,
asistencia o contenido privado por grupo. La lista es administrativa. Recargar la
página vuelve al catálogo, conservando las pertenencias guardadas. Móvil revisado
en navegador; sin teléfono físico ni lector de pantalla.

## Archivos creados o modificados

Una línea por archivo, función y tecnología:

- `apps/api/migrations/1792112400000-teaching-group-members.js`: relaciones, historial y privilegios de integrantes; JavaScript/PostgreSQL.
- `apps/api/src/modules/identity/access.policy.ts`: capacidades explícitas de integrantes; TypeScript/NestJS.
- `apps/api/src/modules/academics/academics.module.ts`: registra controlador y servicio; TypeScript/NestJS.
- `apps/api/src/modules/academics/group-members.controller.ts`: contratos estrictos de listado y escritura; TypeScript/REST/NestJS.
- `apps/api/src/modules/academics/group-members.service.ts`: autorización, persistencia, versiones y eventos; TypeScript/SQL parametrizado con pg.
- `apps/api/test/group-members.test.mjs`: nueve pruebas de seguridad, datos, concurrencia y persistencia; Node Test/NestJS/PostgreSQL.
- `apps/api/test/identity-preview.mjs`: fixture aislada con integrantes y estados de acceso; JavaScript/NestJS/PostgreSQL.
- `apps/api/package.json`: comando de prueba del módulo; JSON/pnpm.
- `package.json`: comando de prueba desde la raíz; JSON/pnpm.
- `apps/web/src/lib/group-members-client.ts`: peticiones y validación de respuestas; TypeScript/Fetch.
- `apps/web/src/components/group-members.tsx`: integrantes y formularios con retorno de foco; React/TypeScript.
- `apps/web/src/components/student-account-picker.tsx`: selector reutilizable, búsqueda, páginas e IDs accesibles; React/TypeScript.
- `apps/web/src/components/course-enrollments.tsx`: reutiliza el selector en matrículas; React/TypeScript.
- `apps/web/src/components/academic-planner.tsx`: acción Integrantes y navegación interna por grupo; React/TypeScript.
- `apps/web/src/i18n/es.ts`: textos y nombres accesibles en español; catálogo TypeScript.
- `apps/web/src/i18n/en.ts`: textos y nombres accesibles en inglés; catálogo TypeScript.
- `apps/web/src/styles/workspace.css`: composición adaptable con tokens compartidos; CSS.
- `STYLE_NAME.md`: referencia Apertura viva2.36; Markdown.
- `README.md`: estado y guía vigente; Markdown.
- `docs/architecture.md`: relación entre pertenencia, grupo y matrícula; Markdown.
- `docs/decisions/0031-teaching-group-members.md`: decisión y evolución del modelo; ADR/Markdown.
- `docs/development-journal.md`: comprobaciones y limitaciones reales; Markdown.
- `docs/deliveries/29-teaching-group-members.md`: guía e inventario de entrega; Markdown.

Sin dependencias nuevas. Revisar este incremento antes de pasar al siguiente.
