import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { connection } from 'next/server';
import { CustomizationAccent } from '../components/customization-accent';
import { DemoAccountsSection } from '../components/demo-accounts-section';
import { MotionFrame } from '../components/motion-frame';
import { SiteHeader, SiteFooter } from '../components/site-chrome';
import { IdentitySculpture } from '../components/identity-sculpture';
import { localeCookie, resolveLocale } from '../i18n/catalog';
import { publicDemoAccounts } from '../lib/demo-accounts';

const SHOWCASE_ITEMS = [
  {
    title: 'Inicio personal y calendario.',
    subtitle: 'Lo que viene, sin ruido.',
    body: 'Cada estudiante ve sus próximas entregas en un mazo claro, sus cursos activos, un calendario unificado en agenda o mes y la campana de notificaciones con avisos de notas, foro y plazos de 24 horas.',
    image: '/capturas/inicio-estudiante.png',
    alt: 'Inicio del estudiante en Auluniva con próximas entregas, cursos y campana de notificaciones',
  },
  {
    title: 'Cursos, cuestionarios y entregas.',
    subtitle: 'Todo en un mismo recorrido.',
    body: 'Unidades publicadas, materiales descargables y enlaces externos, tareas con autoguardado y hasta 5 adjuntos congelados al enviar, y cuestionarios de 6 tipos de pregunta con temporizador en servidor, autocorrección y cola de ensayos.',
    image: '/capturas/curso-estudiante.png',
    alt: 'Recorrido de curso del estudiante con unidades, materiales, tareas, cuestionarios y pestañas',
  },
  {
    title: 'Libro de calificaciones.',
    subtitle: 'Ponderado y listo para Excel.',
    body: 'Consolida automáticamente notas de tareas y cuestionarios por categorías ponderadas. El docente exporta actas en CSV con formato para Excel en español y cada estudiante consulta su promedio en Mis notas.',
    image: '/capturas/calificaciones-docente.png',
    alt: 'Libro de calificaciones docente con ponderaciones y exportación CSV',
  },
  {
    title: 'Foros moderados y materiales.',
    subtitle: 'Conversación y recursos del aula.',
    body: 'Foros de consultas con respuestas anidadas en hilo, espacio de anuncios solo lectura para estudiantes, moderación docente (fijar, cerrar y ocultar) y subida de archivos con arrastrar y soltar validada por contenido real.',
    image: '/capturas/foros-curso.png',
    alt: 'Foro de consultas del curso con respuestas anidadas en hilo',
    secondaryImage: '/capturas/materiales-docente.png',
    secondaryAlt: 'Gestión docente de materiales con subida arrastrando archivos',
  },
] as const;

export default async function ProjectPage() {
  await connection();
  const demoAccounts = publicDemoAccounts(process.env);
  const showDemoAccounts = demoAccounts.length > 0;
  const locale = showDemoAccounts
    ? resolveLocale(
        (await cookies()).get(localeCookie)?.value,
        (await headers()).get('accept-language') ?? '',
      )
    : 'es';
  return (
    <div className="public-shell">
      <SiteHeader />
      <main id="main-content" className="project-main" tabIndex={-1}>
        <MotionFrame>
          <section className="project-hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <h1 id="hero-title">
                Aprender.
                <br />
                <em>A tu manera.</em>
              </h1>
              <p>
                Tu institución tiene una forma propia de enseñar. Auluniva es un LMS libre con aula
                estudiantil, cuestionarios, libro de calificaciones, materiales, foros, calendario,
                notificaciones y personalización visual real desde Auluniva Studio.
              </p>
              <div className="hero-actions">
                <Link className="primary-link" href="/acceso">
                  Probar la demo <span aria-hidden="true">↗</span>
                </Link>
                <Link className="text-link" href="#vitrina">
                  Ver lo que ya hace <span aria-hidden="true">↓</span>
                </Link>
              </div>
            </div>
            <div className="hero-composition">
              <IdentitySculpture variant="hero" />
              <p className="composition-note">Distintas piezas. Un espacio propio.</p>
            </div>
          </section>

          <section id="vitrina" className="showcase-section" aria-labelledby="showcase-title">
            <div className="showcase-intro">
              <h2 id="showcase-title">
                Un LMS real.
                <br />
                <em>Listo para recorrer.</em>
              </h2>
              <p>
                Capturas directas de la instalación en funcionamiento: sin maquetas vacías, con
                permisos en servidor, PostgreSQL y diseño adaptable a escritorio y móvil.
              </p>
            </div>

            <div className="showcase-list">
              {SHOWCASE_ITEMS.map((item, idx) => (
                <article
                  key={item.title}
                  className="showcase-feature"
                  data-reverse={idx % 2 === 1 ? 'true' : 'false'}
                >
                  <div className="showcase-copy">
                    <h3>
                      {item.title}
                      <br />
                      <em>{item.subtitle}</em>
                    </h3>
                    <p>{item.body}</p>
                  </div>
                  <div className="showcase-media">
                    <figure className="showcase-shot">
                      <img src={item.image} alt={item.alt} loading="lazy" />
                    </figure>
                    {'secondaryImage' in item ? (
                      <figure className="showcase-shot showcase-shot--secondary">
                        <img src={item.secondaryImage} alt={item.secondaryAlt} loading="lazy" />
                      </figure>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section id="personalizacion" className="story-section" aria-labelledby="story-title">
            <div className="story-copy">
              <article className="story-chapter">
                <h2 id="story-title">
                  Que se sienta
                  <br />
                  <em>como tu casa.</em>
                </h2>
                <p>
                  La identidad de una institución va más allá de cambiar un logotipo. Está en las
                  letras, los colores, el ritmo y la forma de recibir a las personas.
                </p>
                <p>
                  Con Auluniva Studio ya puedes editar el tema en borrador, previsualizar el acceso
                  en vivo, deshacer cambios, exportar el diseño en JSON y publicar con historial.
                </p>
              </article>
              <article className="story-chapter">
                <h2>
                  Una estructura
                  <br />
                  <em>que te dé espacio.</em>
                </h2>
                <p>
                  Sedes, áreas, responsables, catálogo de asignaturas, periodos, grupos, importación
                  de estudiantes por CSV y matrícula masiva acompañan la realidad de cada institución
                  sin encerrarla en un único molde.
                </p>
                <p>
                  Cada operación valida sesión, rol y concesión por curso directamente en NestJS y
                  PostgreSQL.
                </p>
              </article>
              <article className="story-chapter">
                <h2>
                  Algo propio.
                  <br />
                  <em>Algo compartido.</em>
                </h2>
                <p>
                  Auluniva es software libre bajo GNU GPL v3, empaquetado con Docker multi-etapa
                  para desplegarse en tu propia infraestructura sin depender de un proveedor cerrado.
                </p>
                <p>
                  El aula funciona hoy de punta a punta y conserva una arquitectura limpia para
                  seguir creciendo con la comunidad.
                </p>
              </article>
            </div>
            <div className="story-visual">
              <div className="story-assembly">
                <IdentitySculpture variant="story" />
                <div className="assembly-content">
                  <CustomizationAccent />
                  <p>
                    Una identidad.
                    <br />
                    <em>Muchas posibilidades.</em>
                  </p>
                </div>
              </div>
              <p className="story-caption">
                Auluniva Studio en acción.
                <br />
                Personalización institucional con contraste validado y vista previa real.
              </p>
            </div>
          </section>

          <section id="proyecto" className="project-state" aria-labelledby="project-title">
            <div className="state-introduction">
              <h2 id="project-title">
                Lo que ya funciona.
                <br />
                <em>Y lo que sigue.</em>
              </h2>
              <p>
                Puedes entrar a la demo con cuentas de estudiante, docente o administración, o
                levantar tu propia instancia con Docker Compose en minutos.
              </p>
              <div className="hero-actions">
                <Link className="text-link" href="/documentacion">
                  Leer la documentación <span aria-hidden="true">↗</span>
                </Link>
                <Link className="text-link" href="/descargar">
                  Guía de instalación <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
            <dl className="project-milestones">
              <div>
                <dt>Aula y evaluación</dt>
                <dd>
                  Unidades, materiales con subida validada, tareas con adjuntos congelados y
                  devolución docente, cuestionarios de 6 tipos, libro de calificaciones ponderado,
                  exportación CSV, calendario, foros moderados y notificaciones.
                </dd>
              </div>
              <div>
                <dt>Gestión y personalización</dt>
                <dd>
                  Sedes y áreas, docentes por curso, importación CSV de estudiantes, matrícula
                  masiva, editor enriquecido y Auluniva Studio con borradores e historial.
                </dd>
              </div>
              <div>
                <dt>Próxima evolución</dt>
                <dd>
                  Editor enriquecido en foros, almacenamiento S3/GCS, MFA y recuperación de
                  contraseña, y aislamiento multi-institución completo.
                </dd>
              </div>
            </dl>
          </section>

          {showDemoAccounts ? (
            <DemoAccountsSection locale={locale} accounts={demoAccounts} />
          ) : null}

          <section className="closing-invitation" aria-labelledby="closing-title">
            <h2 id="closing-title">
              La educación cambia.
              <br />
              <em>Su espacio también puede.</em>
            </h2>
            <div className="closing-actions">
              <Link className="primary-link" href="/acceso">
                Probar la demo <span aria-hidden="true">↗</span>
              </Link>
              <Link className="text-link" href="/descargar">
                Cómo instalarlo <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </section>
        </MotionFrame>
      </main>
      <SiteFooter />
    </div>
  );
}
