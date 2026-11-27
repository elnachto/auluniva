# Revisión20b: continuidad visual y pestañas comunes

2026-10-11. Apertura viva2.26. Responsable aprueba el login, pide recuperar esa
identidad en el LMS, mejorar las pestañas y saber cuándo comenzar Studio.

Cabeceras de catálogos y bienvenida de Inicio comparten ApertureArtwork con acceso:
símbolo aprobado y superficies decorativas por tokens, sin datos ficticios.
Navegación activa más clara, paneles/ayudas/estados vacíos con ritmo común y nombre
institucional en el marco autorizado. Radios siguen siendo opciones de ajuste;
Grupos/Periodos y aula usan WorkspaceTabs, un panel activo, IDs locales y teclado.
No cambia fuente instalada, contrato de tema, permisos, rutas, API o datos.

## Cómo probarlo

1. Recargar la instalación en Chrome. Revisar Inicio, Asignaturas, Periodos y grupos,
   Cursos, Estudiantes, Sedes y áreas y Apariencia. La cabecera muestra institución
   y el menú señala la página actual; no aparecen cifras o contenido de ejemplo.
2. En Periodos y grupos, alternar Grupos/Periodos. Flechas izquierda/derecha,
   Inicio/Fin cambian pestaña y foco; Tab llega al panel. Crear grupo/periodo abre
   el formulario existente. Escape cierra y devuelve foco; no guardar pruebas
   que no quieras conservar.
3. Si tienes un curso, abrirlo y recorrer sus secciones. Conserva nombre/orden/
   visibilidad y lectura autorizada. Pestañas usan el mismo componente que
   planificación, con paneles inactivos vacíos; no agrega nuevas actividades.
4. Apariencia: cambiar color, fuente o formas en previsualización. Cabecera, arte,
   menú y controles responden. Cancelar vuelve a la configuración publicada.
   Guardar modifica el tema institucional: solo hacerlo si quieres conservarlo.
5. Preferencias: español/inglés y pausa de movimiento. A320px el arte decorativo
   se oculta y las pestañas/contenidos permanecen accesibles y sin desbordamiento.

La navegación con flechas activa la pestaña, como antes en el aula; las consultas
son asíncronas y muestran carga. Revisar activación manual si la latencia de un
despliegue dificulta el recorrido. [Referencia W3C de pestañas](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
No afirmar una certificación o revisión exhaustiva de accesibilidad.

## Verificación ejecutada

- 20 pruebas existentes correctas: contrato compartido8, i18n4, navegación5 y
  disponibilidad3 con PostgreSQL esperado available. Tipos API/web y compilación
  completa API/Next producción correctos. No repetir suites API de dominios sin cambios.
- Chrome autenticado en pestaña propia de revisión: planificación, Inicio,
  Asignaturas, Cursos, Estudiantes, Sedes y áreas y Apariencia. Consultas/preview,
  sin crear registros, editar datos, publicar un tema o cambiar permisos.
- Flechas/Inicio/Fin, foco en seleccionada, un panel activo, aria-controls válidos
  e IDs únicos en planificación. Modal de grupo abierto/cerrado con Escape y foco
  devuelto. No guardado. No probar curso con contenido real por navegador porque
  el catálogo revisado estaba vacío; reutilización tipada compilada, revisión manual
  del aula pendiente al contar con un curso. Sin cuentas estudiantiles nuevas.
- A320px documento305px, arte oculto, sin desbordamiento. Primera captura tras
  cambio de viewport mostró el estado anterior; AX/captura fresca confirmó móvil.
- Preview verde #155344 + Hanken + formas suaves: cabecera16px, arte/menú verdes,
  fuente Hanken. Cancelar confirmó color/formas/fuente originales, sin guardar.
- English tradujo pestañas a Groups/Periods y conservó Ejemplo. Pausa art devuelve
  animationName=none/data-motion=off; español/movimiento activo originales restaurados.
- Inicio verifica arte común visible208×143px en escritorio. Captura JPEG2.26 de
  planificación guardada/inspeccionada. Consola revisada sin errores; aviso previo
  Next de logo/LCP no resuelto. Sin teléfono físico, lectores de pantalla exhaustivos,
  todos los navegadores o auditoría de rendimiento/seguridad.
- Desarrollo7260 detenido para compilar y63652 restaurado3000/3001; disponibilidad
  API/base confirmada. Sin .env/credenciales/volúmenes/migraciones o cambios globales.
  Viewport/preferencias restaurados, pestaña temporal cerrada; original conservada.

## Studio

La base permite proponer Studio como siguiente incremento. Primera entrega:
lienzo real autorizado y editor visual, borrador/publicación con versiones y
restauración. Bloques libres, identidad institucional subida, CSS/código y campos
por permisos son ampliaciones posteriores. No se implementaron en este ajuste.
[studio-roadmap.md](../studio-roadmap.md) recoge alcance y límites para revisar.

## Inventario: función y tecnología por archivo

| Archivo                                                          | Función y tecnología                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| apps/web/src/components/ui/workspace-tabs.tsx                    | Centraliza pestañas, IDs, paneles y teclado; React/TypeScript/ARIA.                  |
| apps/web/src/components/aperture-artwork.tsx                     | Comparte la composición decorativa y marca aprobada; React/TypeScript/CSS.           |
| apps/web/src/components/access-welcome.tsx                       | Reutiliza el arte común en el login; React/TypeScript.                               |
| apps/web/src/components/workspace-intro.tsx                      | Compone cabeceras comunes con título/ayuda/arte; React/TypeScript.                   |
| apps/web/src/components/administrator-home.tsx                   | Integra el arte compartido en la bienvenida de cuenta; React/TypeScript.             |
| apps/web/src/components/academic-planner.tsx                     | Sustituye selector de ajuste por navegación de paneles reales; React/TypeScript.     |
| apps/web/src/components/course-content.tsx                       | Reutiliza pestañas para módulos del aula conservando sus permisos; React/TypeScript. |
| apps/web/src/components/institutional-shell.tsx                  | Presenta el nombre institucional de la sesión autorizada; React/TypeScript/Next.js.  |
| apps/web/src/styles/workspace.css                                | Retira reglas obsoletas de pestañas/arte y conserva composición; CSS.                |
| apps/web/src/styles/workspace-controls.css                       | Unifica pestañas, cabeceras, navegación, estados y superficies por tokens; CSS.      |
| apps/web/src/styles/workspace-motion.css                         | Conserva animación común sin duplicar movimiento del arte anterior; CSS.             |
| STYLE_NAME.md                                                    | Registra Apertura viva2.26 y reglas de continuidad visual; Markdown.                 |
| README.md                                                        | Enlaza estado/revisión visual y propuesta Studio; Markdown.                          |
| docs/architecture.md                                             | Describe componentes comunes y separación de presentación/autoridad; Markdown.       |
| docs/appearance.md                                               | Explica propagación de preview y límites del tema vigente; Markdown.                 |
| docs/testing.md                                                  | Añade recorridos manuales y comprobaciones pertinentes; Markdown.                    |
| docs/development-journal.md                                      | Registra decisiones, resultados y limitaciones reales; Markdown.                     |
| docs/decisions/0013-appearance-foundation.md                     | Registra distinción pestañas/ajustes y referencia de accesibilidad; Markdown/ADR.    |
| docs/studio-roadmap.md                                           | Propone alcance de Studio sin iniciar su implementación; Markdown.                   |
| docs/deliveries/20b-lms-visual-foundation.md                     | Reúne entrega, pruebas e inventario; Markdown.                                       |
| C:/Users/Pc-s/.codex/outputs/auluniva/lms-apertura-viva-2-26.jpg | Evidencia visual de planificación en Chrome; JPEG/captura de navegador.              |
