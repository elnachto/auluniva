# Roadmap

## Estado actual · 20 de noviembre de 2026

Incremento36: calificación por entrega con escala inicial de 0 a 100, publicación
privada al estudiante e historial de correcciones. Guía e inventario en
`deliveries/36-submission-grades.md`. Revisión manual del responsable pendiente.

Tras revisar el recorrido, priorizar materiales y archivos de entrega, libro de
calificaciones por curso y actividades para un semestre piloto. Ampliar Studio a
bloques reales de forma incremental. Las entradas siguientes conservan su contexto
histórico.

Validación futura solicitada: recrear en Auluniva una experiencia equivalente al
semestre del responsable en el LMS de la UCB, con materias, horarios, unidades,
tareas y evaluaciones representativas. Es una prueba integral posterior de
dominio y personalización, no una integración o importación ya construida.

## Incremento 01: base ejecutable

- Archivos creados en el proyecto por autorización del responsable.
- Dependencias instaladas; comprobación de tipos y compilación aprobadas.
- Web y API arrancan en desarrollo.
- Tres pruebas HTTP aprobadas en cada estado: base conectada, detenida y recuperada.
- API detenida y reiniciada: estados de la interfaz comprobados.
- Botón de comprobación, salto al contenido, foco visible y ancho de 320 px comprobados.
- Docker recuperado; PostgreSQL funciona en 5433 y la API usa un rol limitado verificado.
- Diseño académico revisado: sin monograma, fuentes locales, azul tinta, marfil y granate.
- Revisión acogedora: tarjetas redondeadas, sin etiquetas en mayúsculas ni rayas decorativas.
- Acento de texto con transformación continua entre formas cuadradas, gooey y glass;
  reemplaza la maqueta de aula y el selector de presets por petición del responsable.
- El responsable aprobó la presentación el 2026-10-08 y autorizó el incremento siguiente.
- Zoom de 200 % y prueba con movimiento reducido activado siguen pendientes.

## Incremento 02: institución persistente

- node-pg-migrate 9.0.0; primera migración aplicada sin borrar el volumen.
- UUID institucional y asociación de instalación, preparada para evolucionar.
- Formulario de nombre y código con clave del instalador y registro único.
- Ocho pruebas PostgreSQL aisladas aprobadas: permisos, validación, concurrencia y persistencia.
- Acento ampliado con papel, relieve suave y contraste expresivo, sin selector de temas.
- Registro real confirmado por el responsable el 2026-10-10; revisión de los
  siguientes cambios pendiente.

## Incremento 03: presentación pública

- Estilo Apertura viva: blanco, cinabrio, fuentes variables locales y volúmenes SVG;
  sustituye Claustro vivo tras la revisión del responsable. Referencia en STYLE_NAME.md.
- Portada ligada al scroll; control global y pausa del acento de personalización.
- Documentación y Descargas navegables; guía TXT real, sin release pública ficticia.
- Configuración y registro institucional trasladados a /instalacion.
- Diseño y marca SVG aprobados por el responsable el 2026-10-10.

## Incremento 04: identidad aplicada y primer acceso

- SVG aprobado en encabezado, pie e icono, con navegación a Entrar.
- Primera cuenta administradora autorizada por clave, contraseña scrypt y pertenencia.
- Sesión opaca de ocho horas en PostgreSQL, con caducidad y cierre efectivo.
- Límite de intentos persistente, origen validado y cookies con flags apropiados.
- Catorce pruebas de identidad y ocho institucionales aprobadas en bases aisladas.
- El responsable confirma registro y acceso reales el 2026-10-10. Persistencia
  de su sesión e institución comprobada por el asistente tras recargar y reiniciar
  web/API; recorrido manual de cierre/reentrada aún no confirmado.
- No iniciar organización académica antes de revisar este incremento.
- Complemento solicitado mientras el responsable está fuera de casa: Términos,
  Privacidad y Licencia, avisos de fuentes y GPLv3 o posterior según su referencia
  explícita al modelo de Moodle. Operador legal y revisión de despliegue pendientes.

## Incremento 05: primeras unidades y seguridad por defecto

- Autorizado por el responsable tras revisar el espaciado y pedir controles firmes.
- Campus y unidades con nombre, código institucional y tipo libre; crear y consultar.
- API deniega rutas sin política y permisos desconocidos, también a administradores.
- Contexto de sesión, filtros por institución/objeto, CSRF y campos permitidos.
- Creación y evento atómicos; permisos SQL mínimos y claves institucionales compuestas.
- Doce pruebas nuevas y regresiones de identidad/institución aprobadas en bases aisladas.
- Relaciones, edición, archivo, cursos y calificaciones pendientes; no multitenancy.
- Modelo de amenazas y requisitos antes de calificaciones/publicación en docs/security.md.
- Revisión de experiencia: acceso y administración tienen marco institucional
  propio; «Sedes y áreas» sustituye «unidades» en la interfaz. La presentación
  pública permanece aparte visualmente, aún dentro del mismo proceso web.
- Revisión humana pendiente; no iniciar otro incremento sin probar este.

## Próximas decisiones, sin implementar todavía

Antes de nuevas funciones, revisar el incremento 07 descrito abajo.

- Edición institucional autorizada, recuperación y cambio de contraseña.
- Relaciones entre unidades y archivo de organización académica.
- Permisos por institución y curso.
- Primer recorrido curso, matrícula, tarea, entrega y calificación.
- Automatización CI y pruebas de navegador.
- Repositorio público, registro de autoría y contribuciones, auditoría de licencias
  de distribución, operador legal y política de seguridad.

No avanzar al siguiente incremento antes de revisar los resultados del actual.

## Incremento 06: edición e idiomas del LMS

- Autorizado por el responsable tras revisar el marco institucional; solicita
  preparar alcance global y pregunta por el modelo de ingresos de Moodle.
- Editar nombre/tipo/código con guardar/cancelar, versión y fecha de modificación.
- organization:update explícito, alcance por objeto e institución, transacción
  con historial anterior/nuevo y rechazo de cambios concurrentes obsoletos.
- Español/inglés en acceso, inicio, organización y navegación; catálogos tipados,
  selector y cookie de lectura, negociación del navegador y fechas localizadas.
- Guía para colaboradores en docs/i18n.md y decisión en ADR 0009.
- 17 pruebas de organización, 14 de identidad, 8 institucionales, 4 de idiomas y
  3 de disponibilidad aprobadas. Compilaciones API/web aprobadas.
- Revisión visual, guardar/cancelar desde navegador y persistencia de preferencia
  pendientes: el control automático del navegador rechazó la página interna de
  error de la vista previa tras el reinicio. Desarrollo normal activo.
- Portada, configuración inicial y avisos legales aún en español; tampoco hay
  otros idiomas o RTL probado. Relaciones, archivo, cursos y calificaciones siguen
  pendientes. No iniciar un nuevo incremento antes de revisar este.

## Incremento 07: primera apariencia institucional

- El responsable autoriza continuar y prioriza personalización. Revisión humana
  completa del 06 no afirmada; se conservan sus pruebas y pendientes.
- Color principal validado, fuente de títulos y formas, vista previa local real,
  guardar/cancelar y defaults como borrador; acceso y administración tematizados.
- Paquete compartido puro, esquema 1 y versiones, configuración por institución,
  permisos explícitos y auditoría atómica. No CSS libre ni Studio completo.
- Catálogos es/en; la web pública y marca aprobada conservan su identidad.
- Quince pruebas nuevas y regresiones: 61 pruebas aprobadas en total, tipos y
  compilaciones. Borrador, idioma, cancelación, foco y ancho 320 px comprobados.
- Guardar desde UI en institución real, zoom 200 % y revisión humana pendientes.
  No se cambia el tema persistido real para probar; escrituras aisladas por API.
- Logo institucional, layouts y módulos posteriores se definen tras revisar este.

## Incremento 08: curso real y primera vista estudiante

- El responsable confirma que Apariencia conserva lo guardado y autoriza continuar.
  Pide vista estudiante e Inicio más acogedor. Se conservan los ajustes del 07.
- Crear, listar y abrir cursos institucionales con nombre, código y descripción,
  persistencia, permisos explícitos y evento atómico. Sin campus obligatorio.
- Vista previa estudiante con contenido del mismo curso y sesión administradora,
  claramente rotulada. El responsable aplaza cuentas/matrículas si no son necesarias.
- Inicio con bienvenida, datos reales, sesión y accesos; tema y catálogos es/en.
- ADR 0011, guía de cursos y evolución de Studio para CSS propio y composición.
  Ninguno de esos futuros editores se implementa en este incremento.
- Pruebas de API y revisión de navegador registradas en el diario; revisión humana
  de curso/vista estudiante e Inicio pendiente. No iniciar otra etapa automáticamente.
- Siguiente recorrido se elegirá después de probar este: cuentas/matrículas y sus
  permisos o primer contenido del curso. Sin calificaciones habilitadas todavía.

## Incremento 09: organización antes de Studio

El responsable pide organización delegada flexible y Studio mucho más amplio;
responde «Organización: responsables y permisos primero». Esta prioridad
sustituye la elección anterior de siguiente recorrido.

1. Entrega actual: parent_id opcional, raíces y niveles libres, navegación,
   movimientos versionados/auditados, FK institucional y rechazo de ciclos.
   Doce pruebas nuevas de estructura más diecisiete de organización. Sin cuentas
   ni perfiles delegados todavía; revisar esta base antes de seguir.
2. Próxima entrega para acordar tras las pruebas: cuentas y primer perfil de
   responsable con capacidades y alcance explícitos; aislamiento entre hermanos,
   pérdida de acceso y concesiones limitadas comprobados con sesiones diferentes.
   No introducir calificaciones junto a esa entrega.
3. Categorías docentes institucionales y gestión autorizada de personas; ampliar
   delegación solo al contar con los recorridos y pruebas que la justifiquen.
4. Studio: experiencia visual sencilla y modo avanzado sobre un esquema común,
   composición con bloques, borrador/vista previa/publicación/restauración y CSS
   institucional con límites deliberados. Plan en docs/appearance.md; recuperar
   Apertura viva en la experiencia predeterminada, no solo en la web pública.

Sin multitenancy completo, servicios nuevos ni jerarquías nacionales obligatorias.

## Incremento 10: Apariencia y controles compartidos

El responsable pide comenzar ahora la actualización de Apariencia y centralizar
los elementos. Esta prioridad sustituye el orden anterior; los responsables y
permisos por sector permanecen pendientes, sin atribuirlos a la estructura actual.

Entrega para revisión: Preferencias personal, ruta sin cápsulas, ChoiceField y
estilos compartidos, fondo y espaciado con guardado validado, contrato visual 2
y migración conservadora. No habilita CSS libre, editor de código ni arrastre.

Después de revisar pruebas y diseño, acordar el siguiente bloque de Studio:
composición versionada con componentes registrados y vista previa, o identidad
institucional. El modo avanzado consumirá el mismo documento validado. No elegir
ni implementar ese siguiente bloque automáticamente.
