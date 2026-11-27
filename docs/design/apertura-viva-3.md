# Apertura viva 3.0

Sistema visual de Auluniva para el LMS real. Traslada la claridad, la tipografía y los volúmenes de la portada pública al trabajo diario de estudiantes y docentes sobre lienzo blanco.

## Principios en positivo

- **Lienzo blanco (`#ffffff`)**: separa bloques mediante espacio negativo, jerarquía tipográfica y columnas. Reserva la elevación para capas reales (diálogos, menús) y para los objetos volumétricos y el mazo de tarjetas inclinadas.
- **Títulos en dos tonos**: usa Bricolage Grotesque Variable con la primera línea en grafito (`--color-text`) y la segunda en cinabrio (`--color-accent`), siempre con texto real de la pantalla (`"Tus cursos. / Lo que viene."`, `"Práctica 1. / Entrega el 30 nov."`).
- **Composición asimétrica en escritorio**: texto y lectura a la izquierda, objeto volumétrico o datos reales a la derecha. En móvil (`<= 48rem`), fluye a una sola columna legible.
- **Acciones jerarquizadas**: botón píldora cinabrio (`PillButton`) para la acción principal; enlaces de texto con flecha `↗` o `↓` (`ArrowLink`) para acciones secundarias.
- **Acento cursivo cálido**: usa `.ap3-human-accent` únicamente en momentos humanos reales (saludo personal, devolución firmada del docente, resultado de un cuestionario).
- **Datos reales con forma**: expresa progreso real con anillos y barras en cinabrio sobre blanco (`ProgressRing`) y contadores reales de días. Nunca muestres métricas inventadas.
- **Movimiento seguro**: acompaña la entrada y los cambios de estado sin ocultar nunca el contenido (`opacity` siempre visible desde el inicio). Respeta `[data-motion="off"]`, `[data-visible="false"]` y `prefers-reduced-motion: reduce`.

## Tokens (`apps/web/src/styles/apertura-3.css`)

Todos los tokens derivan de los tokens institucionales de `tokens.css` y `@auluniva/appearance` para que Studio personalice color, tipografía y radios de forma automática.

| Token                    | Derivación                                                        | Uso                                   |
| ------------------------ | ----------------------------------------------------------------- | ------------------------------------- |
| `--activity-assignment`  | `var(--color-brand)`                                              | Tareas y entregas                     |
| `--activity-quiz`        | `color-mix(in srgb, var(--color-brand) 78%, var(--color-deep))`   | Cuestionarios                         |
| `--activity-material`    | `var(--color-text)`                                               | Materiales y lecturas                 |
| `--activity-forum`       | `color-mix(in srgb, var(--color-brand) 52%, var(--color-text))`   | Foros y anuncios                      |
| `--activity-grade`       | `var(--color-success)`                                            | Calificaciones y logros               |
| `--ap3-canvas`           | `var(--color-surface)`                                            | Fondo principal de lectura            |
| `--ap3-surface-quiet`    | `color-mix(in srgb, var(--color-soft) 68%, var(--color-surface))` | Paneles auxiliares sin sombra         |
| `--ap3-surface-warm`     | `var(--color-tint)`                                               | Momentos de bienvenida o confirmación |
| `--ap3-shadow-object`    | Sombra de profundidad para SVG 3D                                 | Exclusiva de `VolumeObject`           |
| `--ap3-shadow-deck-edge` | Canto sólido 3D de tarjeta inclinada                              | Exclusiva de `StackDeck`              |
| `--ap3-shadow-layer`     | Sombra de capa flotante                                           | Diálogos y menús                      |
| `--ap3-radius-pill`      | `999px`                                                           | `PillButton`                          |
| `--ap3-radius-deck`      | `calc(var(--radius-panel) * 1.15)`                                | Tarjetas de `StackDeck`               |

## Escala tipográfica fluida y espaciado

- **Título principal (`display`)**: `clamp(2.25rem, 5.2vw, 4.5rem)`, Bricolage Grotesque `650`, `line-height: 1.02`, `letter-spacing: -0.045em`, `"opsz" 72`.
- **Título compacto (`compact`)**: `clamp(1.875rem, 3.6vw, 3rem)`, Bricolage Grotesque `650`, `line-height: 1.06`, `"opsz" 48`.
- **Subtítulo de sección**: `clamp(1.5rem, 2.6vw, 2.125rem)`, Bricolage Grotesque `650`, `line-height: 1.12`.
- **Cuerpo de lectura**: Hanken Grotesk `1.0625rem` (`17px`), `line-height: 1.6`, ancho máximo `38rem`–`45rem`.
- **Espaciado**: usa múltiplos de `--space-4` (`1rem`), `--space-6` (`1.5rem`), `--space-8` (`2rem`) y `--space-12` (`3rem`). Separa secciones por aire y líneas funcionales sutiles (`--ap3-line`), no por cajas anidadas.

## Cuándo usar cada objeto volumétrico (`VolumeObject`)

| Tipo (`kind`) | Pieza 3D                                          | Cuándo usarlo                                                                    |
| ------------- | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| `assignment`  | Losa cinabrio con hoja blanca                     | Cabecera de tarea, vista vacía de tareas, portada de curso orientado a prácticas |
| `quiz`        | Esfera cinabrio brillante con marca sobre baldosa | Cabecera de cuestionario, estado vacío del banco, portada de evaluación          |
| `material`    | Baldosas cerámicas apiladas con lomo cinabrio     | Cabecera de unidad/lecturas, estado vacío de materiales                          |
| `forum`       | Burbujas volumétricas superpuestas                | Cabecera de foros, estado vacío sin temas publicados                             |
| `grade`       | Ficha volumétrica con número real opcional        | Resultado de cuestionario, nota publicada, logro completado                      |

Usa **un solo objeto** por cabecera de página o estado vacío. Nunca repitas el logo 3D genérico en cada pantalla.

## Cinco plantillas de página

1. **Inicio personal**: encabezado con saludo cursivo + `PageHeading` dos tonos; bloque superior con `StackDeck` («Lo que viene») y `ProgressRing` por curso; debajo, cursos con portada (`VolumeObject` o imagen real).
2. **Aula del curso**: `PageHeading` asimétrico con `VolumeObject` y `ProgressRing` del curso; `Tabs` accesibles debajo; unidades ordenadas en lista abierta con `ActivityMark` y estado hecho/pendiente.
3. **Lista (catálogos, foros, calendario)**: `PageHeading` compacto + acción principal en `PillButton`; filas limpias separadas por `--ap3-line` sin tarjetas anidadas; `EmptyState` cuando no hay registros.
4. **Detalle (tarea, debate, entrega)**: `PageHeading` con fecha real en segunda línea y `VolumeObject`; grilla asimétrica `minmax(0, 1.4fr) minmax(16rem, 0.8fr)` con lectura a la izquierda y metadatos/plazos en `<dl>` a la derecha.
5. **Formulario (entregar, crear cuestionario, acceso)**: introducción a la izquierda en lienzo blanco; formulario limpio a la derecha con controles accesibles (`min-height: 3rem`), foco visible y `PillButton` al cierre.

## Componentes compartidos (`apps/web/src/components/apertura/`)

### `PageHeading`

```tsx
<PageHeading
  humanAccent="Hola, Ana."
  primary="Tus cursos."
  secondary="Lo que viene."
  lead="Tienes dos entregas esta semana y un cuestionario abierto."
  actions={
    <PillButton href="/aula" arrow="right">
      Ir al curso
    </PillButton>
  }
  aside={<VolumeObject kind="assignment" size="lg" float />}
/>
```

### `VolumeObject`

```tsx
<VolumeObject kind="grade" size="md" value="85" />
```

### `StackDeck`

```tsx
<StackDeck
  ariaLabel="Próximas entregas"
  items={[
    {
      id: 'a-1',
      kind: 'assignment',
      kindLabel: 'Tarea',
      title: 'Práctica 1: Arreglos y funciones',
      course: 'Programación 1 · SIS-112',
      dueLabel: '30 nov · 23:59',
      countdown: 'En 3 días',
      actionLabel: 'Abrir tarea',
      href: '/aula/sis-112/tareas/1',
    },
  ]}
/>
```

### `PillButton` y `ArrowLink`

```tsx
<PillButton href="/aula/sis-112" arrow="up-right">Abrir curso</PillButton>
<ArrowLink href="#unidades" direction="down">Ver unidades</ArrowLink>
```

### `ActivityMark`

```tsx
<ActivityMark kind="quiz" label="Cuestionario" />
```

### `ProgressRing`

```tsx
<ProgressRing value={67} label="Avance del curso" detail="4 de 6 actividades" />
```

### `EmptyState`

```tsx
<EmptyState
  kind="forum"
  title="Aún no hay temas en este foro."
  description="Cuando el docente o un estudiante inicie una conversación, aparecerá aquí."
  action={
    <PillButton onClick={onCreate} arrow="right">
      Crear primer tema
    </PillButton>
  }
/>
```

### `Tabs`

```tsx
<Tabs
  label="Secciones del curso"
  value={tab}
  onChange={setTab}
  items={[
    { value: 'unidades', label: 'Unidades', count: 4, content: <UnitsList /> },
    { value: 'tareas', label: 'Tareas', count: 3, content: <AssignmentsList /> },
  ]}
/>
```
