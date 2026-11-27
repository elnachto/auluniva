# Incremento30: matricular desde integrantes

El administrador puede matricular o restaurar una matrícula directamente desde
Integrantes, revisando persona y curso antes de confirmar. La pertenencia al grupo
y el acceso al curso siguen siendo registros separados.

## Cómo probar

1. Abre http://127.0.0.1:3000/administracion/planificacion con tu cuenta administradora
   y entra en Integrantes de un grupo activo con curso vinculado y estudiante activo.
2. Si no tiene matrícula, abre **Matricular**. Comprueba persona y curso. Cancela:
   debe seguir sin matrícula y el foco vuelve al botón. Vuelve a abrir y confirma:
   se actualiza el acceso y el foco pasa a Editar de esa persona.
3. Para probar restauración, suspende su matrícula desde el curso, regresa al grupo
   y consulta de nuevo. Usa **Restaurar matrícula**; conserva la misma matrícula.
4. Una cuenta pendiente puede prepararse, pero debe activarse para entrar. Una cuenta
   suspendida, pertenencia retirada, grupo inactivo o grupo sin curso no ofrece la acción.
5. Si otro administrador modifica el contexto mientras revisas, la confirmación debe
   detenerse y pedirte cerrar/consultar, sin sobrescribir. Revisa también móvil y English.

Las pruebas visuales usan una institución temporal, sin cambiar datos de ejemplo en
tu instalación. No hay migración nueva o dependencias adicionales. Conserva permisos
administrativos; no añade todavía acciones de matrícula para responsables o docentes.

## Validación y límites

`pnpm.cmd test:group-members` ejecuta16 pruebas (siete nuevas). Se comprobaron además
students13 y academics9:38 del servidor aprobadas. Tipos, build y cuatro pruebas de
idiomas/cinco de navegación correctos; tres de disponibilidad:50 aprobadas en total.

Pruebas manuales: cancelar sin matrícula, crear y restaurar desde móvil, estado
actualizado y foco, aviso de activación pendiente en inglés y español. Página y filas
sin desbordamiento en320/390/768/1024/1440; diálogo320 client304/scroll304. Sin teléfono
físico o lector de pantalla. Conflictos/revocación/concurrencia/rollback se probaron
en la API real. Matrícula individual; no lotes, notas, entregas o aislamiento por grupo.

## Archivos creados o modificados

- `apps/api/src/modules/identity/access.policy.ts`: capacidad administrativa explícita para matricular desde grupo; TypeScript/NestJS.
- `apps/api/src/modules/academics/group-members.controller.ts`: ruta de confirmación y validación de parámetros; TypeScript/REST/NestJS.
- `apps/api/src/modules/academics/group-enrollment.input.ts`: contrato estricto del contexto revisado; TypeScript.
- `apps/api/src/modules/academics/group-members.service.ts`: revalidación de grupo/pertenencia/matrícula y escritura atómica; TypeScript/SQL con pg.
- `apps/api/src/modules/students/enrollment.persistence.ts`: operaciones internas compartidas de matrícula y auditoría; TypeScript/PostgreSQL.
- `apps/api/src/modules/students/students.service.ts`: reutiliza persistencia manteniendo sus rutas y permisos; TypeScript/NestJS.
- `apps/api/test/group-members.test.mjs`: siete pruebas nuevas y corrección del recorrido de páginas en pruebas previas; Node Test/NestJS/PostgreSQL.
- `apps/web/src/lib/group-members-client.ts`: valida la proyección ampliada y envía la revisión confirmada; TypeScript/Fetch.
- `apps/web/src/components/group-members.tsx`: acciones, confirmación, cancelación y foco de matrícula; React/TypeScript.
- `apps/web/src/components/academic-planner.tsx`: habilita matrícula solo con las capacidades correspondientes; React/TypeScript.
- `apps/web/src/styles/group-members.css`: composición adaptable de acciones y curso de destino; CSS con tokens.
- `apps/web/src/i18n/es.ts`: acciones, revisión y errores en español; catálogo TypeScript.
- `apps/web/src/i18n/en.ts`: acciones, revisión y errores en inglés; catálogo TypeScript.
- `README.md`: estado y guía vigente; Markdown.
- `STYLE_NAME.md`: referencia Apertura viva2.38; Markdown.
- `docs/architecture.md`: relación entre confirmación y persistencia compartida; Markdown.
- `docs/decisions/0032-reviewed-group-enrollment.md`: decisión, autorización y límites; ADR/Markdown.
- `docs/development-journal.md`: resultados y limitaciones de la revisión; Markdown.
- `docs/deliveries/30-group-enrollment.md`: guía e inventario de entrega; Markdown.

Revisar este incremento antes de pasar al siguiente.
