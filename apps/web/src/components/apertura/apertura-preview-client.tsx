'use client';

import { useState, type CSSProperties } from 'react';
import { defaults, themeTokens } from '@auluniva/appearance';
import {
  ActivityMark,
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  ProgressRing,
  StackDeck,
  Tabs,
  VolumeObject,
  type ActivityKind,
} from './index';

const PALETTES = [
  { id: 'cinnabar', label: 'Cinabrio (base)', color: '#ce3225' },
  { id: 'forest', label: 'Bosque (Studio)', color: '#1f6a56' },
  { id: 'indigo', label: 'Índigo (Studio)', color: '#2e439c' },
] as const;

const OBJECT_ITEMS: readonly { kind: ActivityKind; name: string; usage: string; value?: string }[] =
  [
    { kind: 'assignment', name: 'Tarea', usage: 'Losa cinabrio con hoja blanca' },
    { kind: 'quiz', name: 'Cuestionario', usage: 'Esfera brillante con marca' },
    { kind: 'material', name: 'Material', usage: 'Baldosas apiladas con lomo' },
    { kind: 'forum', name: 'Foro', usage: 'Burbujas superpuestas' },
    { kind: 'grade', name: 'Calificación', usage: 'Ficha con número real', value: '85' },
  ];

export function AperturaPreviewClient() {
  const [motionOn, setMotionOn] = useState(true);
  const [paletteId, setPaletteId] = useState<(typeof PALETTES)[number]['id']>('cinnabar');
  const [activeTab, setActiveTab] = useState<'unidades' | 'tareas' | 'cuestionarios' | 'foros'>(
    'unidades',
  );
  const [selectedCard, setSelectedCard] = useState<string>('due-1');

  const activePalette = PALETTES.find((item) => item.id === paletteId) ?? PALETTES[0];
  const tokens = themeTokens({
    ...defaults,
    brandColor: activePalette.color,
    canvas: 'white',
  }) as CSSProperties;

  return (
    <div
      className="ap3-canvas"
      style={tokens}
      data-motion={motionOn ? 'on' : 'off'}
      data-visible="true"
    >
      <div
        style={{
          width: 'min(100% - 2.5rem, 76rem)',
          marginInline: 'auto',
          paddingBlock: '1.5rem 4rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            paddingBottom: '1.25rem',
            borderBottom: '1px solid var(--ap3-line)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <img src="/marca/auluniva.svg" alt="Auluniva" width={150} height={36} />
            <span style={{ color: 'var(--color-muted)', fontSize: '0.9375rem' }}>
              Vista previa interna · Apertura viva 3.0
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
            {PALETTES.map((item) => (
              <PillButton
                key={item.id}
                size="sm"
                tone={paletteId === item.id ? 'brand' : 'quiet'}
                onClick={() => setPaletteId(item.id)}
              >
                {item.label}
              </PillButton>
            ))}
            <PillButton size="sm" tone="quiet" onClick={() => setMotionOn((v) => !v)}>
              {motionOn ? 'Pausar movimiento' : 'Activar movimiento'}
            </PillButton>
          </div>
        </div>

        <main id="main-content" tabIndex={-1}>
          <PageHeading
            humanAccent="hecho para el aula real."
            primary="Tus cursos."
            secondary="Lo que viene."
            lead="Sistema visual Apertura viva 3.0: lienzo blanco, tipografía en dos tonos, objetos volumétricos por actividad y datos reales sin tarjetas anidadas."
            actions={
              <>
                <PillButton href="#mazo" arrow="down">
                  Ver componentes
                </PillButton>
                <ArrowLink href="#objetos" direction="down">
                  Explorar los 5 objetos
                </ArrowLink>
              </>
            }
            aside={<VolumeObject kind="assignment" size="lg" float />}
          />

          <section
            id="objetos"
            aria-labelledby="objetos-title"
            style={{ paddingBlock: '2.5rem', borderTop: '1px solid var(--ap3-line)' }}
          >
            <h2
              id="objetos-title"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.65rem, 3vw, 2.5rem)',
                fontWeight: 650,
                letterSpacing: '-0.04em',
                margin: '0 0 0.5rem',
              }}
            >
              Objetos volumétricos por actividad
            </h2>
            <p style={{ color: 'var(--color-muted)', margin: '0 0 2rem', maxWidth: '42rem' }}>
              Un objeto propio para cada tipo de actividad. Todos responden al color institucional
              de Studio.
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 9rem), 1fr))',
                gap: '2rem 1.5rem',
                alignItems: 'end',
              }}
            >
              {OBJECT_ITEMS.map((item) => (
                <div
                  key={item.kind}
                  style={{ display: 'grid', justifyItems: 'start', gap: '0.75rem' }}
                >
                  <VolumeObject kind={item.kind} size="md" value={item.value} float />
                  <ActivityMark kind={item.kind} label={item.name} />
                  <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '0.875rem' }}>
                    {item.usage}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section
            id="mazo"
            aria-labelledby="mazo-title"
            style={{ paddingBlock: '2.5rem', borderTop: '1px solid var(--ap3-line)' }}
          >
            <h2
              id="mazo-title"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.65rem, 3vw, 2.5rem)',
                fontWeight: 650,
                letterSpacing: '-0.04em',
                margin: '0 0 0.5rem',
              }}
            >
              Mazo inclinado · StackDeck
            </h2>
            <p style={{ color: 'var(--color-muted)', margin: '0 0 1.5rem', maxWidth: '42rem' }}>
              Próximas entregas y cuestionarios en el inicio del estudiante. En móvil se apila en
              una columna limpia.
            </p>
            <StackDeck
              ariaLabel="Próximas actividades"
              activeId={selectedCard}
              items={[
                {
                  id: 'due-1',
                  kind: 'assignment',
                  kindLabel: 'Tarea',
                  title: 'Práctica 1: Arreglos y funciones',
                  course: 'Programación 1 · SIS-112',
                  dueLabel: '30 nov · 23:59',
                  countdown: 'En 3 días',
                  actionLabel: 'Abrir tarea',
                  onSelect: () => setSelectedCard('due-1'),
                },
                {
                  id: 'due-2',
                  kind: 'quiz',
                  kindLabel: 'Cuestionario',
                  title: 'Control de lectura: Complejidad',
                  course: 'Estructuras de Datos · SIS-210',
                  dueLabel: '2 dic · 18:00',
                  countdown: 'En 5 días',
                  actionLabel: 'Rendir ahora',
                  onSelect: () => setSelectedCard('due-2'),
                },
                {
                  id: 'due-3',
                  kind: 'forum',
                  kindLabel: 'Foro',
                  title: 'Debate: Patrones de memoria',
                  course: 'Arquitectura · SIS-204',
                  dueLabel: '4 dic · 20:00',
                  countdown: 'En 7 días',
                  actionLabel: 'Participar',
                  onSelect: () => setSelectedCard('due-3'),
                },
              ]}
            />
          </section>

          <section
            aria-labelledby="acciones-title"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 16rem), 1fr))',
              gap: '2.5rem',
              paddingBlock: '2.5rem',
              borderTop: '1px solid var(--ap3-line)',
            }}
          >
            <div>
              <h2
                id="acciones-title"
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(1.5rem, 2.6vw, 2rem)',
                  fontWeight: 650,
                  letterSpacing: '-0.035em',
                  margin: '0 0 1.25rem',
                }}
              >
                Acciones y marcas
              </h2>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: '0.875rem', alignItems: 'center' }}
              >
                <PillButton arrow="up-right">Enviar respuesta</PillButton>
                <PillButton tone="quiet">Guardar borrador</PillButton>
                <PillButton disabled>Cerrado</PillButton>
              </div>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginTop: '1.25rem' }}
              >
                <ArrowLink direction="up-right" tone="brand">
                  Ver recibo de entrega
                </ArrowLink>
                <ArrowLink direction="down">Ir a las instrucciones</ArrowLink>
              </div>
              <p className="ap3-human-accent" style={{ marginTop: '1.25rem', marginBottom: 0 }}>
                «Excelente claridad en el análisis de casos borde, Ana.» — Prof. Carlos Mendoza
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(1.5rem, 2.6vw, 2rem)',
                  fontWeight: 650,
                  letterSpacing: '-0.035em',
                  margin: '0 0 1.25rem',
                }}
              >
                Progreso real · ProgressRing
              </h2>
              <div style={{ display: 'grid', gap: '1.25rem' }}>
                <ProgressRing
                  value={67}
                  label="Programación 1"
                  detail="4 de 6 actividades completadas"
                />
                <ProgressRing
                  value={85}
                  tone="grade"
                  label="Última nota publicada"
                  detail="85 / 100 · Práctica 1"
                />
              </div>
            </div>
          </section>

          <section
            aria-labelledby="tabs-title"
            style={{ paddingBlock: '2.5rem', borderTop: '1px solid var(--ap3-line)' }}
          >
            <h2
              id="tabs-title"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.65rem, 3vw, 2.5rem)',
                fontWeight: 650,
                letterSpacing: '-0.04em',
                margin: '0 0 1.25rem',
              }}
            >
              Pestañas accesibles sin scroll horizontal
            </h2>
            <Tabs
              label="Secciones del curso"
              value={activeTab}
              onChange={setActiveTab}
              items={[
                {
                  value: 'unidades',
                  label: 'Unidades',
                  count: 3,
                  content: (
                    <div style={{ display: 'grid', gap: '1rem', maxWidth: '46rem' }}>
                      <p style={{ margin: 0, color: 'var(--color-muted)' }}>
                        En escritorio las pestañas envuelven sin desbordar; en móvil pasan a un
                        selector nativo accesible.
                      </p>
                      <ActivityMark kind="material" label="Unidad 1 · Fundamentos de memoria" />
                    </div>
                  ),
                },
                {
                  value: 'tareas',
                  label: 'Tareas',
                  count: 2,
                  content: (
                    <div style={{ display: 'grid', gap: '1rem', maxWidth: '46rem' }}>
                      <ActivityMark kind="assignment" label="Práctica 1 · Entrega el 30 nov." />
                    </div>
                  ),
                },
                {
                  value: 'cuestionarios',
                  label: 'Cuestionarios',
                  count: 1,
                  content: (
                    <div style={{ display: 'grid', gap: '1rem', maxWidth: '46rem' }}>
                      <ActivityMark kind="quiz" label="Control 1 · 20 minutos · 1 intento" />
                    </div>
                  ),
                },
                {
                  value: 'foros',
                  label: 'Foros',
                  count: 0,
                  content: (
                    <EmptyState
                      kind="forum"
                      title="Todavía no hay debates abiertos."
                      description="Cuando el docente publique el primer hilo o habilite consultas, lo verás en esta vista."
                      action={<PillButton arrow="right">Iniciar primer tema</PillButton>}
                    />
                  ),
                },
              ]}
            />
          </section>

          <section style={{ paddingTop: '1.5rem' }}>
            <EmptyState
              kind="material"
              title="Esta unidad aún no tiene materiales."
              description="Cuando el equipo docente suba lecturas o guías de laboratorio, aparecerán aquí en orden de estudio."
              action={<ArrowLink direction="up-right">Volver al inicio del curso</ArrowLink>}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
