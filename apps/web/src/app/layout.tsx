import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/hanken-grotesk';
import './globals.css';
import { SessionProvider } from '../components/session-provider';

export const metadata: Metadata = {
  title: { default: 'Auluniva | Aprender a tu manera', template: '%s | Auluniva' },
  description:
    'Conoce Auluniva, un LMS en desarrollo que pone la identidad de cada institución en el centro.',
  icons: { icon: { url: '/marca/simbolo.svg', type: 'image/svg+xml', sizes: 'any' } },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <a className="skip-link" href="#main-content">
          Ir al contenido
        </a>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
