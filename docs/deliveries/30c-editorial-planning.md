# Revisión30c · Periodos y grupos

19 de octubre de2026. Apertura viva2.41, continuación visual de Integrantes30b.

## Qué cambia

Cabecera abierta y catálogo con filas sin tarjetas individuales. Nombre, código
y estado se separan de asignatura, periodo y curso vinculado; periodos muestran
sus fechas o ausencia explícita. Acciones agrupadas con nombre accesible del
grupo al abrir su curso. Pestañas y formularios actuales conservados.

workspace-records.css comparte superficie, filas y controles con Integrantes;
group-members.css conserva su composición propia. Sin otra paleta o fuentes,
permisos, API, esquema, contratos de Studio o cambios al tema guardado. La cabecera
académica no repite el arte decorativo; otras secciones siguen pendientes.

## Cómo probar

1. Recargar http://127.0.0.1:3000/administracion/planificacion e iniciar sesión si
   corresponde. En Grupos, distinguir nombre/código/estado de sus relaciones.
2. Abrir Integrantes y volver: el foco debe regresar al botón del mismo grupo.
3. Abrir Editar, cambiar un texto y cancelar con Escape: no debe guardarse y el
   foco vuelve a Editar. Para probar guardado, usar un registro de prueba propio.
4. Seleccionar Periodos con clic o flechas. Revisar fechas, Crear periodo y Editar.
   Las fechas siguen siendo opcionales; si se introducen, se requieren ambas.
5. En móvil, datos primero y acciones debajo. Revisar English desde Preferencias:
   se traducen etiquetas, estados y fechas, sin traducir contenidos de la institución.
6. Desactivar movimiento desde Preferencias: sin entradas de filas; no flotación
   al pasar el cursor en ninguna preferencia. Restaurar tu ajuste al terminar.

Aplicación habitual3000/3001 funcionando. Si se cierra, `pnpm.cmd dev` desde la
raíz con PostgreSQL disponible. Ningún dato de prueba se agregó a tu instalación.

## Verificación realizada

- Doce pruebas aprobadas: i18n4, navegación5 y disponibilidad3. Tipos y build
  globales correctos; nueva compilación web tras retirar duplicados CSS finales.
- Navegador con institución temporal: grupos con/sin periodo y curso; edición de
  periodo cancelada sin guardar con foco de vuelta; creación de periodo sin fechas;
  creación de grupo con nombre largo en español/árabe/chino y sin curso/periodo.
- Flechas de pestañas, es/en en grupos y periodos, fechas en ambos idiomas. Nombre
  institucional y contenidos conservados. Movimiento off: animation none en fila.
- Grupos y periodos medidos a320/390/768/1024/1440 sin overflow de página, filas,
  datos o acciones. Nombre largo comprobado de nuevo a320 sin desbordamiento.
- Integrantes a320 tras compartir CSS: un h1 visible, sin iniciales/overflow;
  cancelar matrícula y volver a grupos conservan el foco. Tras limpieza CSS final,
  fondo de fila transparente y borde de acción1px comprobados en navegador.
- Sin teléfono físico, lector de pantalla, zoom200%, tema alternativo manual,
  recorrido paginado o emulación nueva de reduced-motion. No certificación ni
  soporte RTL completo por haber probado un nombre en árabe. No nuevas pruebas
  que repliquen el diseño; suites de dominio no repetidas al no modificar API.

Captura inspeccionada: C:/Users/Pc-s/.codex/outputs/auluniva/planificacion-editorial-30c.jpg.
Idioma es/on y viewport restaurados; pestaña temporal cerrada. Fixture con TTY
terminó y eliminó su base; temporales restantes0. Web21999 detenida tras verificar
proceso y padre. Web habitual3000 restaurada, API3001 conservada y readiness3 aprobadas.
Docker ya estaba saludable; sin modificarlo, datos o configuración global.
La pestaña habitual anterior no pudo leerse al cierre: la política del navegador
bloqueó su protocolo interno tras reiniciar la web. No se intentó sortear ese
bloqueo; se entrega el enlace HTTP para que el responsable la abra manualmente.

## Archivos creados o modificados

- `apps/web/src/components/academic-planner.tsx` — React/TypeScript: relaciones semánticas, acciones agrupadas y pie de catálogo.
- `apps/web/src/components/group-members.tsx` — React/TypeScript: adopta clases compartidas sin cambiar sus operaciones.
- `apps/web/src/styles/workspace-records.css` — CSS: base editorial reutilizable y composición adaptable de planificación.
- `apps/web/src/styles/group-members.css` — CSS: retira estilos de controles/filas trasladados a la base común.
- `apps/web/src/styles/workspace-motion.css` — CSS: excluye filas editoriales de elevación al hover.
- `apps/web/src/app/globals.css` — CSS: importa una vez la base compartida antes de la composición específica.
- `apps/web/src/i18n/es.ts` — TypeScript: etiquetas y nombre accesible de curso en español.
- `apps/web/src/i18n/en.ts` — TypeScript: equivalentes ingleses con el mismo contrato tipado.
- `STYLE_NAME.md` — Markdown: Apertura viva2.41 y criterios de planificación.
- `README.md` — Markdown: estado de la revisión y guía vigente.
- `docs/decisions/0033-visual-baseline-and-design-exploration.md` — Markdown: continuación editorial y límites de la base compartida.
- `docs/development-journal.md` — Markdown: pruebas, resultado y limpieza.
- `docs/deliveries/30c-editorial-planning.md` — Markdown: esta guía e inventario de entrega.

Revisar este incremento antes de extenderlo a otra sección.
