# Marco institucional de Auluniva

Revisión del incremento 05, 10 de octubre de 2026. El responsable pide ver la
interfaz de su instalación sin mezclarla con la presentación del proyecto.

Acceso y administración tienen un marco propio con Inicio y Sedes y áreas.
Los registros y sesiones son reales. «Sedes y áreas» explica el concepto del
modelo organizational_units. No hay cursos o vista de estudiantes todavía.
Web pública y LMS comparten proceso Next.js; no se ha creado un instalador.

## Cómo probar

1. Recargar http://127.0.0.1:3000/administracion/organizacion.
2. Recorrer Inicio y Sedes y áreas. Debe verse navegación institucional propia,
   con la sección activa y los registros guardados.
3. Abrir /acceso para revisar su diseño, sin cerrar la sesión ni introducir
   credenciales solo para esta revisión.
4. Abrir «Acerca de Auluniva» para comprobar la presentación pública aparte.
5. Revisar con Tab/Enter y en pantalla estrecha. No hace falta guardar datos.

## Verificación

Typecheck y compilación web aprobados. Tres pruebas de disponibilidad aprobadas.
HTTP 200 en portada, acceso y ambas rutas administrativas; consulta privada sin
cookie devuelve 401. Navegación activa, main único, salto al contenido con Enter
y Tab entre campos comprobados en navegador. Vista de sedes y áreas revisada
en escritorio y a 320 px, sin desbordamiento. Viewport restablecido y desarrollo
activo. No se escriben datos ni se cierra la sesión del responsable.

Revisión humana y zoom 200 % pendientes. Detalles en el diario de desarrollo.

## Archivos creados o modificados

| Archivo                                                   | Función y tecnología                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `apps/web/src/components/institutional-shell.tsx` (nuevo) | Marco del LMS con navegación institucional y menú activo — React, Next.js y TypeScript.     |
| `apps/web/src/app/administracion/layout.tsx` (nuevo)      | Aplica el marco a inicio y organización — Next.js App Router y TypeScript.                  |
| `apps/web/src/styles/workspace.css` (nuevo)               | Diseño de trabajo, adaptación móvil y foco con tokens existentes — CSS.                     |
| `apps/web/src/components/brand-link.tsx`                  | Permite enlazar la marca al inicio de la instalación — Next.js y TypeScript.                |
| `apps/web/src/app/administracion/page.tsx`                | Presenta el inicio institucional y el alcance real disponible — Next.js y TypeScript.       |
| `apps/web/src/app/administracion/organizacion/page.tsx`   | Presenta Sedes y áreas dentro del LMS — Next.js y TypeScript.                               |
| `apps/web/src/app/acceso/page.tsx`                        | Presenta acceso dentro del marco institucional — Next.js y TypeScript.                      |
| `apps/web/src/components/account-access.tsx`              | Simplifica textos de la cuenta conservando acceso y cierre existentes — React y TypeScript. |
| `apps/web/src/components/academic-organization.tsx`       | Usa términos Sedes y áreas y retira navegación pública duplicada — React y TypeScript.      |
| `apps/web/src/app/globals.css`                            | Incorpora estilos institucionales con selectores acotados — CSS.                            |
| `README.md`                                               | Explica dónde ver la instalación y su separación actual — Markdown.                         |
| `STYLE_NAME.md`                                           | Define Apertura viva 2.5 para el espacio institucional — Markdown.                          |
| `docs/architecture.md`                                    | Documenta las dos experiencias y el control real en la API — Markdown.                      |
| `docs/testing.md`                                         | Añade pasos de revisión de navegación y separación — Markdown.                              |
| `docs/roadmap.md`                                         | Registra esta revisión dentro del incremento 05 — Markdown.                                 |
| `docs/files.md`                                           | Incorpora los cinco archivos nuevos al inventario — Markdown.                               |
| `docs/decisions/0008-institutional-interface.md` (nuevo)  | Registra la decisión, límites y evolución a distribución separada — ADR, Markdown.          |
| `docs/development-journal.md`                             | Registra resultado, pruebas ejecutadas y revisión pendiente — Markdown.                     |
| `docs/deliveries/05-institutional-interface.md` (nuevo)   | Reúne entrega e instrucciones con una línea por archivo — Markdown.                         |
