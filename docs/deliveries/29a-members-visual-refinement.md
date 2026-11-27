# Revisión29a: integrantes con identidad y mejor lectura

Apertura viva2.37 mantiene personas, pertenencia y acceso separados, con menos
texto repetido, filas compactas, iniciales decorativas, superficies cálidas y
respuestas de movimiento compartidas. Sin cambios de API, permisos o persistencia.

## Cómo probar

1. Entra a http://127.0.0.1:3000/administracion/planificacion y abre **Integrantes**
   en un grupo. La introducción del catálogo cede el lugar a la lista; **Volver a
   grupos** recupera la vista anterior y su foco.
2. Revisa nombre/correo, **Pertenencia** y **Acceso al curso**. Una pertenencia
   retirada puede conservar acceso: la matrícula se gestiona por separado.
3. Abre Editar, guarda un cambio y comprueba el regreso del foco. Agregar y Escape
   conservan sus acciones. El contador se refiere a esta página, no al total global.
4. Prueba ventana estrecha y Preferencias → English. Desactiva/activa movimiento
   desde las preferencias existentes: no aparece otro interruptor en Integrantes.
5. Un grupo vacío muestra cómo empezar; uno sin curso puede organizar integrantes
   desde ahora. El curso vinculado ofrece la entrada a sus matrículas.

Si aún no tienes datos, crea una asignatura y un grupo y utiliza una cuenta existente
del directorio de Estudiantes. Esta revisión no agrega personas de ejemplo a tu
institución; las comprobaciones visuales usan otra base temporal.

## Comprobaciones

Tipos y build global, catálogos es/en y navegación de sesión; resultados finales en
development-journal (12 pruebas aprobadas:4 idiomas,5 navegación,3 disponibilidad). Navegador con datos ficticios: incorporación, retiro/restauración,
grupo vacío/sin curso, cierre y retorno con foco, traducciones y movimiento on/off.
Anchos320/390/768/1024/1440 sin desbordamiento de página o filas; un solo h1 visible.
Se reutilizan las reglas de reduced-motion; sin teléfono físico o lector de pantalla.
Esta revisión visual no repite las pruebas del servidor del incremento29.

## Archivos creados o modificados

- `apps/web/src/components/group-members.tsx`: composición de integrantes, estados breves, iniciales, jerarquía de títulos y edición; React/TypeScript.
- `apps/web/src/styles/group-members.css`: composición adaptable, superficies y respuesta de avatares bajo tokens/preferencias compartidos; CSS.
- `apps/web/src/app/globals.css`: incorpora la hoja de composición de integrantes; CSS/Next.js.
- `apps/web/src/styles/workspace.css`: retira las reglas de integrantes que ahora tienen su propia ubicación; CSS.
- `apps/web/src/i18n/es.ts`: textos breves y etiquetas de estado en español; catálogo TypeScript.
- `apps/web/src/i18n/en.ts`: textos y etiquetas equivalentes en inglés; catálogo TypeScript.
- `STYLE_NAME.md`: referencia visual Apertura viva2.37; Markdown.
- `README.md`: referencia a esta revisión; Markdown.
- `docs/development-journal.md`: comprobaciones y límites observados; Markdown.
- `docs/deliveries/29a-members-visual-refinement.md`: instrucciones e inventario de esta entrega; Markdown.

Sin dependencias nuevas ni migraciones. Revisar antes del siguiente incremento.
