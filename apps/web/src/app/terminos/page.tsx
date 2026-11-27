import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalDocument } from '../../components/legal-document';

export const metadata: Metadata = {
  title: 'Términos y condiciones',
  description: 'Alcance del proyecto Auluniva y condiciones de su versión de desarrollo.',
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <LegalDocument
      edition="20 de noviembre de 2026"
      title={
        <>
          Términos
          <br />
          <em>y condiciones.</em>
        </>
      }
      introduction="Un proyecto abierto también necesita explicar qué ofrece, cómo se utiliza y qué queda por construir."
      note={
        <>
          <strong>Versión de desarrollo.</strong>
          <p>
            Este documento describe la copia local del proyecto. La identidad del responsable legal,
            un contacto público y la jurisdicción deberán completarse y revisarse antes de abrir un
            servicio a terceros.
          </p>
        </>
      }
      sections={[
        {
          id: 'alcance',
          title: 'Qué ofrece Auluniva',
          content: (
            <>
              <p>
                Auluniva es un LMS en construcción. Hoy ofrece presentación pública, documentación,
                registro de institución y primera cuenta administradora, acceso y cierre de sesión,
                creación y edición de sedes y áreas, apariencia institucional y creación, consulta y
                apertura de cursos, catálogo de asignaturas, periodos y grupos, cuentas docentes con
                permisos por curso, anuncios, tareas, unidades de aprendizaje, organización
                configurable del aula y cuentas estudiantiles con matrícula.
              </p>
              <p>
                La administración conserva una vista previa del curso. Las cuentas estudiantiles
                tienen un aula propia y leen contenido publicado de sus cursos matriculados. Pueden
                guardar un borrador escrito y enviarlo definitivamente a una tarea publicada; el
                personal con permiso explícito por curso consulta las respuestas recibidas y, con un
                permiso adicional, publica una devolución escrita visible para su estudiante. Las
                fechas de calendario sin horario siguen siendo orientativas. Cada tarea puede
                configurar fecha y hora límite, zona horaria explícita y un margen opcional para
                entregas atrasadas; al llegar al cierre definitivo deja de admitir nuevos guardados
                o envíos. Quienes gestionan las tareas pueden cerrar o reabrir manualmente la
                recepción, conservando lo guardado y las entregas existentes. El personal habilitado
                puede publicar una nota de 0 a 100 por entrega final y corregirla con motivo
                registrado. El estudiante consulta su nota privada en el recibo. El libro de
                calificaciones, los adjuntos, los horarios de clase y los planes de estudios están
                pendientes. No hay un servicio de alojamiento contratado, suscripciones, pagos ni
                una distribución pública lista para producción.
              </p>
            </>
          ),
        },
        {
          id: 'uso',
          title: 'Uso de esta instalación',
          content: (
            <>
              <p>
                Utiliza la instalación solo con autorización de quien la administra. Mantén tu
                contraseña y la clave del instalador en privado, y comprueba los datos antes de
                realizar los primeros registros.
              </p>
              <p>
                El acceso a una cuenta no autoriza consultar datos ajenos ni vulnerar los controles
                de seguridad. Usa únicamente datos que estés autorizado a gestionar; en esta fase
                evita introducir información de estudiantes.
              </p>
            </>
          ),
        },
        {
          id: 'software',
          title: 'Libertades del software',
          content: (
            <>
              <p>
                El material original del proyecto se ofrece bajo GNU GPL versión 3 o posterior.
                Permite usar, estudiar, modificar y redistribuir Auluniva, incluidos usos
                comerciales, cumpliendo sus condiciones.
              </p>
              <p>
                La licencia rige las copias y modificaciones del software; estas condiciones
                informativas no añaden restricciones a sus libertades. Consulta{' '}
                <Link href="/licencia">Licencia y créditos</Link> y el texto completo.
              </p>
            </>
          ),
        },
        {
          id: 'servicio',
          title: 'Instalación y servicio',
          content: (
            <>
              <p>
                Cada institución que despliegue Auluniva deberá identificar al operador de su
                instalación y explicar sus condiciones de acceso, soporte, privacidad y conservación
                de datos.
              </p>
              <p>
                El proyecto no promete disponibilidad continua, plazos de soporte ni recuperación
                automática. La versión actual necesita revisión de despliegue y copias de seguridad
                antes de utilizarse en un entorno académico real.
              </p>
              <p>
                La licencia distribuye el software sin garantía en los términos que establece,
                respetando las obligaciones que resulten aplicables. Un servicio contratado en el
                futuro necesitará condiciones propias.
              </p>
            </>
          ),
        },
        {
          id: 'contenidos',
          title: 'Datos y contenidos de una institución',
          content: (
            <>
              <p>
                La licencia del código no convierte en públicos los datos personales ni cambia por
                sí misma los derechos sobre materiales educativos. El proyecto no reclama la
                propiedad de los contenidos que una institución pueda incorporar en el futuro.
              </p>
              <p>
                La información almacenada hoy y sus límites se describen en{' '}
                <Link href="/privacidad">Privacidad</Link>.
              </p>
            </>
          ),
        },
        {
          id: 'revision',
          title: 'Cambios y revisión',
          content: (
            <>
              <p>
                Los documentos muestran su fecha de edición. Las modificaciones relevantes se
                registran en el diario del proyecto. Antes de una apertura pública deberán revisarse
                los textos, los canales de contacto y la información del operador.
              </p>
              <p>
                Estas páginas no registran una aceptación contractual ni sustituyen las condiciones
                específicas de una institución. Cada instalación debe revisar y probar sus
                recorridos de administración antes de recibir usuarios externos.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
