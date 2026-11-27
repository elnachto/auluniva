# Revisión28a · Apertura viva2.35 en el inicio

16 de octubre de2026. Ajuste visual del incremento28 para revisión.

## Cambios

Todos/Favoritos recupera la bandeja continua y selección blanca elevada del
mockup. ChoiceField tiene una variante compartida, sin sustituir los controles
de otras pantallas por una excepción local. Se conserva el foco de teclado.
La navegación activa vuelve al tinte cálido y la búsqueda a una superficie única.

Orden y presentación abre un panel debajo de la fila, del ancho del contenido.
Tiene botón expandible, controles agrupados, transición de altura, min-width:0,
una columna en móvil y exclusión de foco mediante inert al cerrar. El panel
no se posiciona sobre el perfil ni obliga a estirar la fila de filtros.

La bienvenida recupera profundidad mediante planos y el SVG aprobado. Entradas,
hover y flotación decorativa se concentran en workspace-motion.css, bajo las
preferencias existentes y reglas de reduced-motion/pestaña oculta. No hay un
interruptor adicional o puntitos de estado. Datos y permisos del28 no cambian.

## Cómo probar

1. Abrir http://127.0.0.1:3000/administracion y recargar una vez si sigue la vista anterior.
2. Alternar Todos/Favoritos: la selección debe verse como una pieza blanca sobre
   una bandeja suave. Probar también las flechas del teclado; el foco sí lleva anillo.
3. Abrir Orden y presentación y repetir con ancho móvil. El panel debe quedar
   debajo, sin cortar opciones ni desplazar lateralmente el contenido. Enter abre
   y cierra; al cerrar, sus radios no deben estar disponibles con Tab.
4. Observar la bienvenida unos segundos y recorrer las acciones. En Preferencias,
   desactivar movimiento debe detener animaciones y transiciones; volver a activarlo
   solo si esa era tu elección. La preferencia del dispositivo mantiene prioridad.
5. Probar inglés y español. Los cambios de vista/favoritos conservan las reglas
   del incremento28; esta revisión no agrega ni modifica cursos.

## Comprobaciones ejecutadas

Tipos web/API y compilación completa correctos.11 pruebas existentes correctas:
preferencias2, i18n4, readiness3 y previewHTTP2. Sin pruebas nuevas que dupliquen CSS
ni repetición de las suites de escritura académica. La comprobación principal fue
el navegador con la institución existente y su estado vacío real.

Panel abierto es/en y viewport320/390/768/1024/1440. Medidas cliente/scroll:
305/305,375/375,753/753,1009/1009,1425/1425; panel sin desbordamiento interno.
Teclado: Todos/Favoritos con flechas, disclosure con Enter. Cerrado: altura0,
inert=true, visibility hidden; borde de la selección0 y sombra presente.
Movimiento activo: personal-paper-drift,9s,running; desactivado: none y transición0s.
Español y movimiento on originales restaurados. Sin modificar favoritos/vista
guardados, cuentas, apariencia institucional persistida, API, permisos o Docker.

No se probó teléfono físico, lector de pantalla, emulación del sistema reduced-motion
o hover de tarjetas con cursos reales. La regla del sistema y pausa en pestaña
oculta se conservaron; no se presentan como pruebas emuladas. Una captura fullPage
falló y se usaron capturas de viewport para revisar la composición.

## Archivos · función y tecnología

| Archivo                                       | Función y tecnología                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| apps/web/src/components/ui/choice-field.tsx   | Añade la variante segmented manteniendo radios nativos; TypeScript/React.                   |
| apps/web/src/components/personal-home.tsx     | Integra selector, panel expandible accesible y composición de bienvenida; TypeScript/React. |
| apps/web/src/styles/workspace-controls.css    | Centraliza el selector elevado y la navegación cálida; CSS/tokens.                          |
| apps/web/src/styles/personal-home.css         | Ajusta superficies, búsqueda y panel adaptable sin desbordamiento; CSS/tokens.              |
| apps/web/src/styles/workspace-motion.css      | Centraliza entradas, flotación y respuestas bajo las preferencias existentes; CSS.          |
| STYLE_NAME.md                                 | Registra Apertura viva2.35 y sus reglas visuales/de movimiento; Markdown.                   |
| README.md                                     | Señala la revisión actual y su guía; Markdown.                                              |
| docs/development-journal.md                   | Registra el diagnóstico, decisiones y verificación real; Markdown.                          |
| docs/deliveries/28a-home-visual-refinement.md | Reúne alcance, instrucciones y el inventario de esta revisión; Markdown.                    |

Captura externa revisada:
C:/Users/Pc-s/.codex/outputs/auluniva/inicio-estetica-2-35.jpg — muestra navegación,
composición y controles abiertos de la instalación real; JPEG. Sin correo o
credenciales visibles. Viewport restaurado, es/on y Todos originales conservados.

No se inicia otra etapa hasta revisar este ajuste.
