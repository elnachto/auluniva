# Docentes por área

Incremento 12, 11 de octubre de 2026. Directorio real y persistente; todavía sin
cuentas docentes, matrícula o asignación a cursos.

En Sedes y áreas abre un lugar. Docentes de este lugar muestra únicamente los
registros guardados en ese nivel, no todos sus interiores. Registrar docente pide
nombre y permite contacto/categoría opcionales. La institución escoge sus etiquetas;
no se obliga tiempo completo/parcial ni un modelo universitario. Editar registro
permite cambiar datos y sacar del equipo activo conservando el registro.

El administrador concede Consultar registros docentes y Registrar y editar docentes
en Qué puede hacer del responsable. El segundo incluye consulta, pero no edición
de áreas, invitaciones, delegación o notas. Incluir lugares interiores controla el
alcance heredado; entrar en el interior muestra su propio equipo. Ninguna concesión
anterior se amplía automáticamente. La API valida objeto y permiso incluso si se
omite la interfaz.

Nombre y correo describen este registro; el correo puede repetirse y no verifica
identidad. No se envía correo ni se crea una cuenta. Cada UUID representa un registro
en un área. Una persona en varias áreas puede tener varios registros; una futura
identidad/adscripción explícita debe conservarlos. No vincular cuentas por simple
coincidencia de email ni usar este directorio para guardar contraseñas.

GET /api/v1/teachers?unitId=UUID&after=UUID lista hasta 20. GET /teachers/:id lee
un registro autorizado; POST /teachers crea; PATCH /teachers/:id exige versión
actual. No hay DELETE ni traslado. Ediciones simultáneas rechazan la versión vieja.
Ante respuesta sin confirmación, cerrar y consultar antes de repetir. Historial
atómico con actor, campos modificados, estado y versión; no duplica nombre/correo.
No se muestra historial ni se reconstruyen datos personales anteriores en esta UI.

Migración 10, sin dependencias nuevas. Otra copia necesita detener desarrollo y
aplicar pnpm.cmd db:migrate antes de ejecutar web/API juntas. Esta instalación se
actualiza tras pruebas aisladas. Pruebas e inventario en [entrega 12](deliveries/12-teaching-directory.md).

## Acceso vinculado desde el incremento15

La administración puede invitar cuenta nueva desde Cuenta y acceso. El registro
solo sigue sin crearla automáticamente. Contacto/categoría no conceden autoridad.
Una cuenta se vincula explícitamente y acepta invitación; sin verificación de
propiedad de correo, confirmar identidad institucionalmente. Inactivar perfil ahora
suspende acceso docente vinculado, invalida invitación pendiente y retira sesiones
si no hay otro alcance; restaurar conserva concesiones pero no sesiones eliminadas.
La cuenta responsable teacher:manage no puede invitar ni asignar cursos.
Guía actual en docs/teaching-access.md y matriz en docs/permissions.md.
