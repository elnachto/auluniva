# Revisión20a: entrada institucional

2026-10-11. Apertura viva2.25. Responsable muestra en Chrome el acceso con
barra lateral vacía y pide más presencia visual; solicita recordar su cuenta.

Acceso/activación usan encabezado compacto con marca y Preferencias. La barra
de trabajo aparece en vistas autenticadas según la sesión y sus permisos.
Login combina bienvenida, superficies decorativas con SVG aprobado como máscara
y formulario real. Arte usa tokens institucionales, no estadísticas o aula simulada.
Reconsulta solo ante error en login; creación inicial/panel conservan su control.
Campo email y contraseña mantienen autocomplete y submit/retorno por rol.

No cambios de fuentes, API, cuenta, contraseña, SQL, migraciones, permisos o cookies
de sesión. Las sesiones de distintos navegadores son independientes. Contraseña
persistida como hash, sin copia legible: no es una credencial temporal de revisión.
Se consultó únicamente nombre/correo de la cuenta inicial para responder al dueño;
no se incorporaron esos datos en la página pública, archivos de entrega o registros.
No se probó entrada con la contraseña real ni se implementó recuperación.

## Cómo probarlo

1. En Chrome, recargar http://127.0.0.1:3000/acceso. Debe aparecer encabezado con
   marca/Preferencias, sin barra lateral vacía, bienvenida visual y formulario.
2. Entrar con tu cuenta; desde un destino privado con sesión caducada, debe
   regresar a la página autorizada después de entrar. La barra de trabajo se
   conserva en administración/aula. Nunca usar cuentas ficticias de revisión aquí.
3. En Preferencias, cambiar idioma y movimiento; el texto y controles se traducen
   y la composición se pausa. Volver a las preferencias que quieras mantener.
4. En móvil no aparece el arte decorativo; título/formulario mantienen márgenes.
   Tab recorre email/contraseña/Entrar; foco visible. Campos admiten gestor de
   contraseñas del navegador mediante autocomplete, sin guardar claves en código.
5. Activación sin enlace muestra la indicación de abrir la invitación con el mismo
   encabezado compacto. No probar creación/restablecimiento de claves sin necesidad.

## Verificación ejecutada

- Tipos API/web y compilación completa API/Next producción correctos.
- 26 pruebas existentes correctas: identidad14, navegación5, i18n4 y disponibilidad3
  con PostgreSQL esperado available. Sin nuevos tests que imiten CSS/markup.
- Chrome real: sin aside en acceso; encabezado, arte y formulario inspeccionados;
  a320px documento305px y margen16px, sin desbordamiento. Se corrigió una cascada
  móvil que anulaba margen/tamaño del título durante la primera revisión.
- Español/English, nota de bienvenida traducida; pausa devuelve animationName=none
  y data-motion=off. Preferencias originales español/movimiento activo restauradas.
- Email→Tab enfoca password-login. returnTo=/administracion/cursos sigue en URL.
  No se introdujo o restableció una contraseña real. Retorno por rol probado por
  suite; login con cuenta real queda para revisión del responsable.
- /activar-docente sin token tiene el marco sin aside y contenido único centrado
  a576px. No se activó cuenta alguna; pestaña temporal cerrada. Viewport restaurado
  y pestaña original de Chrome conservada. No navegación autenticada por navegador.
- Captura JPEG acceso-2-25.jpg guardada e inspeccionada, formulario vacío y foco
  visible. Advertencia anterior de Next por logo/LCP continúa en desarrollo; no
  implica que se haya completado una auditoría de rendimiento o accesibilidad.
- Desarrollo normal90362 restaurado; API/PostgreSQL available. Sin .env, datos
  reales, volúmenes o ajustes globales cambiados. No se repitieron otras suites.

No garantiza una interfaz definitiva. La identidad institucional completa, el
editor avanzado de apariencia y la recuperación de cuentas siguen pendientes.
Revisar esta composición antes de comenzar otro incremento académico.

## Inventario: función y tecnología por archivo

| Archivo                                               | Función y tecnología                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| apps/web/src/components/institutional-shell.tsx       | Separa el encabezado de acceso de la navegación autenticada; React/TypeScript/Next.js.  |
| apps/web/src/components/access-welcome.tsx            | Bienvenida y composición decorativa con marca aprobada; React/TypeScript/CSS.           |
| apps/web/src/app/acceso/page.tsx                      | Integra bienvenida en el acceso conservando tema/idioma/destino; Next.js/TypeScript.    |
| apps/web/src/components/account-access.tsx            | Mantiene el formulario y limita reconsulta de login a errores; React/TypeScript.        |
| apps/web/src/styles/workspace.css                     | Composición de entrada, arte por tokens y adaptación móvil; CSS.                        |
| apps/web/src/styles/workspace-motion.css              | Añade movimiento decorativo sometido a Preferencias/reducción de movimiento; CSS.       |
| apps/web/src/i18n/es.ts                               | Texto institucional de bienvenida en español; TypeScript/catálogo tipado.               |
| apps/web/src/i18n/en.ts                               | Equivalente inglés con mismo contrato; TypeScript/catálogo tipado.                      |
| STYLE_NAME.md                                         | Registra Apertura viva2.25, marca, movimiento y composición; Markdown.                  |
| docs/decisions/0008-institutional-interface.md        | Documenta evolución del marco de acceso sin alterar autenticación; Markdown/ADR.        |
| docs/architecture.md                                  | Explica reutilización de tema/preferencias y límite visual; Markdown.                   |
| docs/testing.md                                       | Añade pruebas manuales de acceso y regresiones pertinentes; Markdown.                   |
| README.md                                             | Enlaza la revisión actual de acceso; Markdown.                                          |
| docs/development-journal.md                           | Registra resultados, limitaciones y restauración del entorno; Markdown.                 |
| docs/deliveries/20a-institutional-access.md           | Entrega, pruebas e inventario; Markdown.                                                |
| C:/Users/Pc-s/.codex/outputs/auluniva/acceso-2-25.jpg | Evidencia de la pantalla actual en Chrome, sin credenciales; JPEG/captura de navegador. |
