# Responsables por área — Apertura viva 2.15

10 de octubre de 2026. Incremento 11 para revisión: cuentas responsables con cargo
libre, acciones explícitas y alcance limitado. Studio/CSS continúan pendientes.

## Probar ahora

La instalación habitual está ejecutándose en http://127.0.0.1:3000/administracion/organizacion;
la migración 9 está aplicada. Se conservan Ejemplo, seguridad, la cuenta
administradora y su tema. No se crearon responsables ficticios en esa base.

1. Abre seguridad y busca Responsables de este lugar. Invitar responsable abre un
   formulario separado; escribe nombre, un correo distinto y el cargo que desees.
2. Consultar está incluido. Marca Editar y/o Añadir; decide descendientes.
   Añadir exige incluir interiores. Guarda y copia el enlace mostrado una vez.
   Es privado y quien lo posea puede activar esa cuenta; no se envía correo automático.
3. Abre el enlace en otro navegador o ventana privada y elige contraseña propia
   de al menos 15 caracteres. Activa y entra con el correo invitado. Tus áreas
   debe mostrar solo el alcance asignado y las acciones concedidas.
4. Desde administración, revisa Qué puede hacer. Reduce permisos o desactiva
   Acceso habilitado; recarga como responsable. Tras revocar la última asignación,
   restaurar requiere una nueva entrada. Para una cuenta pendiente restaurada,
   genera otra invitación. No se admiten cuentas existentes en Invitar todavía.
5. Revisa móvil y teclado, Español/English, cancelar, Escape y guardar. Nombres,
   tipos y cargos institucionales conservan su idioma original.

La guía ampliada y el entorno aislado están en [pruebas](../testing.md).
Desde la raíz:

```powershell
pnpm.cmd test:responsibilities
pnpm.cmd typecheck
pnpm.cmd test:i18n
```

Si reinicias el equipo: Docker Desktop/PostgreSQL y pnpm.cmd dev. Otra copia
actualizada necesita pnpm.cmd db:migrate con desarrollo detenido.

## Validación ejecutada

105 pruebas distintas aprobadas: responsables 14; identidad 14; institución 8;
organización/estructura 29; cursos 15; apariencia API 13 y contrato 5; idiomas 4;
disponibilidad 3 con EXPECTED_DATABASE_STATUS=available. Tipos web/API y compilaciones
API/Next correctos. Una prueba antigua fijaba siete migraciones: falló, se ajustó
al inventario real y sus ocho casos se volvieron a ejecutar correctamente.

HTTP/PostgreSQL comprueba cuentas distintas, ramas ajenas, padres ocultos,
paginación, acciones negativas, origen/campos, revisión, revocación, concurrencia,
rotación/consumo/caducidad, asignaciones superpuestas, límites y rollback de
activación/auditoría. No equivale a una auditoría independiente de seguridad.

Navegador con base temporal: administración y staff, edición de cargo manteniendo
permisos, creación/edición autorizadas de áreas, acceso directo a apariencia
rechazado y revocación por API seguida de recarga sin datos privados. Formularios
es/en, casillas, descendencia obligatoria al crear, Escape/cancelación, foco tras
guardar, pausa y móvil de 320 px. Documento 305 px y diálogo 289 px sin desbordamiento
horizontal observado; el diálogo permite desplazamiento vertical. La activación
con nueva contraseña se prueba por API; su ejecución humana en navegador está
pendiente. La creación completa de invitación desde UI también queda para revisión
humana, aunque su API y persistencia sí se probaron.

Base temporal eliminada; instalación habitual restaurada. Cero bases de prueba,
un área, cero cursos/responsabilidades y un administrador; nueve migraciones.
Tema conservado #e02200, expressive, rounded, mist, comfortable, esquema/revisión 2.
Panel real abierto, sin errores de consola en la pestaña final.

## Límites

No hay docentes/categorías, matrículas, notas, plantillas de roles, concesión a
cuentas existentes, delegación por responsables, correo automático, MFA o
recuperación/cambio de contraseña. Las asignaciones se revisan y revocan, no se
borran. El historial no tiene consola ni retención automática. Mover requiere
revisar/revocar responsabilidades afectadas; no hay analizador de impacto visual.
El backend/rol SQL y su operador siguen siendo confiables. No prometer ausencia
total de vulnerabilidades. Teléfono físico, lector, zoom y otros navegadores
requieren revisión adicional, junto a movimiento reducido del sistema.

Apertura viva es el valor inicial; otras composiciones, fuentes, formas cuadradas,
glass, gooey y CSS se diseñarán en Studio con acceso visual y avanzado. Este
incremento usa controles/tokens compartidos y conserva la pausa, sin CSS libre.
Esperar la revisión de esta entrega antes del siguiente incremento.

## Archivos de la entrega

43 archivos fuente/documentación: 13 nuevos y 30 modificados. Se excluyen dist,
.next y metadatos de compilación generados; no se añadieron dependencias.

| Archivo                                                                                                                                            | Estado     | Función en una línea                                                                            | Tecnología                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- | ----------------------------------- |
| [apps/api/migrations/1791680400000-responsibilities.js](../../apps/api/migrations/1791680400000-responsibilities.js)                               | nuevo      | Añade asignaciones, invitaciones, activación acotada y auditoría conservando cuentas previas.   | JavaScript / PostgreSQL             |
| [apps/api/src/modules/responsibilities/responsibilities.input.ts](../../apps/api/src/modules/responsibilities/responsibilities.input.ts)           | nuevo      | Valida campos, acciones, alcance, revisión e invitación sin aceptar autoridad del cliente.      | TypeScript / NestJS                 |
| [apps/api/src/modules/responsibilities/responsibilities.service.ts](../../apps/api/src/modules/responsibilities/responsibilities.service.ts)       | nuevo      | Invita, activa, revisa, revoca y reemite con sesión viva, bloqueo y eventos atómicos.           | TypeScript / NestJS / PostgreSQL    |
| [apps/api/src/modules/responsibilities/responsibilities.controller.ts](../../apps/api/src/modules/responsibilities/responsibilities.controller.ts) | nuevo      | Expone operaciones con políticas explícitas y protege la activación pública por origen.         | TypeScript / NestJS                 |
| [apps/api/src/modules/responsibilities/responsibilities.module.ts](../../apps/api/src/modules/responsibilities/responsibilities.module.ts)         | nuevo      | Conecta identidad y persistencia con el nuevo módulo de responsables.                           | TypeScript / NestJS                 |
| [apps/api/src/modules/organization/organization.scope.ts](../../apps/api/src/modules/organization/organization.scope.ts)                           | nuevo      | Resuelve acciones por área/descendientes y detecta movimientos que alterarían alcances.         | TypeScript / SQL recursivo          |
| [apps/api/test/responsibilities.test.mjs](../../apps/api/test/responsibilities.test.mjs)                                                           | nuevo      | Comprueba 14 recorridos reales de activación, aislamiento, revocación y concurrencia.           | JavaScript / node:test / PostgreSQL |
| [apps/web/src/lib/responsibilities-client.ts](../../apps/web/src/lib/responsibilities-client.ts)                                                   | nuevo      | Tipa y valida respuestas de responsables y traduce fallos a claves de interfaz.                 | TypeScript / Fetch                  |
| [apps/web/src/components/area-responsibilities.tsx](../../apps/web/src/components/area-responsibilities.tsx)                                       | nuevo      | Muestra responsables y formularios separados de invitación, permisos y reemisión.               | React / TypeScript                  |
| [apps/web/src/components/activate-account.tsx](../../apps/web/src/components/activate-account.tsx)                                                 | nuevo      | Permite elegir contraseña y consumir la invitación sin dejar el token en la URL.                | React / TypeScript                  |
| [apps/web/src/app/activar/page.tsx](../../apps/web/src/app/activar/page.tsx)                                                                       | nuevo      | Sirve activación con idioma/tema institucional y metadatos sin indexación.                      | Next.js / TypeScript                |
| [docs/decisions/0014-responsibilities-and-scoped-access.md](../../docs/decisions/0014-responsibilities-and-scoped-access.md)                       | nuevo      | Registra cargos independientes, alcance, activación, concurrencia y límites futuros.            | Markdown / ADR                      |
| [docs/deliveries/11-area-responsibilities.md](../../docs/deliveries/11-area-responsibilities.md)                                                   | nuevo      | Reúne pruebas, límites y una línea de función y tecnología por archivo de la entrega.           | Markdown                            |
| [apps/api/src/modules/identity/access.policy.ts](../../apps/api/src/modules/identity/access.policy.ts)                                             | modificado | Añade facultades administrativas explícitas de gestión de responsables sin comodines.           | TypeScript / NestJS                 |
| [apps/api/src/modules/identity/access.guard.ts](../../apps/api/src/modules/identity/access.guard.ts)                                               | modificado | Autoriza con permisos vivos de la sesión, conservando rechazo por defecto y CSRF.               | TypeScript / NestJS                 |
| [apps/api/src/modules/identity/identity.service.ts](../../apps/api/src/modules/identity/identity.service.ts)                                       | modificado | Admite staff activado, reconstruye alcances y serializa acceso con cambios de responsabilidad.  | TypeScript / NestJS / PostgreSQL    |
| [apps/api/src/modules/organization/organization.service.ts](../../apps/api/src/modules/organization/organization.service.ts)                       | modificado | Filtra lecturas/escrituras por objeto y evita cambios silenciosos de acceso al mover áreas.     | TypeScript / NestJS / PostgreSQL    |
| [apps/api/src/modules/organization/organization.controller.ts](../../apps/api/src/modules/organization/organization.controller.ts)                 | modificado | Pasa el token de sesión para revalidar también lecturas dentro del servicio.                    | TypeScript / NestJS                 |
| [apps/api/src/app.module.ts](../../apps/api/src/app.module.ts)                                                                                     | modificado | Incorpora ResponsibilitiesModule a la API existente.                                            | TypeScript / NestJS                 |
| [apps/api/test/installation.test.mjs](../../apps/api/test/installation.test.mjs)                                                                   | modificado | Comprueba todas las migraciones presentes sin fijar un número histórico obsoleto.               | JavaScript / node:test              |
| [apps/api/test/identity-preview.mjs](../../apps/api/test/identity-preview.mjs)                                                                     | modificado | Prepara una cuenta responsable ficticia y sectores en una base de revisión eliminable.          | JavaScript / NestJS / PostgreSQL    |
| [apps/api/package.json](../../apps/api/package.json)                                                                                               | modificado | Añade el comando de pruebas de responsables a la aplicación API.                                | JSON / pnpm                         |
| [package.json](../../package.json)                                                                                                                 | modificado | Expone test:responsibilities desde la raíz con compilación previa.                              | JSON / pnpm                         |
| [apps/web/src/lib/identity-client.ts](../../apps/web/src/lib/identity-client.ts)                                                                   | modificado | Valida rol, permisos y asignaciones y facilita comprobar acciones visibles por área.            | TypeScript / Fetch                  |
| [apps/web/src/lib/organization-client.ts](../../apps/web/src/lib/organization-client.ts)                                                           | modificado | Omitir ubicación al editar conserva padres privados y reconoce conflictos de alcance.           | TypeScript / Fetch                  |
| [apps/web/src/components/academic-organization.tsx](../../apps/web/src/components/academic-organization.tsx)                                       | modificado | Presenta Tus áreas a staff y muestra creación, edición, movimiento y responsables según acceso. | React / TypeScript                  |
| [apps/web/src/components/account-access.tsx](../../apps/web/src/components/account-access.tsx)                                                     | modificado | Limpia la sesión visible si falla la consulta del panel privado.                                | React / TypeScript                  |
| [apps/web/src/components/administrator-home.tsx](../../apps/web/src/components/administrator-home.tsx)                                             | modificado | Adapta bienvenida y accesos de inicio a la cuenta responsable y su cargo.                       | React / TypeScript                  |
| [apps/web/src/components/institutional-shell.tsx](../../apps/web/src/components/institutional-shell.tsx)                                           | modificado | Actualiza navegación/función según sesión, caducidad, foco y ruta, manteniendo Preferencias.    | React / Next.js / TypeScript        |
| [apps/web/src/i18n/es.ts](../../apps/web/src/i18n/es.ts)                                                                                           | modificado | Añade textos y nombres accesibles de responsables/activación en español.                        | TypeScript / catálogo i18n          |
| [apps/web/src/i18n/en.ts](../../apps/web/src/i18n/en.ts)                                                                                           | modificado | Añade las mismas claves y parámetros de responsables/activación en inglés.                      | TypeScript / catálogo i18n          |
| [apps/web/src/styles/workspace-controls.css](../../apps/web/src/styles/workspace-controls.css)                                                     | modificado | Centraliza casillas nativas y etiquetas táctiles para todos los formularios institucionales.    | CSS / tokens                        |
| [apps/web/src/styles/workspace.css](../../apps/web/src/styles/workspace.css)                                                                       | modificado | Compone panel, lista y formularios de responsables con espaciado y adaptación móvil.            | CSS / tokens                        |
| [apps/web/src/styles/workspace-motion.css](../../apps/web/src/styles/workspace-motion.css)                                                         | modificado | Aplica movimiento existente a responsables respetando pausa y preferencia reducida.             | CSS / animaciones                   |
| [apps/web/src/app/privacidad/page.tsx](../../apps/web/src/app/privacidad/page.tsx)                                                                 | modificado | Describe cuentas invitadas, asignaciones, hashes, consumo y eventos realmente persistidos.      | Next.js / TSX                       |
| [README.md](../../README.md)                                                                                                                       | modificado | Actualiza estado del incremento, migración, recorrido y comando de prueba.                      | Markdown                            |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                                                                               | modificado | Registra Apertura viva 2.15 y la libertad visual futura sin cambiar el contrato del tema.       | Markdown / guía visual              |
| [docs/architecture.md](../../docs/architecture.md)                                                                                                 | modificado | Documenta fronteras, autorización por objeto y persistencia del nuevo módulo.                   | Markdown                            |
| [docs/organization.md](../../docs/organization.md)                                                                                                 | modificado | Explica responsabilidades actuales y distingue docentes/delegación aún pendientes.              | Markdown                            |
| [docs/security.md](../../docs/security.md)                                                                                                         | modificado | Documenta controles comprobables, revocación y límites de confianza del backend.                | Markdown                            |
| [docs/appearance.md](../../docs/appearance.md)                                                                                                     | modificado | Conserva centralización y registra Studio con composición, CSS y otros lenguajes futuros.       | Markdown                            |
| [docs/testing.md](../../docs/testing.md)                                                                                                           | modificado | Añade revisión manual con cuentas separadas y entorno temporal de responsables.                 | Markdown                            |
| [docs/development-journal.md](../../docs/development-journal.md)                                                                                   | modificado | Registra resultados ejecutados, incidencias corregidas y estado final de la instalación.        | Markdown                            |
