import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteHeader, SiteFooter } from './site-chrome';

export interface LegalSection {
  id: string;
  title: string;
  content: ReactNode;
}

export function LegalDocument({
  title,
  introduction,
  note,
  sections,
  edition = '10 de octubre de 2026',
}: {
  title: ReactNode;
  introduction: string;
  note: ReactNode;
  sections: LegalSection[];
  edition?: string;
}) {
  return (
    <div className="public-shell">
      <SiteHeader />
      <main id="main-content" className="resource-main" tabIndex={-1}>
        <div className="resource-intro">
          <h1>{title}</h1>
          <p>{introduction}</p>
          <p className="legal-date">Edición del {edition}</p>
        </div>
        <aside className="legal-note" aria-label="Alcance de este documento">
          {note}
        </aside>
        <div className="reading-layout">
          <nav className="reading-index" aria-label="En este documento">
            {sections.map((section) => (
              <a key={section.id} href={`#${section.id}`}>
                {section.title}
              </a>
            ))}
          </nav>
          <div className="reading-content">
            {sections.map((section) => (
              <section key={section.id} id={section.id} aria-labelledby={`title-${section.id}`}>
                <h2 id={`title-${section.id}`}>{section.title}</h2>
                {section.content}
              </section>
            ))}
            <nav className="legal-related" aria-label="Otros documentos del proyecto">
              <Link href="/terminos">Términos y condiciones</Link>
              <Link href="/privacidad">Privacidad</Link>
              <Link href="/licencia">Licencia y créditos</Link>
            </nav>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
