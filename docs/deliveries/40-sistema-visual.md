# Entrega 40 · Sistema visual Apertura viva 3.0 (Ronda 0)

## Qué hace

- Define el sistema visual **Apertura viva 3.0** sobre lienzo blanco, tipografía fluida Bricolage Grotesque en dos tonos, composición asimétrica, botones píldora cinabrio, enlaces con flecha y acento cursivo reservado a momentos humanos.
- Introduce tokens derivados de `@auluniva/appearance` en `apps/web/src/styles/apertura-3.css` (`--activity-assignment`, `--activity-quiz`, `--activity-material`, `--activity-forum`, `--activity-grade`, superficies, materiales 3D, sombras de objeto y radios) para que Studio personalice todo el sistema automáticamente.
- Entrega 9 componentes compartidos en `apps/web/src/components/apertura/`: `PageHeading`, `VolumeObject` (5 objetos SVG volumétricos con luz, espesor y sombra del landing), `StackDeck`, `PillButton`, `ArrowLink`, `EmptyState`, `ActivityMark` (sin baldosa), `ProgressRing` y `Tabs` accesibles (envuelven en escritorio y pasan a `<select>` nativo en móvil, sin scroll horizontal).
- Publica la vista previa interna `/vista-previa/apertura-3` con conmutador de color Studio y pausa de movimiento, más 4 maquetas HTML estáticas autónomas en `docs/mockups/v3/`.

## Cómo probarlo

1. Ejecutar validación de tipos y pruebas unitarias:
   - `pnpm typecheck`
   - `pnpm test:apertura`
2. Levantar la web en el puerto 3200:
   - `pnpm --filter @auluniva/web exec next dev --hostname 127.0.0.1 --port 3200`
3. Abrir `http://127.0.0.1:3200/vista-previa/apertura-3` en escritorio y a 375 px; probar los botones de paleta Studio (`Cinabrio`, `Bosque`, `Índigo`), el control `Pausar movimiento`, las pestañas con teclado (`←`, `→`, `Home`, `End`) y `prefers-reduced-motion: reduce`.
4. Abrir `docs/mockups/v3/index.html` directamente en el navegador y recorrer las 4 pantallas (`inicio-estudiante.html`, `curso-estudiante.html`, `detalle-tarea.html`, `realizar-cuestionario.html`).

## Archivos tocados

- `apps/web/src/styles/apertura-3.css`: tokens derivados de Studio y estilos de los componentes Apertura 3.0 con soporte de movimiento reducido.
- `apps/web/src/app/globals.css`: importa `apertura-3.css`.
- `apps/web/src/components/apertura/types.ts`: tipos de actividad y utilidades puras (`clampProgress`, `nextTabIndex`, `isActivityKind`).
- `apps/web/src/components/apertura/page-heading.tsx`: componente `PageHeading` en dos tonos con acento humano opcional y ranura asimétrica.
- `apps/web/src/components/apertura/volume-object.tsx`: componente `VolumeObject` con los 5 SVG volumétricos (`assignment`, `quiz`, `material`, `forum`, `grade`).
- `apps/web/src/components/apertura/stack-deck.tsx`: componente `StackDeck` de tarjetas inclinadas para próximas entregas.
- `apps/web/src/components/apertura/pill-button.tsx`: componente `PillButton` cinabrio/suave con flecha opcional.
- `apps/web/src/components/apertura/arrow-link.tsx`: componente `ArrowLink` secundario con flecha `↗` o `↓`.
- `apps/web/src/components/apertura/activity-mark.tsx`: componente `ActivityMark` con icono directo sin baldosa y etiqueta.
- `apps/web/src/components/apertura/progress-ring.tsx`: componente `ProgressRing` accesible con datos reales en cinabrio o verde de calificación.
- `apps/web/src/components/apertura/empty-state.tsx`: componente `EmptyState` con objeto 3D, texto honesto y acción.
- `apps/web/src/components/apertura/tabs.tsx`: componente `Tabs` WAI-ARIA sin scroll horizontal y selector nativo en móvil.
- `apps/web/src/components/apertura/index.ts`: exportaciones públicas del paquete de componentes `apertura`.
- `apps/web/src/components/apertura/apertura-preview-client.tsx`: cliente interactivo de demostración de todos los componentes y paletas Studio.
- `apps/web/src/app/vista-previa/apertura-3/page.tsx`: ruta interna `/vista-previa/apertura-3` (`noindex`).
- `apps/web/test/apertura-components.test.mjs`: pruebas `node --test` de tipos, clamping, navegación por teclado y tokens CSS.
- `apps/web/package.json`: añade el script `test:apertura`.
- `package.json`: añade el script raíz `test:apertura`.
- `docs/design/apertura-viva-3.md`: guía de diseño en positivo, tokens, escala, 5 plantillas de página y ejemplos de uso.
- `docs/mockups/v3/apertura-v3-mockup.css`: hoja compartida de las maquetas v3 con fuentes locales Fontsource.
- `docs/mockups/v3/inicio-estudiante.html`: maqueta estática del inicio del estudiante.
- `docs/mockups/v3/curso-estudiante.html`: maqueta estática del curso como recorrido ordenado.
- `docs/mockups/v3/detalle-tarea.html`: maqueta estática del detalle de tarea con código y devolución firmada.
- `docs/mockups/v3/realizar-cuestionario.html`: maqueta estática de rendición y resultado de cuestionario.
- `docs/mockups/v3/index.html`: índice navegable de las 4 maquetas v3.
- `docs/deliveries/40-sistema-visual.md`: documentación de esta entrega.
