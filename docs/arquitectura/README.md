# Evidencias de requisitos y arquitectura

El [documento del proyecto](../entrega/documento-proyecto.md) y su [PDF](../entrega/documento-proyecto.pdf) reúnen las evidencias de la rúbrica. Esta entrega modifica únicamente archivos de documentación; no implementa funciones nuevas.

## Inventario y trazabilidad

| Evidencia              | Archivo o sección                                | Función y formato                                                                     |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Documento del proyecto | `docs/entrega/documento-proyecto.md`             | Requisitos, 12 historias, criterios, diagnóstico, C4 y ejemplos SOLID; Markdown.      |
| Documento imprimible   | `docs/entrega/documento-proyecto.pdf`            | Exportación con diagramas y capturas; PDF.                                            |
| HU-01                  | `docs/requisitos/hu-01.feature`                  | Acceso y revocación, RF-02; Gherkin español.                                          |
| HU-02                  | `docs/requisitos/hu-02.feature`                  | Entrega y recepción cerrada, RF-08/RF-09; Gherkin español.                            |
| HU-03                  | `docs/requisitos/hu-03.feature`                  | Cuestionario con tiempo del servidor, RF-11; Gherkin español.                         |
| HU-04                  | `docs/requisitos/hu-04.feature`                  | Mis notas y política de resultados, RF-13; Gherkin español.                           |
| HU-05                  | `docs/requisitos/hu-05.feature`                  | Agenda, mes y filtro, RF-14; Gherkin español.                                         |
| HU-06                  | `docs/requisitos/hu-06.feature`                  | Materiales y denegación por objeto, RF-12; Gherkin español.                           |
| HU-07                  | `docs/requisitos/hu-07.feature`                  | Corrección J/K/N, RF-10; Gherkin español.                                             |
| HU-08                  | `docs/requisitos/hu-08.feature`                  | Exportación de notas CSV, RF-13; Gherkin español.                                     |
| HU-09                  | `docs/requisitos/hu-09.feature`                  | Importación CSV con vista previa, RF-06/RF-19; Gherkin español.                       |
| HU-10                  | `docs/requisitos/hu-10.feature`                  | Plantillas docentes, RF-04/RF-20; Gherkin español.                                    |
| HU-11                  | `docs/requisitos/hu-11.feature`                  | Borrador y publicación Studio, RF-17; Gherkin español.                                |
| HU-12                  | `docs/requisitos/hu-12.feature`                  | Foros y anuncios de solo lectura, RF-15/RF-16; Gherkin español.                       |
| Diagnóstico causal     | `docs/arquitectura/ishikawa.svg`                 | Seis espinas y problema de investigación; SVG accesible.                              |
| C4 contexto            | `docs/arquitectura/c4-contexto.svg`              | Exportación vectorial de los elementos y relaciones del C4Context del documento; SVG. |
| C4 contenedores        | `docs/arquitectura/c4-contenedores.svg`          | Exportación vectorial de C4Container con protocolos; SVG.                             |
| Modelo de datos        | `docs/arquitectura/modelo-datos.svg`             | Exportación del modelo Mermaid ER existente; SVG.                                     |
| ADR 001                | `docs/arquitectura/adr/001-sesiones-opacas.md`   | Decisión de sesiones y referencia OWASP; Markdown.                                    |
| ADR 002                | `docs/arquitectura/adr/002-sql-parametrizado.md` | SQL parametrizado, transacciones y migraciones; Markdown.                             |
| ADR 003                | `docs/arquitectura/adr/003-monorepo-pnpm.md`     | Workspace y compensaciones del monorepo; Markdown.                                    |
| Generación PDF         | `docs/entrega/generar-pdf.cjs`                   | Conversión documental con marked, Graphviz WASM y Chromium; JavaScript auxiliar.      |
| Este inventario        | `docs/arquitectura/README.md`                    | Trazabilidad, reproducción y límites; Markdown.                                       |

## Criterios y límites de evidencia

- RNF-07 fija la meta `p95 < 200 ms` en health/ready y courses con 20 conexiones; su cumplimiento requiere la cifra real de [rendimiento.md](../entrega/rendimiento.md), que esta entrega no altera.
- RNF-11 describe el protocolo cooperativo de bloqueo asesor y la revalidación de `withCourseAccess`; no implica que todo endpoint use ese helper ni demuestra por sí solo capacidad para veinte escrituras paralelas.
- Las 12 historias incluyen 24 escenarios idénticos entre el documento y los `.feature`. Son especificaciones de aceptación: no se añadieron step definitions ni se afirma una ejecución de Cucumber.
- La implementación leída tiene puertos concretos y dependencias todavía directas. La clase real del guard es `AccessGuard`; no se inventa una clase `AccessPolicyGuard`.
- El correo en C4 es una integración futura explícita, no un servicio SMTP en operación. El Ishikawa y las causas de la matriz son hipótesis de diagnóstico, no un estudio comparativo publicado.

## Regenerar el PDF

```powershell
node docs/entrega/generar-pdf.cjs
```

El generador usa las dependencias del runtime local si están disponibles. En otro equipo, pasar el directorio `node_modules` que contenga `marked`, `@viz-js/viz` y `playwright`, y la ruta al navegador Chrome:

```powershell
node docs/entrega/generar-pdf.cjs "C:\ruta\node_modules" "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

No cambia dependencias del LMS. Lee el Markdown como fuente, convierte sus bloques Mermaid C4/ER a SVG estático mediante Graphviz con los mismos elementos y etiquetas y los incorpora al PDF; los bloques Mermaid originales permanecen en el Markdown. La representación estática no es una ejecución del renderizador Mermaid. El Ishikawa se mantiene como SVG original. La generación comprueba que todas las imágenes se cargan antes de imprimir, utiliza Arial, texto negro y páginas apaisadas para diagramas.

## Verificación documental

Se verificaron las doce historias y sus veinticuatro escenarios, la identidad entre los bloques Gherkin y los archivos `.feature`, los identificadores RF y la existencia de los enlaces locales. Se comprobó que el PDF contiene las doce HU y los diagramas C4 exportados sin bloques de código crudo. La revisión no ejecuta la aplicación ni certifica que todos los criterios funcionales estén aprobados.

## Estado Git del clon original

El clon original tiene un merge ajeno pendiente con conflicto en `docs/development-journal.md` y cambios de aplicación ya preparados. No se resolvió, abortó ni confirmó ese merge, ni se incluyeron sus archivos en esta entrega. El pull y el cambio de rama del clon quedaron bloqueados. La rama documental se prepara en un repositorio temporal aislado sobre el último `origin/main` disponible, `4dc482fb6f6f11b599eed297e55f215a7704cd7d`; no se afirma haber obtenido cambios posteriores de main. No se hizo merge ni push a main.

El commit documental se entrega también como `docs/entrega/ronda12-requisitos.bundle`, un bundle incremental que requiere el commit base anterior. En una terminal con permisos, se puede verificar e importar su rama sin hacer merge ni cambiar main:

```powershell
git bundle verify docs/entrega/ronda12-requisitos.bundle
git fetch docs/entrega/ronda12-requisitos.bundle refs/heads/ronda12/requisitos:refs/heads/ronda12/requisitos
```

Antes de cambiar de rama, el responsable deberá resolver el merge anterior por separado, conservando los cambios de aplicación ajenos. El bundle es un medio de traslado del commit y no forma parte del propio commit que contiene.
