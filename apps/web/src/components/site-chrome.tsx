import Link from 'next/link';
import { BrandLink } from './brand-link';

type Section = 'documentation' | 'downloads' | 'installation' | 'access';

export function SiteHeader({ active }: { active?: Section }) {
  return (
    <header className="public-header">
      <BrandLink />
      <nav className="public-nav" aria-label="Navegación principal">
        <Link href="/#proyecto">El proyecto</Link>
        <Link href="/#personalizacion">Personalización</Link>
        <Link href="/documentacion" aria-current={active === 'documentation' ? 'page' : undefined}>
          Documentación
        </Link>
        <Link href="/descargar" aria-current={active === 'downloads' ? 'page' : undefined}>
          Descargas
        </Link>
        <Link href="/acceso" aria-current={active === 'access' ? 'page' : undefined}>
          Entrar
        </Link>
      </nav>
      <Link
        className="installation-link"
        href="/instalacion"
        aria-current={active === 'installation' ? 'page' : undefined}
      >
        Mi instalación <span aria-hidden="true">↗</span>
      </Link>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="public-footer">
      <div>
        <BrandLink footer />
        <p>Un lugar para aprender. Espacio para ser tú.</p>
      </div>
      <nav aria-label="Recursos del proyecto">
        <Link href="/documentacion">Documentación</Link>
        <Link href="/descargar">Descargas y estado</Link>
        <Link href="/#proyecto">Hacia dónde vamos</Link>
      </nav>
      <nav aria-label="Información legal">
        <Link href="/terminos">Términos y condiciones</Link>
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/licencia">Licencia y créditos</Link>
      </nav>
      <p className="footer-status">En desarrollo · Sin versión pública todavía</p>
    </footer>
  );
}
