import type { Metadata } from 'next';
import Link from 'next/link';
import { InstallationStatus } from '../../components/installation-status';
import { InstitutionSetup } from '../../components/institution-setup';
import { AccountAccess } from '../../components/account-access';
import { SiteHeader, SiteFooter } from '../../components/site-chrome';

export const metadata: Metadata = {
  title: 'Mi instalación',
  description: 'Comprueba los servicios y registra la institución de esta instalación de Auluniva.',
};

export default function InstallationPage() {
  return (
    <div className="public-shell">
      <SiteHeader active="installation" />
      <main id="main-content" className="resource-main installation-main" tabIndex={-1}>
        <div className="resource-intro">
          <h1>
            Tu institución.
            <br />
            <em>Su propio comienzo.</em>
          </h1>
          <p>
            Comprueba la conexión y registra la institución que usará esta instalación. Este primer
            registro requiere la clave de la persona responsable de instalar Auluniva.
          </p>
          <Link className="text-link" href="/documentacion#primer-registro">
            Ayuda para el primer registro <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <InstallationStatus />
        <InstitutionSetup />
        <AccountAccess mode="setup" />
      </main>
      <SiteFooter />
    </div>
  );
}
