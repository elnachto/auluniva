import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '../../components/site-chrome';

export const metadata: Metadata = {
  title: 'Descargas',
  description: 'Disponibilidad de versiones y guía de desarrollo local de Auluniva.',
};

export default function DownloadsPage() {
  return (
    <div className="public-shell">
      <SiteHeader active="downloads" />
      <main id="main-content" className="resource-main" tabIndex={-1}>
        <div className="resource-intro">
          <h1>
            Todo empieza
            <br />
            <em>con un primer paso.</em>
          </h1>
          <p>
            Auluniva se está construyendo. Aquí reuniremos las versiones y las instrucciones para
            instalarla a medida que estén listas.
          </p>
        </div>
        <div className="download-layout">
          <section className="release-note">
            <h2>La primera versión está en camino.</h2>
            <p>
              La base de desarrollo tiene versión interna 0.1.0. Todavía no publicamos un
              instalador, un paquete del LMS ni una versión apta para producción.
            </p>
            <p>
              Antes de ofrecer una descarga pública necesitamos construir el recorrido académico,
              preparar la recuperación de cuentas, validar el despliegue y completar los avisos de
              distribución.
            </p>
            <p>
              El material original se licencia bajo{' '}
              <Link href="/licencia">GNU GPLv3 o posterior</Link>. Puedes consultar y descargar su
              texto completo.
            </p>
            <Link className="text-link" href="/#proyecto">
              Ver el estado del proyecto <span aria-hidden="true">↗</span>
            </Link>
          </section>
          <section className="guide-download">
            <h2>Una guía para probarlo localmente.</h2>
            <p>
              Si ya tienes una copia del proyecto, guarda los requisitos, comandos y pasos del
              primer registro. Un archivo de texto que puedes consultar sin conexión.
            </p>
            <a className="primary-link" href="/auluniva-guia-local.txt" download>
              Descargar guía local <span aria-hidden="true">↓</span>
            </a>
            <p className="download-detail">
              TXT · Español · Guía de desarrollo, 10 de octubre de 2026
            </p>
            <Link className="text-link" href="/documentacion">
              Leer la guía en el sitio <span aria-hidden="true">↗</span>
            </Link>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
