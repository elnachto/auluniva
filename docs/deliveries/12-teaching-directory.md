# Docentes por sector — Apertura viva 2.16

11 de octubre de 2026. Incremento 12 para revisión. Registros persistentes y
gestión por responsables con alcance; no cuentas docentes todavía.

## Probar ahora

Vista habitual: http://127.0.0.1:3000/administracion/organizacion. Si tu sesión
caducó, entra por /acceso. La migración 10 está aplicada; no necesitas instalar
dependencias. Ejemplo, seguridad, administrador y tema se conservan.

1. Abre seguridad → Docentes de este lugar → Registrar docente. Usa un nombre
   ficticio; contacto y categoría son opcionales. Guarda y recarga.
2. Edita categoría y desactiva En el equipo activo; el registro debe conservarse
   como Inactivo. No crea cuenta ni habilita acceso docente.
3. Para comprobar gestión delegada, invita un responsable o revisa uno existente.
   Qué puede hacer separa consultar/gestionar registros docentes de editar áreas.
   Gestionar activa consulta; retirar consulta retira gestión. Decide descendientes.
4. Entra como ese responsable en otro navegador o ventana privada: solo su sector.
   Consulta sola no muestra Registrar/Editar. Al entrar en un interior, verás el
   equipo de ese nivel. Sin permiso docente no aparece el panel.
5. Reduce permisos desde administración y recarga como responsable. Prueba edición
   simultánea desde dos ventanas: la segunda versión debe rechazarse. Revisa
   Español/English, teclado, Escape, retorno de foco y móvil.

   pnpm.cmd test:teachers
   pnpm.cmd typecheck
   pnpm.cmd test:i18n

Para reiniciar: Docker Desktop/PostgreSQL y pnpm.cmd dev desde la raíz. Otra copia
actualizada necesita desarrollo detenido, pnpm.cmd db:migrate y luego pnpm.cmd dev.
Detalles del entorno temporal y pruebas manuales en [testing](../testing.md).

## Validación ejecutada

81 pruebas distintas aprobadas: docentes 9, responsables 14, identidad 14,
institución 8, organización/estructura 29, idiomas 4 y disponibilidad 3 exigida
available. La pasada conjunta inicialmente incluyó 8 docentes y dio 73/73;
tras añadir retirada concurrente se ejecutaron los 9 docentes correctamente.
No sumar pasadas repetidas. Tipos web/API y compilaciones API/Next correctos;
producción Next incluye ajustes de texto y sección docente de privacidad; la
última precisión de una frase legal se comprobó en desarrollo (200/texto esperado).
No se repitieron
cursos ni apariencia/contrato porque su implementación no cambió.

SQL/HTTP: validación/origen/campos, acciones distintas, cuentas reales separadas,
sector/hermano/institución/objeto desconocido, descendencia, paginación, versión,
concurrencia, reducción viva y revocación, servicio directo, auditoría atómica,
FK compuestas y privilegios. Un caso falló inicialmente por leer dos veces el
cuerpo de respuesta de prueba; se corrigió y pasó. Las pruebas no acreditan
ausencia de vulnerabilidades ni sustituyen una auditoría independiente.

UI en base temporal/localhost/API 3009: responsable registra Taylor sin contacto,
edita/inactiva y recibe foco de vuelta; administrador revisa nuevas casillas,
retira consulta y observa gestión retirada sin guardar cambios de permisos.
Formularios y mensajes es/en, fechas localizadas, Escape/cancelación y nombres/
categorías sin traducir. 320 px: documento 305 px; diálogo 304 px exterior y 289 px
interior, sin desbordamiento horizontal; desplazamiento vertical utilizable.
Consola temporal sin errores observados. El guardado de concesiones se comprobó
por API; ampliación de permisos desde navegador queda para revisión humana.

Teléfono físico, zoom 200 %, lector, otros navegadores y ajuste de movimiento
reducido del sistema pendientes. El panel reutiliza las reglas de pausa/reducción
existentes; no afirmar nueva comprobación del sistema por leer CSS.

## Alcance y límites

Cada registro corresponde a un área; contacto no es identidad verificada y puede
repetirse. Categoría libre no da autoridad. Gestionar no invita cuentas, delega,
mueve ni concede cursos/notas. Inactivar conserva datos, no revoca credenciales
porque el registro no tiene ninguna. Pendientes: acceso docente y vínculo con
identidad, varias adscripciones en una vista, búsqueda, categorías administrables,
traslado, eliminación/retención e historial consultable. ADR 0015 evita que una
futura vinculación cambie contraseñas globales. Una institución por instalación.

Sin cambios de env, dependencias o volumen. Cero bases temporales tras limpiar;
10 migraciones, una unidad, un usuario, cero responsabilidades y cero docentes en
la instalación habitual al entregar. Tema previo conservado. Vista ejecutándose.
Studio/CSS y estilos cuadrados/glass/gooey siguen previstos; no se amplían ahora.
Esperar revisión del responsable antes del siguiente incremento.

## Archivos: función y tecnología

32 archivos: 11 nuevos y 21 modificados. No incluye artefactos generados.

| Archivo                                                                                                           | Estado     | Función y tecnología                                                                   |
| ----------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------- |
| [1791766800000-teaching-directory.js](../../apps/api/migrations/1791766800000-teaching-directory.js)              | Nuevo      | Migración de registros, permisos y eventos; JavaScript/node-pg-migrate/PostgreSQL.     |
| [teachers.input.ts](../../apps/api/src/modules/teachers/teachers.input.ts)                                        | Nuevo      | Validación estricta de perfiles y consultas; TypeScript/NestJS.                        |
| [teachers.service.ts](../../apps/api/src/modules/teachers/teachers.service.ts)                                    | Nuevo      | Alcance, persistencia versionada y auditoría atómica; TypeScript/NestJS/SQL.           |
| [teachers.controller.ts](../../apps/api/src/modules/teachers/teachers.controller.ts)                              | Nuevo      | Rutas protegidas del directorio docente; TypeScript/NestJS/HTTP.                       |
| [teachers.module.ts](../../apps/api/src/modules/teachers/teachers.module.ts)                                      | Nuevo      | Dependencias del dominio docente; TypeScript/NestJS.                                   |
| [teachers.test.mjs](../../apps/api/test/teachers.test.mjs)                                                        | Nuevo      | Pruebas de objetos, concurrencia, permisos y persistencia; Node.js/HTTP/PostgreSQL.    |
| [teachers-client.ts](../../apps/web/src/lib/teachers-client.ts)                                                   | Nuevo      | Contrato validado y errores localizados del cliente docente; TypeScript/Fetch.         |
| [area-teachers.tsx](../../apps/web/src/components/area-teachers.tsx)                                              | Nuevo      | Listado/formularios docentes accesibles por área; React/TypeScript.                    |
| [0015-teaching-directory-and-scoped-management.md](../decisions/0015-teaching-directory-and-scoped-management.md) | Nuevo      | Decisión de registros, identidad futura y permisos; Markdown/ADR.                      |
| [teachers.md](../teachers.md)                                                                                     | Nuevo      | Recorrido funcional y límites del directorio; Markdown.                                |
| [12-teaching-directory.md](12-teaching-directory.md)                                                              | Nuevo      | Entrega, pruebas e inventario por archivo; Markdown.                                   |
| [access.policy.ts](../../apps/api/src/modules/identity/access.policy.ts)                                          | Modificado | Concede permisos docentes explícitos a administración; TypeScript/NestJS.              |
| [responsibilities.input.ts](../../apps/api/src/modules/responsibilities/responsibilities.input.ts)                | Modificado | Valida capacidades docentes y dependencia gestionar/consultar; TypeScript.             |
| [app.module.ts](../../apps/api/src/app.module.ts)                                                                 | Modificado | Registra el módulo docente en API; TypeScript/NestJS.                                  |
| [API package.json](../../apps/api/package.json)                                                                   | Modificado | Añade el comando de pruebas docente; JSON/pnpm.                                        |
| [package.json](../../package.json)                                                                                | Modificado | Expone prueba docente desde la raíz; JSON/pnpm.                                        |
| [responsibilities.test.mjs](../../apps/api/test/responsibilities.test.mjs)                                        | Modificado | Comprueba que grants anteriores no consultan docentes; Node.js/PostgreSQL.             |
| [identity-preview.mjs](../../apps/api/test/identity-preview.mjs)                                                  | Modificado | Añade revisión aislada con registros y cuenta ficticia; Node.js/NestJS/PostgreSQL.     |
| [responsibilities-client.ts](../../apps/web/src/lib/responsibilities-client.ts)                                   | Modificado | Acepta nuevas capacidades en respuestas validadas; TypeScript.                         |
| [area-responsibilities.tsx](../../apps/web/src/components/area-responsibilities.tsx)                              | Modificado | Separa controles docentes y mantiene coherencia de capacidades; React/TypeScript.      |
| [academic-organization.tsx](../../apps/web/src/components/academic-organization.tsx)                              | Modificado | Muestra el panel docente únicamente en un área autorizada; React/TypeScript.           |
| [es.ts](../../apps/web/src/i18n/es.ts)                                                                            | Modificado | Textos, errores y nombres accesibles docentes en español; TypeScript/i18n.             |
| [en.ts](../../apps/web/src/i18n/en.ts)                                                                            | Modificado | Textos, errores y nombres accesibles docentes en inglés; TypeScript/i18n.              |
| [workspace.css](../../apps/web/src/styles/workspace.css)                                                          | Modificado | Compone fecha y nota usando patrones/tokens compartidos; CSS.                          |
| [Privacidad](../../apps/web/src/app/privacidad/page.tsx)                                                          | Modificado | Describe datos docentes, autorización y conservación reales; Next.js/React/TypeScript. |
| [README.md](../../README.md)                                                                                      | Modificado | Actualiza estado, ruta de prueba y límites; Markdown.                                  |
| [STYLE_NAME.md](../../STYLE_NAME.md)                                                                              | Modificado | Registra Apertura viva 2.16 y patrones docentes compartidos; Markdown.                 |
| [architecture.md](../architecture.md)                                                                             | Modificado | Describe módulo, alcance y futura vinculación de identidad; Markdown.                  |
| [organization.md](../organization.md)                                                                             | Modificado | Actualiza relación entre organización, responsables y docentes; Markdown.              |
| [security.md](../security.md)                                                                                     | Modificado | Documenta autorización docente y límites comprobables; Markdown.                       |
| [testing.md](../testing.md)                                                                                       | Modificado | Añade pasos manuales y revisión aislada del incremento; Markdown.                      |
| [development-journal.md](../development-journal.md)                                                               | Modificado | Registra decisiones, pruebas, incidencias y estado final; Markdown.                    |
