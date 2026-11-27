# Ronda 8: CI y comprobación de la demo

Rama `ronda8/ci`, base main `ce7701d`. Nachus ejecutó el pull y creó la rama porque el asistente no puede escribir Git. No se instalaron dependencias, no se tocaron pantallas y no se hizo push ni despliegue.

## 1. GitHub Actions

`.github/workflows/ci.yml` atiende push a main y pull requests dirigidos a main. Usa Node 24.21.0, el pnpm fijado en package.json, caché del store, instalación congelada, generación de tipos Next, lint, typecheck y `pnpm test:unit`.

El ejecutor incluye todas las suites de web, appearance, scheduling y repositorio, más nueve suites API que no requieren PostgreSQL. Las veinte suites API con PostgreSQL quedan clasificadas aparte. Una suite API nueva sin clasificar produce error para evitar omisiones silenciosas. Readiness y Studio E2E requieren una aplicación/instalación viva y no forman parte de las suites sin PostgreSQL.

El segundo job prepara postgres:18, ejecuta el inicializador original `001-app-role.sh` para crear `auluniva_app` sin superusuario/creación de bases o roles, prepara entornos efímeros, migra y llama `pnpm test:integration`. Ese script no existe en el main recibido: el job queda omitido mediante la condición `needs.checks.outputs.integration_available == 'true'`. Al añadir un script no vacío se habilita automáticamente. Las claves `ci_*_only` solo identifican credenciales sintéticas del contenedor efímero, nunca de producción.

Badge enlazado al repositorio real identificado en el origin del clon principal: elnachto/auluniva. No se afirma que GitHub Actions haya pasado: el workflow todavía no se ejecutó allí.

Prueba local:

```bash
pnpm --filter @auluniva/web exec next typegen
pnpm lint
pnpm typecheck
pnpm test:unit
```

Prueba en GitHub: subir los commits revisados y abrir PR a main; verificar Calidad y suites sin PostgreSQL y la omisión explícita del segundo job. Al incorporar test:integration, comprobar que se ejecuta con PostgreSQL 18. No se modificó la política de permisos del rol para facilitar las pruebas.

```bash
git add .github/workflows/ci.yml scripts/test-unit.mjs tests/repo/ci.test.mjs package.json README.md
git commit -m "ci: comprobar calidad y suites con PostgreSQL opcional"
```

## 2. Verificación de demo

```bash
pnpm demo:check
pnpm demo:check https://auluniva.org
```

Valor por defecto: http://127.0.0.1:3000. También admite DEMO_BASE_URL y, si cambian las credenciales, DEMO_EMAIL/DEMO_PASSWORD. La URL es solo el origen; requiere HTTPS fuera de loopback. No sigue redirecciones con credenciales.

Comprueba readiness real de API/PostgreSQL, estado 200 de portada/acceso, login de Ana Quispe con Origin y X-Auluniva-Client, cookie de sesión válida, rol/email de estudiante y al menos un curso accesible. No crea ni envía actividades. Al terminar intenta cerrar la sesión incluso si fallan la consulta de cursos o la validación de sesión. No imprime correo, contraseña, cookie ni cuerpos de error privados. Un fallo de logout también invalida la comprobación.

Devuelve código 0 únicamente si todas las comprobaciones realizadas fueron satisfactorias; 1 ante error, con resumen de correctas/fallidas y pasos omitidos. La ejecución real local desde el entorno del asistente no pudo conectarse y devolvió 1 con cuatro fallos de conexión: no se da la demo por validada. Los recorridos positivos y negativos se ejecutaron con respuestas simuladas, sin red.

Prueba desde una terminal fuera del aislamiento, con la instalación sembrada y accesible: ejecutar ambos comandos según la URL disponible. Verificar DEMO VALIDADA y cursos accesibles; una URL equivocada o una clave de prueba incorrecta debe devolver 1. El dominio público no se comprobó desde esta sesión.

```bash
git add scripts/demo-check.mjs tests/repo/demo-check.test.mjs package.json README.md
git commit -m "feat(ops): verificar salud acceso y cursos de la demo"
```

## 3. Base coherente para la demo pública

Las dos plantillas de producción, el script VPS y la guía usan `auluniva_demo`. El script consulta el valor efectivo de Compose y rechaza otro nombre antes de iniciar servicios o migraciones; no sobrescribe un entorno existente. Cambiar POSTGRES_DB no crea una base en un volumen inicializado. Para restablecer desde cero, la guía conserva el nombre de base y usa un proyecto Compose distinto, sin borrar los volúmenes anteriores.

Prueba en Ubuntu antes de desplegar:

```bash
bash -n deploy/vps-setup.sh
docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production config --quiet
```

Confirmar POSTGRES_DB=auluniva_demo en el entorno privado y luego seguir la guía de despliegue. La coherencia de plantillas y el orden del guard se comprobaron con node:test; Bash y Docker no pudieron ejecutarse en el entorno del asistente.

```bash
git add .env.production.example apps/api/.env.production.example deploy/vps-setup.sh docs/entrega/despliegue-auluniva-org.md tests/repo/deployment.test.mjs docs/deliveries/45-ci-demo.md
git commit -m "fix(deploy): exigir la base de la demo pública antes del arranque"
```

## Resultados ejecutados

- next typegen: correcto. El archivo generado next-env.d.ts se restauró a su contenido anterior; no hay cambio de aplicación en la entrega.
- pnpm lint y pnpm typecheck: correctos.
- pnpm test:unit: 169 pruebas, 168 aprobadas y una omitida porque se prohíbe TCP local (prueba HTTP de Swagger). Ningún fallo.
- Ocho pruebas nuevas de CI/demo, incluidas denegaciones de sesión y cursos vacíos: aprobadas.
- demo:check real contra loopback: fallo de conexión explícito, salida 1. Sin validación positiva de la instalación real.
- Workflow en GitHub, PostgreSQL de CI, Bash, Docker y dominio público: pendientes de ejecución externa.

## Archivos

- .github/workflows/ci.yml: YAML/GitHub Actions, calidad y job PostgreSQL condicionado al script real.
- scripts/test-unit.mjs: JavaScript/Node, inventario y ejecución de suites sin PostgreSQL.
- scripts/demo-check.mjs: JavaScript/Node, comprobación autenticada de demo y cierre de sesión.
- package.json: JSON/pnpm, añade test:unit y demo:check.
- README.md: Markdown, badge CI real e instrucciones de comprobación.
- .env.production.example: dotenv, base predeterminada de la demo pública.
- apps/api/.env.production.example: dotenv, URL coherente para el rol de aplicación.
- deploy/vps-setup.sh: Bash, verifica la base efectiva antes del arranque.
- docs/entrega/despliegue-auluniva-org.md: Markdown, nombre coherente, comprobación y restablecimiento sin borrar volúmenes.
- tests/repo/ci.test.mjs: node:test/YAML, disparadores, permisos, caché y separación de suites.
- tests/repo/demo-check.test.mjs: node:test/fetch simulado, recorrido, fallos, CSRF, limpieza y protección de credenciales.
- tests/repo/deployment.test.mjs: node:test, verifica plantillas y guard previo a iniciar servicios.
- docs/deliveries/45-ci-demo.md: Markdown, instrucciones, evidencias, límites e inventario.
