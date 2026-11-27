# Revisión30b · Apertura editorial en Integrantes

19 de octubre de2026. Primera integración revisable de la alternativa recomendada
tras la indicación de continuar; no se atribuye al responsable una elección expresa.
Solo Integrantes y sus diálogos, sin renovación global del marco institucional.

## Qué cambia

Nombres/correos directamente en la lista, sin iniciales o iconos decorativos.
Pertenencia y acceso permanecen separados, con texto y sin cápsulas. Se retiran
fondos/sombras de cada fila y su elevación al hover. Curso vinculado sobre una
superficie de contraste; sin curso, una indicación sencilla. Un título de lista
separa la sección del contador de la página actual. Identidad reutilizada entre
lista, edición y confirmación de matrícula. Ayuda corregida: pertenecer al grupo
no concede acceso, y matricular ya se puede hacer desde esta pantalla.

Colores, fuentes, forma, espaciado y controles conservan los tokens institucionales.
No se modifica el tema guardado ni se implementa un preset de Studio. La envoltura,
navegación y demás pantallas conservan su diseño actual; son trabajo posterior.
No cambia la API, seguridad, permisos, esquema o persistencia del incremento30.

## Cómo probar

La aplicación habitual queda ejecutándose en http://127.0.0.1:3000.
Si se cierra, ejecutar `pnpm.cmd dev` desde la raíz con PostgreSQL disponible.

1. Entrar con tu cuenta habitual en /administracion/planificacion, pestaña Grupos.
   Abrir Integrantes de un grupo. Si la sesión caducó, iniciar sesión y volver.
2. Revisar nombre/correo, Pertenencia y Acceso al curso; no deben aparecer iniciales,
   baldosas o tarjetas individuales. El contador solo describe la página actual.
3. Abrir Editar y cancelar con Escape: foco de vuelta a la misma persona.
4. En una cuenta de prueba con pertenencia activa y sin matrícula, abrir Matricular.
   Revisar persona/curso y cancelar: no debe cambiar el acceso. Confirmar solo si
   quieres crear realmente esa matrícula; debe mostrar el resultado actualizado.
5. Probar móvil: acciones debajo de los datos, estados legibles, sin scroll horizontal.
   Cambiar Español/English desde Preferencias; los nombres institucionales permanecen.
6. Apagar movimiento desde Preferencias: entradas desactivadas. No hay control nuevo
   por pantalla, flotación de filas o cambios automáticos de estilo.
7. En un grupo vacío/sin curso, comprobar la explicación simple y Agregar estudiante.

Retirar pertenencia no suspende la matrícula; no usar cuentas reales para experimentar
si no deseas ese cambio. La verificación realizada usó una institución desechable.

## Verificación ejecutada

- Cuatro pruebas de idiomas, cinco de navegación/sesión y tres de disponibilidad:
  doce pruebas aprobadas. Typecheck y build globales correctos tras la última edición.
- Navegador real con API/PostgreSQL temporal: abrir lista; cancelar matrícula sin
  cambios; confirmar matrícula de Taylor y foco en su Editar; retirar/restaurar a
  Jamie conservando su acceso; grupo nuevo vacío/sin curso. Todos los datos ficticios.
- Inglés/español, etiquetas y estados visibles; movimiento off con animación de fila
  none. Idioma es/on restaurados antes de cerrar. Escape/retorno de foco conservados.
- Anchos320/390/768/1024/1440: client/scroll305/305,375/375,753/753,1009/1009,
  1425/1425; cero filas, estados, contexto o acciones con overflow; un h1 visible.
  Edición320 con diálogo304/scroll304. Escritorio y diálogos inspeccionados visualmente.
- Sin teléfono físico, lector de pantalla, zoom200%, prueba manual de tema alternativo
  o emulación nueva de movimiento reducido. No se presenta como certificación.
  No se repitieron suites de dominio: no hubo cambios en API o contratos.

Captura inspeccionada: C:/Users/Pc-s/.codex/outputs/auluniva/integrantes-editorial-30b.jpg.
Fixture cerrada mediante terminar, base eliminada por su proceso; temporales restantes0.
Web temporal21999 detenida tras verificar proceso y padre. Viewport restaurado.
Instalación habitual reanudada en3000/3001, PostgreSQL disponible y readiness3 correctas.

Docker no arrancaba por el socket temporal userAnalyticsOtlpHttp.sock. Se detuvieron
sus procesos Desktop/backend y se respaldó exclusivamente el directorio local run
como run-backup-f94bb0e8a3dc4aa385192dc45a028c64, verificando ambos destinos dentro
de LocalAppData/Docker. Luego se inició Desktop. Sin borrar volúmenes, datos o
configuración; contenedor existente recuperado. No se usa esta recuperación como
instrucción general de instalación.

## Archivos creados o modificados

- `apps/web/src/components/group-members.tsx` — React/TypeScript: identidad textual compartida, lista, estados y diálogos simplificados.
- `apps/web/src/styles/group-members.css` — CSS: composición editorial adaptable mediante los tokens institucionales.
- `apps/web/src/styles/workspace-motion.css` — CSS: excluye estas filas del hover elevado manteniendo el movimiento compartido.
- `apps/web/src/i18n/es.ts` — TypeScript: título de lista y ayuda de acceso corregida en español.
- `apps/web/src/i18n/en.ts` — TypeScript: equivalentes ingleses bajo el mismo contrato tipado.
- `STYLE_NAME.md` — Markdown: Apertura viva2.40 y alcance de esta primera integración.
- `README.md` — Markdown: estado y enlace a esta revisión.
- `docs/decisions/0033-visual-baseline-and-design-exploration.md` — Markdown: supuesto adoptado, integración limitada y revisión pendiente.
- `docs/development-journal.md` — Markdown: pruebas, recuperación local y limpieza de la fixture.
- `docs/deliveries/30b-editorial-members.md` — Markdown: esta guía de prueba, límites e inventario.

Esperar revisión del responsable antes de extender la dirección a otras pantallas.
