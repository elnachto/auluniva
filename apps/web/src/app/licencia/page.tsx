import type { Metadata } from 'next';
import { LegalDocument } from '../../components/legal-document';

export const metadata: Metadata = {
  title: 'Licencia y créditos',
  description: 'GNU GPLv3 o posterior, autoría y componentes de terceros de Auluniva.',
};

export default function LicensePage() {
  return (
    <LegalDocument
      edition="27 de octubre de 2026"
      title={
        <>
          Abierto para usar.
          <br />
          <em>Abierto para crecer.</em>
        </>
      }
      introduction="Auluniva adopta GNU GPL versión 3 o posterior: un modelo de software libre que mantiene las libertades al compartir el proyecto."
      note={
        <>
          <strong>GNU GPLv3 o posterior · GPL-3.0-or-later.</strong>
          <p>
            © 2026 los autores y colaboradores de Auluniva. El material original se ofrece sin
            garantía en los términos de la licencia. Puedes redistribuirlo y modificarlo conforme a
            ella; aquí tienes acceso al texto completo.
          </p>
          <a className="text-link" href="/avisos/gpl-3.0.txt" download>
            Descargar la licencia completa (TXT) <span aria-hidden="true">↓</span>
          </a>
        </>
      }
      sections={[
        {
          id: 'libertades',
          title: 'Qué puedes hacer',
          content: (
            <>
              <p>
                Usar Auluniva, estudiar su código, adaptarlo a tu institución y compartir copias. Se
                permiten usos comerciales y servicios de pago; la licencia del software no exige un
                precio para todos los servicios que alguien pueda ofrecer.
              </p>
              <p>
                La licencia está incorporada a esta copia del proyecto. El repositorio público y una
                distribución instalable todavía están en preparación.
              </p>
            </>
          ),
        },
        {
          id: 'compartir',
          title: 'Al compartir el software',
          content: (
            <>
              <p>
                Conserva los avisos de autoría y licencia, entrega su texto, identifica los cambios
                y facilita el código fuente correspondiente de las versiones que distribuyas, según
                las condiciones de la GPL.
              </p>
              <p>
                Las versiones modificadas que distribuyas deben preservar esas libertades. Un
                servicio por red sin entregar una copia no equivale por sí solo a distribución bajo
                GPL; no estamos usando AGPL.
              </p>
              <p>
                Esta explicación es un resumen. El{' '}
                <a href="/avisos/gpl-3.0.txt">texto completo de GNU GPLv3</a> establece las
                condiciones.
              </p>
            </>
          ),
        },
        {
          id: 'creditos',
          title: 'Reconocer a quienes lo construyen',
          content: (
            <>
              <p>
                Auluniva se desarrolla con aportes de sus autores y colaboradores. Los avisos
                existentes se conservan; la lista nominal de contribuciones se documentará al abrir
                el repositorio.
              </p>
              <p>
                Nos gustaría que las instituciones reconocieran el proyecto en sus créditos. No
                imponemos una obligación adicional de conservar nuestro logo en cada pantalla: los
                avisos de autoría y licencia son distintos de la apariencia personalizable de un
                campus.
              </p>
            </>
          ),
        },
        {
          id: 'fuentes',
          title: 'Tipografía y componentes',
          content: (
            <>
              <p>
                La identidad utiliza Bricolage Grotesque, de los autores del proyecto Bricolage, y
                Hanken Grotesk, de los autores del proyecto Hanken. Ambas fuentes se sirven
                localmente mediante Fontsource Variable 5.3.0 y conservan SIL Open Font License 1.1.
              </p>
              <ul>
                <li>
                  <a href="/avisos/bricolage-grotesque.txt">
                    Aviso y licencia de Bricolage Grotesque
                  </a>
                  .
                </li>
                <li>
                  <a href="/avisos/hanken-grotesk.txt">Aviso y licencia de Hanken Grotesk</a>.
                </li>
              </ul>
              <p>
                Los plazos internacionales utilizan @js-temporal/polyfill 0.5.1 y su dependencia
                JSBI 4.3.2. Conservamos sus textos originales:{' '}
                <a href="/avisos/temporal-polyfill.txt">licencia del polyfill Temporal</a> y{' '}
                <a href="/avisos/jsbi.txt">licencia de JSBI</a>.
              </p>
              <p>
                Las dependencias de terceros conservan sus propias licencias. El repositorio incluye
                un aviso inicial de componentes; el inventario completo de una distribución se
                revisará antes de publicarla.
              </p>
            </>
          ),
        },
        {
          id: 'marca',
          title: 'Código, identidad y contenidos',
          content: (
            <>
              <p>
                La licencia alcanza el código, la documentación y los recursos originales de esta
                copia, incluidos los SVG de la identidad. Los componentes de terceros conservan sus
                condiciones. No otorga por sí sola derechos sobre contenidos de una institución ni
                autorización para presentarse como representante oficial del proyecto.
              </p>
              <p>
                La marca visual se llama Apertura. No anunciamos una marca registrada ni un registro
                oficial de derechos; adoptar una licencia no realiza esos trámites.
              </p>
            </>
          ),
        },
        {
          id: 'referencias',
          title: 'Leer las fuentes originales',
          content: (
            <ul>
              <li>
                <a href="https://www.gnu.org/licenses/gpl-3.0.html">
                  GNU GPL versión 3, Free Software Foundation
                </a>
                .
              </li>
              <li>
                <a href="https://moodledev.io/general/license">Modelo de licencia de Moodle</a>,
                referencia elegida por el responsable de Auluniva.
              </li>
              <li>
                <a href="https://openfontlicense.org/">SIL Open Font License</a>.
              </li>
            </ul>
          ),
        },
      ]}
    />
  );
}
