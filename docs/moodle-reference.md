# Moodle como referencia para Auluniva

Revisión documental del 11 de octubre de 2026, para el incremento20. Se consultó
documentación oficial de Moodle 5.1; no se auditó su código, su seguridad ni una
instalación universitaria. Esta comparación cubre recorridos académicos y límites
de personalización, no todo el producto. No implica compatibilidad de archivos o APIs.
La priorización y las mejoras propuestas son decisiones de Auluniva.

## Comparación y decisiones

| Recorrido            | Referencia Moodle                                                                                                                                                                                     | Estado de Auluniva y siguiente mejora                                                                                                                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Curso organizado     | Secciones, actividades/recursos, índice del curso y formatos. [Portada del curso](https://docs.moodle.org/501/en/Course_homepage).                                                                    | Unidades ordenadas, composición configurable y tareas vinculadas en incremento20. Añadir recursos registrados e índice cuando haya cursos largos; mantener edición sencilla y vista de lectura independiente.                                    |
| Disponibilidad       | La visibilidad de una actividad incluye las condiciones de su sección. [Availability API](https://moodledev.io/docs/5.1/apis/subsystems/availability).                                                | Servidor exige tarea y unidad publicadas; no basta esconder una tarjeta. Restricciones por fecha/progreso/grupo requieren políticas propias futuras. Ocultar una pestaña continúa siendo presentación.                                           |
| Entregas             | Texto/archivos, borrador/envío y devoluciones. [Tareas](https://docs.moodle.org/501/en/Assignment_settings).                                                                                          | Solo instrucciones por ahora. Próximo recorrido: texto del estudiante, borrador/envío explícito, intento y versión de instrucciones, revisión autorizada y devolución privada. Archivos después de definir almacenamiento, límites y validación. |
| Fechas               | Inicio de entregas, vencimiento que marca retraso y cierre que impide entregar son conceptos diferentes. [Disponibilidad de tareas](https://docs.moodle.org/501/en/Assignment_settings#Availability). | dueDate sigue siendo calendario, sin cierre automático. Antes de recibir trabajos: zona institucional, instantes explícitos y política de retrasos. Nunca asignar una hora inventada a fechas antiguas.                                          |
| Evaluación           | Libro de notas, categorías, totales y cambios manuales identificados. [Grader report](https://docs.moodle.org/501/en/Grader_report).                                                                  | Pendiente. Diseñar nota separada del contenido, permiso de evaluación, versiones y auditoría; estudiante solo sus resultados. Rúbricas, ponderaciones y publicación de notas necesitan reglas propias.                                           |
| Grupos               | Alcance por curso/actividad, grupos separados o visibles y controles de pertenencia. [Grupos](https://docs.moodle.org/501/en/Groups).                                                                 | Grupos académicos existen, pero matrícula y contenido son comunes por curso. Antes de revisión/roster por grupo hay que vincular pertenencias y concesiones a ese ámbito; un filtro visual nunca es aislamiento.                                 |
| Progreso             | Criterios de finalización: vista, nota o acción del estudiante; facultad docente de anular finalización. [Activity completion](https://docs.moodle.org/501/en/Activity_completion).                   | Pendiente. Mostrar qué queda por hacer y distinguir leer, entregar y aprobar; no fabricar porcentajes a partir de pestañas visitadas.                                                                                                            |
| Permisos             | Un rol agrupa capacidades y se asigna en un contexto. [Roles y permisos](https://docs.moodle.org/501/en/Roles_and_permissions).                                                                       | Capacidades explícitas por área/curso, sin roles libres todavía. Futuro constructor de roles debe permitir revisar la autoridad efectiva y su alcance, sin herencia implícita entre apariencia, contenido, personas y evaluación.                |
| Campos configurables | Tipos de campos, categorías y capacidades para configurar/editar. [Custom fields](https://docs.moodle.org/501/en/Custom_fields).                                                                      | Pendiente. Definiciones tipadas/versionadas, valores y permisos de lectura/edición por ámbito. Una nota oficial no se convierte en texto libre. Studio visual debe convivir con opciones avanzadas sin conceder autoridad académica.             |
| Continuidad          | Copia/restauración de partes del curso, con opciones de datos de usuarios según permisos. [Course backup](https://docs.moodle.org/501/en/Course_backup).                                              | Hay persistencia local, pero no restauración validada ni exportación de cursos. Probar backup/restauración de la instalación antes de uso real; luego reutilización de contenido sin copiar credenciales, matrículas o notas por defecto.        |

## Orden de trabajo propuesto

1. Incremento20: conectar tareas y unidades con publicación combinada; verificar.
2. Definir y construir una entrega individual de texto con revisión privada. Decidir
   fechas, cambios de instrucciones y curso/grupo antes de permitir escrituras.
3. Evaluación y devolución, luego libro de notas con reglas verificables.
4. Participantes y grupos con permisos reales; asistencia como requisito propio
   de Auluniva, sin atribuirla aquí a una función del núcleo de Moodle.
5. Progreso, recursos/archivos y calendario por recorridos completos.
6. Campos personalizados y Studio: edición visual, vistas publicadas/reversión y
   CSS con alcance/control definido. El tema y componentes compartidos se usan ya.

Backup/restauración, operación de cuentas, seguridad y accesibilidad son condiciones
de uso real, no adornos para el final. Este orden no autoriza iniciar todas las
etapas: cada entrega se prueba y revisa con el responsable.

## Qué buscamos mejorar

Un recorrido con contexto visible (curso → unidad → actividad), configuración
progresiva sin exponer veinte opciones a la vez y componentes comunes que permitan
personalizar el conjunto. Mantener nombres institucionales literales e interfaz
es/en, teclado/móvil/movimiento reducido. Separar presentación de disponibilidad,
permiso de crear contenido de permiso de evaluar, y matrícula de administración.
Son objetivos de Auluniva; no afirmaciones de que Moodle carezca de ellos.

Fuentes enlazadas como referencias; síntesis propia, sin copiar código, interfaz,
activos o textos de Moodle. La licencia de Auluniva sigue GPL-3.0-or-later.
