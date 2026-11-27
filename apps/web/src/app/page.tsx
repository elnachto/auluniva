import Link from 'next/link';
import { CustomizationAccent } from '../components/customization-accent';
import { MotionFrame } from '../components/motion-frame';
import { SiteHeader, SiteFooter } from '../components/site-chrome';
import { IdentitySculpture } from '../components/identity-sculpture';

export default function ProjectPage() {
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
                Tu institución tiene una forma propia de enseñar. Auluniva nace para darle un
                espacio que también sea suyo: en su organización, su apariencia y su manera de
                recibir a las personas.
              </p>
              <div className="hero-actions">
                <Link className="primary-link" href="#personalizacion">
                  Conoce la idea <span aria-hidden="true">↓</span>
                </Link>
                <Link className="text-link" href="/descargar">
                  Cómo empezar <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
            <div className="hero-composition">
              <IdentitySculpture variant="hero" />
              <p className="composition-note">Distintas piezas. Un espacio propio.</p>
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
                  Por eso la personalización es parte de la arquitectura de Auluniva desde el
                  comienzo.
                </p>
              </article>
              <article className="story-chapter">
                <h2>
                  Una estructura
                  <br />
                  <em>que te dé espacio.</em>
                </h2>
                <p>
                  Un campus, varios campus, facultades o departamentos. La organización académica
                  deberá acompañar la realidad de cada institución, sin obligarla a encajar en un
                  único esquema.
                </p>
                <p>
                  Comenzamos con una institución por instalación y dejamos documentado el camino
                  hacia varias.
                </p>
              </article>
              <article className="story-chapter">
                <h2>
                  Algo propio.
                  <br />
                  <em>Algo compartido.</em>
                </h2>
                <p>
                  Queremos construir un LMS abierto que las instituciones puedan adaptar y que otras
                  personas puedan ayudar a mejorar.
                </p>
                <p>
                  El editor visual llegará después. Hoy damos el primer paso con una base real y un
                  lenguaje visual que admite distintas expresiones.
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
                Un gesto de lo que imaginamos.
                <br />
                La personalización institucional se construirá paso a paso.
              </p>
            </div>
          </section>

          <section id="proyecto" className="project-state" aria-labelledby="project-title">
            <div className="state-introduction">
              <h2 id="project-title">
                Un proyecto joven.
                <br />
                <em>Una dirección clara.</em>
              </h2>
              <p>
                Auluniva está en sus primeras iteraciones. Puedes recorrer esta presentación y
                probar la base local; el campus académico todavía está por construir.
              </p>
              <Link className="text-link" href="/documentacion">
                Leer la documentación <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <dl className="project-milestones">
              <div>
                <dt>Ya puedes probar</dt>
                <dd>
                  La conexión de servicios, el registro de tu institución y su primera cuenta
                  administradora, con acceso y cierre de sesión reales, y creación de campus y
                  unidades.
                </dd>
              </div>
              <div>
                <dt>El próximo paso</dt>
                <dd>Revisar las primeras unidades y definir sus relaciones y edición.</dd>
              </div>
              <div>
                <dt>Lo que viene después</dt>
                <dd>
                  Relaciones académicas, cursos, actividades y un editor de personalización. Son
                  objetivos, aún no funciones disponibles.
                </dd>
              </div>
            </dl>
          </section>

          <section className="closing-invitation" aria-labelledby="closing-title">
            <h2 id="closing-title">
              La educación cambia.
              <br />
              <em>Su espacio también puede.</em>
            </h2>
            <Link className="primary-link" href="/descargar">
              Acompaña el comienzo <span aria-hidden="true">↗</span>
            </Link>
          </section>
        </MotionFrame>
      </main>
      <SiteFooter />
    </div>
  );
}
