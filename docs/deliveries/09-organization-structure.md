# Entrega 09: estructura para responsables por sector

Primera parte del incremento elegido por el responsable. Permite organizar
partes dentro de otras y moverlas, con límites institucionales, versiones y
auditoría. No exige un modelo nacional ni campus, facultad o carrera obligatorios.
Las partes anteriores siguen en el nivel principal, sin cambios de nombre o ID.
No se añaden dependencias. Migración 7 aplicada a la instalación habitual.

Todavía no crea responsables, cuentas docentes, categorías laborales ni permisos
delegados. Es la base que revisaremos antes de ese recorrido. El diseño de
delegación está en docs/organization.md y ADR 0012. Studio queda después de
Organización, con edición visual y avanzada; plan actualizado en docs/appearance.md.

## Cómo probar

1. Abrir [Sedes y áreas](http://127.0.0.1:3000/administracion/organizacion) y entrar
   con tu cuenta si hace falta. Crear solo partes que quieras conservar: aún no
   existe borrar. Para datos desechables, usar el fixture documentado en docs/testing.md.
2. Crear una parte principal y abrir Ver su organización; añadir otra dentro.
   Subir un nivel y Nivel principal deben mostrar las listas correspondientes.
3. Editar ubicación y guardar: la parte aparece en el destino, mantiene sus hijos
   y vuelve el foco a Editar. Cancelar no guarda el borrador.
4. Intentar colocar una raíz dentro de su descendiente: aviso claro y ningún cambio
   guardado. Revisar también español/inglés y móvil.

En otra copia: detener desarrollo, pnpm.cmd db:migrate y pnpm.cmd dev.
Para comprobar reglas sin tocar tu institución:

```powershell
pnpm.cmd test:organization
pnpm.cmd typecheck
```

88 pruebas automáticas únicas aprobadas, tipos y compilaciones aprobados;
revisión de UI en fixture a 320, 768 y 1280 px, sin desbordamiento en esos anchos.
Tu sesión y apariencia conservadas; cero bases temporales al finalizar.
Resultados ejecutados, limpieza y límites de verificación en el diario. La suite
de organización ahora incluye 29 casos: 17 anteriores y 12 de estructura. Los
casos de delegación entre cuentas son futuros y no se cuentan como pruebas pasadas.

## Archivos creados o modificados

Una línea por archivo, con su función y tecnología. 27 archivos: seis nuevos y
veintiuno modificados. Las capturas quedan fuera del código fuente.

| Archivo                                                                                                                   | Función y tecnología                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [apps/api/package.json](C:/Users/Pc-s/Desktop/Auluniva/apps/api/package.json)                                             | Incluye la suite de estructura en el comando de organización — pnpm y JSON.                                                 |
| [Migración de estructura](C:/Users/Pc-s/Desktop/Auluniva/apps/api/migrations/1791673200000-organization-structure.js)     | Añade padre opcional, FK institucional, índice y rechazo de ciclos concurrentes — PostgreSQL y node-pg-migrate, JavaScript. |
| [access.policy.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/identity/access.policy.ts)                         | Declara el permiso explícito de mover sin habilitar cargos nuevos — NestJS y TypeScript.                                    |
| [organization.controller.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/organization/organization.controller.ts) | Admite listar hijos mediante un filtro validado — NestJS y TypeScript.                                                      |
| [organization.input.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/organization/organization.input.ts)           | Valida ubicación opcional y consultas sin aceptar campos de autoridad — TypeScript.                                         |
| [organization.service.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/api/src/modules/organization/organization.service.ts)       | Persiste jerarquía libre, movimientos versionados y eventos atómicos — NestJS, TypeScript y PostgreSQL.                     |
| [installation.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/apps/api/test/installation.test.mjs)                               | Verifica repetibilidad de las siete migraciones — node:test y PostgreSQL.                                                   |
| [organization.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/apps/api/test/organization.test.mjs)                               | Comprueba el contrato extendido conservando las negativas anteriores — node:test, HTTP y PostgreSQL.                        |
| [organization-structure.test.mjs](C:/Users/Pc-s/Desktop/Auluniva/apps/api/test/organization-structure.test.mjs)           | Añade doce casos de ciclos, aislamiento, paginación, concurrencia y revocación — node:test, HTTP y PostgreSQL.              |
| [organization-client.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/lib/organization-client.ts)                          | Valida padre y respuestas y consulta hijos con mensajes traducibles — Fetch y TypeScript.                                   |
| [academic-organization.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/academic-organization.tsx)             | Permite recorrer ramas, crear dentro y mover con retorno de foco — React y TypeScript.                                      |
| [unit-parent-picker.tsx](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/components/unit-parent-picker.tsx)                   | Carga ubicaciones por páginas y conserva selección, límites y foco — React y TypeScript.                                    |
| [es.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/es.ts)                                                           | Añade acciones, ubicaciones, estados vacíos y errores en español — catálogo tipado TypeScript.                              |
| [en.ts](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/i18n/en.ts)                                                           | Añade las mismas claves y nombres accesibles en inglés — catálogo tipado TypeScript.                                        |
| [workspace.css](C:/Users/Pc-s/Desktop/Auluniva/apps/web/src/styles/workspace.css)                                         | Integra ubicación, selector y acciones con los tokens y formas del LMS — CSS.                                               |
| [README.md](C:/Users/Pc-s/Desktop/Auluniva/README.md)                                                                     | Explica el nuevo recorrido, migración y funcionalidades pendientes — Markdown.                                              |
| [STYLE_NAME.md](C:/Users/Pc-s/Desktop/Auluniva/STYLE_NAME.md)                                                             | Registra Apertura viva 2.10 y la evolución visual pendiente de Studio — Markdown.                                           |
| [architecture.md](C:/Users/Pc-s/Desktop/Auluniva/docs/architecture.md)                                                    | Documenta jerarquía opcional, bloqueo, contrato y separación de autorización — Markdown.                                    |
| [security.md](C:/Users/Pc-s/Desktop/Auluniva/docs/security.md)                                                            | Actualiza la matriz de mover y los límites reales antes de delegar — Markdown.                                              |
| [roadmap.md](C:/Users/Pc-s/Desktop/Auluniva/docs/roadmap.md)                                                              | Registra Organización primero y revisión entre estructura, cuentas y Studio — Markdown.                                     |
| [appearance.md](C:/Users/Pc-s/Desktop/Auluniva/docs/appearance.md)                                                        | Amplía el plan de edición visual, configuración avanzada, CSS y versiones — Markdown.                                       |
| [testing.md](C:/Users/Pc-s/Desktop/Auluniva/docs/testing.md)                                                              | Incluye pruebas de estructura, comandos y revisión aislada — Markdown.                                                      |
| [development-journal.md](C:/Users/Pc-s/Desktop/Auluniva/docs/development-journal.md)                                      | Registra decisiones, pruebas ejecutadas, correcciones y pendientes — Markdown.                                              |
| [files.md](C:/Users/Pc-s/Desktop/Auluniva/docs/files.md)                                                                  | Incorpora los seis archivos nuevos al inventario — Markdown.                                                                |
| [ADR 0012](C:/Users/Pc-s/Desktop/Auluniva/docs/decisions/0012-organization-structure-and-delegation.md)                   | Justifica estructura libre y futuro límite de permisos y delegación — ADR, Markdown.                                        |
| [organization.md](C:/Users/Pc-s/Desktop/Auluniva/docs/organization.md)                                                    | Explica uso actual, cargos, categorías, alcance y matriz futura — Markdown.                                                 |
| [Esta entrega](C:/Users/Pc-s/Desktop/Auluniva/docs/deliveries/09-organization-structure.md)                               | Reúne alcance, instrucciones y resumen por archivo — Markdown.                                                              |
