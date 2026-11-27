import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '../../components/site-chrome';

export const metadata: Metadata = {
  title: 'Documentación',
  description: 'Primeros pasos, alcance y guía local de Auluniva.',
};

export default function DocumentationPage() {
  return (
    <div className="public-shell">
      <SiteHeader active="documentation" />
      <main id="main-content" className="resource-main" tabIndex={-1}>
        <div className="resource-intro">
          <h1>
            Un buen comienzo
            <br />
            <em>se entiende.</em>
          </h1>
          <p>
            Esta guía acompaña la versión de desarrollo. Para probarla necesitas una copia del
            proyecto; todavía no hay una distribución pública lista para producción.
          </p>
        </div>
        <div className="reading-layout">
          <nav className="reading-index" aria-label="En esta guía">
            <a href="#alcance">Qué puedes probar</a>
            <a href="#instalacion">Ejecutar localmente</a>
            <a href="#primer-registro">Registrar tu institución</a>
            <a href="#primera-cuenta">Tu primera cuenta</a>
            <a href="#organizacion">Organización académica</a>
            <a href="#colaborar">Colaborar</a>
          </nav>
          <div className="reading-content">
            <section id="alcance">
              <h2>Qué puedes probar hoy</h2>
              <p>
                Web y API conectadas con PostgreSQL, comprobaciones de disponibilidad y un primer
                registro institucional persistente. Una institución por instalación.
              </p>
              <p>
                La primera cuenta administradora ya puede crearse y entrar con una sesión
                persistente. Ya puedes crear campus y otras unidades con tipos propios desde
                Organización académica. Relaciones, edición, cursos y demás cuentas aún no están
                disponibles. Tampoco hay un servicio de alojamiento ni un registro público de
                estudiantes.
              </p>
            </section>
            <section id="instalacion">
              <h2>Ejecutar localmente</h2>
              <p>
                Necesitas Node.js 24 LTS, pnpm 10.34.6 y Docker Desktop con contenedores Linux. El
                proyecto selecciona Node.js 24.21.0 sin sustituir tu instalación global.
              </p>
              <p>
                En una copia nueva, prepara las variables siguiendo el README: archivos de entorno
                de raíz, API, web y migraciones. El rol de migración es distinto del que utiliza la
                API.
              </p>
              <p>Desde la carpeta del proyecto en PowerShell:</p>
              <pre>
                <code>
                  {
                    'pnpm.cmd install\ndocker compose up -d --wait\npnpm.cmd db:migrate\npnpm.cmd dev'
                  }
                </code>
              </pre>
              <p>
                Abre <Link href="/instalacion">Mi instalación</Link>. El entorno local utiliza el
                puerto 3000 para la web, 3001 para la API y 5433 para PostgreSQL.
              </p>
              <p>
                Desde otra terminal ejecuta <code>pnpm.cmd test</code>. Para comprobar el registro
                con una base aislada, usa <code>pnpm.cmd test:institution</code>; para cuentas y
                sesiones, <code>pnpm.cmd test:identity</code>; para organización y accesos
                indebidos, <code>pnpm.cmd test:organization</code>.
              </p>
              <p>
                Antes de compilar, detén el servidor de desarrollo. Los pasos de configuración
                completos se conservan en <code>README.md</code> y <code>docs/testing.md</code> de
                tu copia del proyecto.
              </p>
              <a className="text-link" href="/auluniva-guia-local.txt" download>
                Guardar esta guía local (TXT) <span aria-hidden="true">↓</span>
              </a>
            </section>
            <section id="primer-registro">
              <h2>Registrar tu institución</h2>
              <ol>
                <li>En «Mi instalación», comprueba que ambos servicios estén disponibles.</li>
                <li>
                  Introduce el nombre y un código: de 2 a 50 letras sin acentos, números o guiones,
                  empezando con una letra.
                </li>
                <li>
                  Usa la clave <code>SETUP_TOKEN</code> preparada en el entorno de la API. Es una
                  clave del instalador, no una contraseña de estudiante.
                </li>
                <li>Revisa los datos y guarda. El registro se realiza una sola vez.</li>
                <li>Recarga para comprobar que la identidad permanece guardada.</li>
              </ol>
              <p>
                Si no dispones de la clave, solicítala a la persona que instaló el sistema. Nunca
                compartas los archivos de entorno con secretos.
              </p>
            </section>
            <section id="primera-cuenta">
              <h2>Tu primera cuenta</h2>
              <p>
                Después de guardar la institución, pulsa «Volver a consultar» en «Tu primera
                cuenta». Introduce tu nombre, correo y una contraseña de entre 15 y 128 caracteres.
                Repítela y utiliza la misma clave del instalador para autorizar la creación.
              </p>
              <p>
                Este registro también se hace una sola vez. Después abre{' '}
                <Link href="/acceso">Entrar</Link>, comprueba tu institución y cierra la sesión. Una
                vez creadas ambas, la persona que instala puede retirar <code>SETUP_TOKEN</code> y
                reiniciar la API; el acceso seguirá funcionando.
              </p>
              <p>
                En desarrollo usa siempre <code>http://127.0.0.1:3000</code>: debe coincidir con{' '}
                <code>WEB_ORIGIN</code> de la API. No intercambies localhost y 127.0.0.1. La sesión
                dura ocho horas; recuperación de contraseñas y verificación de correo todavía están
                pendientes.
              </p>
            </section>
            <section id="organizacion">
              <h2>Organizar tu institución</h2>
              <p>
                Con tu sesión administradora abre{' '}
                <Link href="/administracion/organizacion">Organización académica</Link>. Guarda un
                nombre, un tipo propio y un código único en tu institución. Campus y Facultad son
                sugerencias, no niveles obligatorios.
              </p>
              <p>
                La lista y la creación requieren permisos comprobados por la API. Cada creación
                conserva un evento con su autor y fecha. Por ahora no hay edición, borrado ni
                relaciones entre unidades; estas unidades no son cursos ni carreras. Recarga para
                comprobar la persistencia.
              </p>
            </section>
            <section id="colaborar">
              <h2>Construir con otras personas</h2>
              <p>
                Queremos que Auluniva evolucione como proyecto open source. El material original
                adopta GNU GPLv3 o posterior. Puedes leer{' '}
                <Link href="/licencia">la licencia y los créditos</Link>; el repositorio público y
                las reglas de contribución aún se preparan.
              </p>
              <p>
                Si ya colaboras en esta copia, empieza por <code>AGENTS.md</code>,{' '}
                <code>docs/architecture.md</code>, las decisiones y el diario de desarrollo. El
                lenguaje visual se documenta en <code>STYLE_NAME.md</code>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
