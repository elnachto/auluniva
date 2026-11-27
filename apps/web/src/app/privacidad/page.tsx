import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalDocument } from '../../components/legal-document';

export const metadata: Metadata = {
  title: 'Privacidad',
  description: 'Datos, cookie de sesión y conservación en la versión actual de Auluniva.',
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      edition="20 de noviembre de 2026"
      title={
        <>
          Tu información.
          <br />
          <em>Con claridad.</em>
        </>
      }
      introduction="Aquí explicamos lo que esta versión de Auluniva guarda y para qué lo utiliza."
      note={
        <>
          <strong>Aviso de la versión local.</strong>
          <p>
            Describe el código actual. Antes de recibir datos de otras personas, el operador deberá
            identificarse, publicar un contacto y definir las bases legales, plazos y procedimientos
            que correspondan a su instalación.
          </p>
        </>
      }
      sections={[
        {
          id: 'responsable',
          title: 'Quién administra los datos',
          content: (
            <>
              <p>
                Los datos se guardan en PostgreSQL de la instalación que ejecuta Auluniva. La
                persona o institución que la despliegue deberá asumir e identificar su
                responsabilidad sobre ese tratamiento.
              </p>
              <p>
                Esta copia aún no tiene un operador legal ni un canal público de privacidad
                identificados. No existe un servicio central de alojamiento de cuentas de Auluniva
                en esta versión.
              </p>
            </>
          ),
        },
        {
          id: 'datos',
          title: 'Qué se guarda hoy',
          content: (
            <ul>
              <li>
                Nombre y código de la institución, identificador y fecha de creación. Su identidad
                se consulta públicamente desde la API de esta instalación.
              </li>
              <li>
                Nombre y correo de cuentas administradoras, responsables, docentes y estudiantes
                invitados, identificador, fecha, pertenencia institucional y estado de activación.
              </li>
              <li>
                Nombre, código, tipo, identificador, versión y fechas de las sedes y áreas,
                asociados a la institución.
              </li>
              <li>
                Nombre, código, descripción, identificador y fecha de cursos, asociados a la
                institución. Su consulta y vista previa requieren acceso autorizado.
              </li>
              <li>
                Color principal, fuente de títulos, formas, fondo, espaciado, versión de
                esquema/edición y fecha del tema institucional. La configuración visual necesaria
                para el acceso se consulta públicamente, sin datos personales ni historial.
              </li>
              <li>
                Eventos de creación y edición de sedes y áreas, guardado de apariencia y creación de
                cursos: institución, cuenta autora, objeto, acción y fecha. Las ediciones guardan
                valores anteriores y nuevos. Se confirman junto con la operación; no incluyen
                contraseña ni token. No hay borrado automático ni consola de consulta todavía.
              </li>
              <li>
                Asignaciones de responsables: persona, área, cargo libre, acciones, inclusión de
                descendientes, estado, versión y fechas. Las consulta y gestiona el administrador;
                cada responsable recibe solo sus alcances activos.
              </li>
              <li>
                Hash del token de invitación, cuenta/asignación, vencimiento y consumo. Dura 72
                horas y se usa una vez; el enlace se muestra únicamente al emitirlo para compartirlo
                en privado. No se envía correo automático. Activar retira el fragmento de la URL y
                mantiene el secreto solo en memoria hasta completar o salir.
              </li>
              <li>
                Eventos de invitación, cambios de responsabilidades, reemisión y activación:
                institución, cuenta autora, asignación, acción, fecha y cambios aplicables; no
                incluyen tokens, contraseñas o correos. No hay borrado automático ni consola de
                historial.
              </li>
              <li>
                Un hash de la contraseña con sal aleatoria. La aplicación no guarda la contraseña en
                texto legible.
              </li>
              <li>
                Hash del identificador de sesión, cuenta, institución y fechas de creación y
                caducidad.
              </li>
              <li>
                Contadores de intentos, vencimiento y hashes derivados del correo y la dirección de
                conexión, para limitar accesos repetidos. Estos hashes no equivalen a una garantía
                de anonimato.
              </li>
            </ul>
          ),
        },
        {
          id: 'asignaturas',
          title: 'Catálogo de asignaturas',
          content: (
            <>
              <p>
                Guarda nombre, código, descripción opcional, institución, identificador, estado
                activo, versión y fechas. Solo la administración institucional puede consultar,
                crear o editar en esta etapa. No crea cuentas ni matrículas.
              </p>
              <p>
                El historial conserva institución, cuenta autora, asignatura, acción, fecha y
                valores anteriores y nuevos del registro académico. No incluye credenciales.
                Inactivar conserva la asignatura y su historial; no hay eliminación ni plazo
                automático de retención. Evita datos personales en estas descripciones.
              </p>
            </>
          ),
        },
        {
          id: 'planificacion',
          title: 'Periodos y grupos',
          content: (
            <>
              <p>
                Guarda nombre, código, institución, identificador, estado, versión y fechas de
                periodos y grupos. Los periodos pueden incluir inicio y fin de calendario. Cada
                grupo referencia una asignatura y puede vincular un periodo y un curso de la misma
                institución. Su consulta y gestión corresponden a la administración institucional en
                esta etapa.
              </p>
              <p>
                El historial guarda institución, cuenta autora, registro, acción, fecha y valores
                anteriores y nuevos, incluidos identificadores de relaciones; no incluye
                credenciales. Inactivar conserva registros e historial. No hay borrado ni plazo
                automático de retención. Un grupo no crea matrículas ni cuentas docentes y no
                concede acceso al curso.
              </p>
            </>
          ),
        },
        {
          id: 'acceso-docente',
          title: 'Cuentas docentes y permisos sobre cursos',
          content: (
            <>
              <p>
                Invitar una cuenta docente guarda nombre de cuenta tomado del registro, correo de
                entrada explícito, pertenencia institucional y relación con el registro docente.
                Guarda hash del token privado, caducidad de 72 horas y consumo. No se vincula una
                cuenta por coincidir el correo de contacto, ni se verifica su propiedad
                automáticamente. La persona activa con contraseña propia; solo se almacena su hash.
              </p>
              <p>
                Las concesiones guardan curso, cuenta docente, institución, acciones, estado y
                versión. Solo la administración configura estos accesos en esta etapa. El docente
                consulta los cursos concedidos y puede editar su nombre y descripción si se
                autorizó. El historial de presentación conserva texto anterior y nuevo; evita datos
                personales en esos campos.
              </p>
              <p>
                Eventos de cuentas y permisos guardan actor, institución, registro, acción, estado,
                versión y cambios aplicables; no incluyen tokens, contraseñas ni correos. Inactivar
                cuenta, registro o concesión conserva datos y retira acceso dependiente. No hay
                retención automática ni eliminación; las otras responsabilidades de esa persona
                pueden seguir vigentes.
              </p>
            </>
          ),
        },
        {
          id: 'estudiantes',
          title: 'Cuentas estudiantiles y matrículas',
          content: (
            <>
              <p>
                Guarda nombre, correo de acceso, identidad, pertenencia estudiantil, estado, versión
                y fechas. Solo la administración invita cuentas nuevas y consulta este directorio;
                no se vincula una cuenta existente por correo ni se verifica su propiedad
                automáticamente. El enlace privado dura 72 horas, se usa una vez y solo se guarda su
                hash.
              </p>
              <p>
                Las matrículas relacionan cuenta, curso e institución y conservan estado, versión y
                fechas. Dan acceso al contenido publicado del curso completo, común a todos sus
                grupos. Estudiantes no consultan el directorio, otras matrículas ni cuentas de sus
                compañeros. En esta etapa los docentes tampoco reciben el listado estudiantil.
              </p>
              <p>
                Eventos de invitación, activación, cuenta y matrícula guardan actor, contexto,
                acción, estado, versiones y fechas; no copian nombres, correos, contraseñas o
                tokens. Suspender una matrícula retira ese curso; suspender la cuenta retira acceso
                y elimina sus sesiones. Restaurar conserva matrículas y requiere nueva entrada si se
                eliminó la sesión. No hay borrado ni retención automática. Las respuestas y
                calificaciones de entregas se describen más abajo.
              </p>
            </>
          ),
        },
        {
          id: 'estructura-curso',
          title: 'Organización y unidades del aula',
          content: (
            <>
              <p>
                Guarda por curso el orden de secciones registradas, sus nombres personalizados, si
                aparecen en la navegación y la vista de unidades como lista o tarjetas, junto con
                versión y fecha. La administración y docentes con permiso específico pueden guardar
                esa organización; las cuentas autorizadas a leer el curso reciben la configuración.
                Ocultar una sección es presentación y no retira acceso al contenido publicado ni
                convierte sus nombres en información privada.
              </p>
              <p>
                Las unidades guardan título, contenido de texto, curso, institución, identificador,
                orden, estado de borrador, publicada o archivada, versiones y fechas. La lectura
                solo recibe publicadas; los gestores pueden consultar también borradores y
                archivadas. Curso compartido implica unidades comunes. Pueden vincular tareas. No
                incluyen adjuntos en esta etapa.
              </p>
              <p>
                Los eventos registran cuenta autora, contexto, acción, fecha, orden y versiones; no
                repiten títulos, nombres personalizados ni contenido. Mover actualiza la unidad y su
                vecina en la misma transacción. No hay eliminación, retención automática o historial
                restaurable desde la interfaz. Personalizar la organización no concede permisos
                sobre personas, entregas o calificaciones.
              </p>
            </>
          ),
        },
        {
          id: 'tareas',
          title: 'Tareas de cursos',
          content: (
            <>
              <p>
                Guarda título, instrucciones, fecha límite opcional de calendario, plazos opcionales
                con instantes UTC y zona horaria, curso, institución, identificador, estado de
                borrador, publicada o archivada, versión y fechas. La administración y docentes con
                permiso específico pueden gestionarlas en el curso. Quienes tienen acceso de lectura
                y la vista estudiante ven únicamente las publicadas. El curso y sus tareas son
                comunes a los grupos que lo compartan.
              </p>
              <p>
                El historial conserva actor, contexto, acción, fecha, campos modificados, versiones,
                fecha límite, plazos con zona y estado; no duplica título o instrucciones. Archivar
                conserva contenido e historial, sin borrar. Las tareas publicadas admiten respuestas
                escritas; las calificaciones se registran por separado. No hay adjuntos, correo ni
                plazo automático de retención. No introduzcas datos personales de terceros en las
                tareas de prueba.
              </p>
            </>
          ),
        },
        {
          id: 'respuestas',
          title: 'Borradores y respuestas escritas',
          content: (
            <>
              <p>
                Guarda el texto de la respuesta, su institución, curso, tarea y cuenta estudiantil,
                identificador, estado, versión y fechas. Cada guardado conserva una copia del
                título, instrucciones, fecha de calendario, plazos y zona horaria si existen, y
                versión de la tarea. El envío definitivo registra la hora de PostgreSQL y conserva
                esa copia junto con la respuesta como recibo.
              </p>
              <p>
                El borrador solo se devuelve a su estudiante con cuenta y matrícula activas y tarea
                y unidad publicadas. Las respuestas enviadas se consultan con un permiso explícito
                de revisión por curso; esa consulta muestra nombre, respuesta, recibo e
                instrucciones aceptadas, sin correo. Gestionar tareas no concede por sí solo ese
                permiso. Quienes administran técnicamente la base de datos pueden acceder a estos
                datos y deberán proteger sus permisos y copias.
              </p>
              <p>
                El guardado es manual y admite hasta 8.000 caracteres de texto. No hay autoguardado,
                adjuntos ni reenvíos en esta etapa. Sin horario configurado, la fecha de calendario
                es orientativa. Con plazos explícitos, PostgreSQL decide si un envío está en plazo o
                con atraso y rechaza nuevos guardados y envíos desde el cierre definitivo. El recibo
                conserva esa clasificación y sus plazos originales aunque la tarea cambie después;
                los registros anteriores sin horario no reciben una clasificación inventada. Quienes
                gestionan la tarea pueden cerrar o reabrir manualmente la recepción; se conservan
                los borradores, recibos y devoluciones, pero mientras esté cerrada no se aceptan
                nuevos guardados o envíos. El envío final no se puede editar desde la aplicación.
                Los eventos guardan contexto, actor, acción y versiones, sin repetir la respuesta.
                Suspender accesos no elimina la evidencia; no hay eliminación, exportación personal
                ni plazo automático de retención implementados.
              </p>
            </>
          ),
        },
        {
          id: 'devoluciones',
          title: 'Devoluciones sobre entregas',
          content: (
            <>
              <p>
                Una respuesta enviada puede recibir una devolución escrita de hasta 4.000
                caracteres. Guarda su identificador, institución, curso, tarea, entrega, cuenta
                autora, texto y fecha de PostgreSQL. Publicarla exige un permiso adicional por
                curso, independiente de consultar entregas o gestionar tareas; también requiere
                permiso de consulta. No se añade automáticamente a docentes existentes.
              </p>
              <p>
                El estudiante la recibe junto con su propio recibo, con cuenta y matrícula activas y
                tarea y unidad publicadas. El personal autorizado a consultar entregas de ese curso
                también puede leerla. La interfaz muestra nombre actual de quien la publicó y fecha;
                no muestra su correo ni traslada esos comentarios a otras entregas.
              </p>
              <p>
                En esta etapa hay una sola devolución publicada por entrega, sin borrador guardado,
                edición, eliminación, notas o envío por correo. El evento registra contexto, cuenta
                autora y referencia de devolución sin duplicar su texto. No existe plazo automático
                de conservación. Quienes administran técnicamente PostgreSQL y sus copias siguen
                dentro de la frontera de confianza.
              </p>
            </>
          ),
        },
        {
          id: 'calificaciones',
          title: 'Calificaciones de entregas',
          content: (
            <>
              <p>
                Guarda el puntaje publicado, su versión, fecha, institución, curso, tarea, entrega y
                cuenta autora. Cada corrección añade su motivo y conserva la nota anterior. Publicar
                y corregir exige permiso específico y acceso de revisión del curso.
              </p>
              <p>
                Quienes revisan las entregas de ese curso consultan la nota vigente. El estudiante
                ve la nota vigente de su propia entrega con acceso activo al contenido. Las vistas
                de la aplicación muestran nota y fecha, y conservan los motivos y la autoría en el
                historial interno. La aplicación aún no ofrece borrado automático de estas
                revisiones.
              </p>
            </>
          ),
        },
        {
          id: 'anuncios',
          title: 'Anuncios de cursos',
          content: (
            <>
              <p>
                Guarda título, mensaje, curso, institución, identificador, estado publicado o
                archivado, versión y fechas. Los consulta quien tenga acceso al curso; solo
                administración y docentes con permiso explícito pueden publicarlos, editarlos o
                archivarlos. La lectura y la vista estudiante excluyen anuncios archivados; quienes
                gestionan anuncios pueden consultarlos en el curso. No se envían por correo.
              </p>
              <p>
                El historial conserva actor, institución, curso, anuncio, acción, fecha, campos
                cambiados, versiones y estado, sin duplicar el título o mensaje. Archivar conserva
                el contenido y su historial; no lo elimina. No hay borrado ni plazo automático de
                retención. Evita datos personales de terceros en anuncios de prueba.
              </p>
            </>
          ),
        },
        {
          id: 'docentes',
          title: 'Registros docentes por área',
          content: (
            <>
              <p>
                El directorio guarda nombre, correo de contacto opcional, categoría libre, área,
                institución, estado activo, identificador, versión y fechas. Registrar a una persona
                no crea credenciales ni una cuenta automáticamente. La administración puede invitar
                una cuenta nueva y vincularla explícitamente en una operación separada. El correo de
                contacto no acredita su identidad ni se utiliza para enviar mensajes en esta etapa.
              </p>
              <p>
                Solo la administración y responsables con permisos docentes explícitos pueden
                consultar o gestionar los registros dentro de su alcance. La categoría no concede
                autoridad. Se conserva el historial de actor, registro, acción, fecha, campos
                modificados, estado y versión; no duplica nombres ni correos. Marcar inactivo
                conserva los datos y no los elimina; también suspende el acceso docente vinculado y
                retira sesiones si no queda otro alcance. No hay plazo automático de retención ni
                interfaz de eliminación todavía.
              </p>
            </>
          ),
        },
        {
          id: 'finalidad',
          title: 'Para qué se utiliza',
          content: (
            <>
              <p>
                Identificar la institución, comprobar credenciales, mantener sesión, mostrar
                información autorizada, organizar sedes y áreas y sus registros docentes, invitar y
                activar responsables con acceso limitado, mantener el catálogo de asignaturas,
                organizar periodos y grupos, crear, abrir y editar la presentación de cursos,
                invitar cuentas docentes y configurar su acceso, personalizar apariencia, registrar
                sus operaciones y limitar intentos de acceso. También permite matricular estudiantes
                y conservar sus borradores y respuestas escritas enviadas. También conserva notas
                publicadas por entrega y un historial interno de sus correcciones.
              </p>
              <p>
                La portada y estas páginas no solicitan datos personales. Los formularios transmiten
                sus campos al servidor de esta instalación; la clave del instalador se comprueba
                contra su configuración. No introduzcas datos personales de otras personas en las
                descripciones de prueba.
              </p>
            </>
          ),
        },
        {
          id: 'cookies',
          title: 'Cookies y preferencias del navegador',
          content: (
            <>
              <p>
                Al entrar se guarda <code>auluniva_session</code>; en producción se llama{' '}
                <code>__Host-auluniva_session</code>. Contiene un identificador aleatorio, dura
                hasta ocho horas y permite acreditar tu acceso. El servidor comprueba también su
                caducidad.
              </p>
              <p>
                Es HttpOnly y SameSite=Lax; en producción añade Secure y requiere HTTPS. Cerrar
                sesión elimina la cookie y revoca la sesión en el servidor. Bloquear esta cookie
                impide mantener el acceso.
              </p>
              <p>
                El idioma del LMS se recuerda en la cookie <code>auluniva_language</code> durante un
                año. Activar o desactivar su movimiento se recuerda en{' '}
                <code>auluniva.workspace.motion</code>, dentro de localStorage de este navegador,
                hasta cambiarlo o borrar ese almacenamiento. Este valor solo indica on u off: no
                contiene datos de cuenta ni acredita acceso, y no se envía a la API. La preferencia
                de movimiento reducido del sistema prevalece.
              </p>
              <p>
                La aplicación no incorpora cookies publicitarias ni analítica de visitas, ni guarda
                credenciales en localStorage. Las fuentes se sirven localmente. Las herramientas de
                desarrollo pueden utilizar recursos propios; no equivalen a la configuración de un
                despliegue público.
              </p>
            </>
          ),
        },
        {
          id: 'conservacion',
          title: 'Conservación y eliminación',
          content: (
            <>
              <p>
                Institución, cuenta, sedes y áreas, asignaturas, periodos, grupos, cursos,
                apariencia y eventos permanecen en la base hasta que una operación autorizada los
                gestione. La interfaz permite editar sedes/áreas, apariencia y la presentación de
                cursos con permiso explícito; todavía no permite borrar estos registros. No se ha
                definido un plazo automático de conservación.
              </p>
              <p>
                Las sesiones dejan de servir a las ocho horas. Las filas vencidas se limpian al
                iniciar sesión; los contadores vencidos se limpian al procesar nuevos intentos. El
                vencimiento no implica un borrado inmediato en segundo plano.
              </p>
              <p>
                El operador deberá definir conservación, registros técnicos, copias de seguridad y
                eliminación. Los mensajes de desarrollo pueden incluir rutas, horas y errores; su
                retención y la de infraestructura no está configurada como una política de
                producción.
              </p>
            </>
          ),
        },
        {
          id: 'acceso',
          title: 'Acceso y solicitudes',
          content: (
            <>
              <p>
                Las operaciones privadas comprueban sesión, pertenencia e institución. Responsables
                de áreas reciben únicamente sus capacidades y objetos autorizados; los registros
                docentes de otras personas requieren un permiso docente explícito dentro de su
                alcance. Revocar la última asignación elimina sus sesiones; las invitaciones
                pendientes revocadas dejan de servir. Restaurar no recupera las sesiones eliminadas.
                Los responsables con acceso al servidor o a la base pueden acceder a datos
                operativos; deberán limitar esos permisos y proteger sus copias.
              </p>
              <p>
                Antes de publicar la instalación se habilitará un contacto real para consultas y
                solicitudes sobre datos, con el procedimiento y los derechos aplicables. Esta
                versión aún no ofrece ese canal ni funciones de exportación o eliminación personal.
              </p>
              <p>
                Encontrarás los límites actuales en <Link href="/documentacion">Documentación</Link>
                . Los enlaces externos de la página de licencia llevan a sitios que tienen sus
                propias políticas.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
