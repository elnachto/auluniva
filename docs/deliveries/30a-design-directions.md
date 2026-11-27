# Revisión30a · dos direcciones de Integrantes y reglas visuales

17–19 de octubre de2026. Comparación para revisión; ninguna propuesta se ha integrado
en el LMS ni publicado mediante Studio. Estado funcional: incremento30.

## Ver y probar

Comparativa: http://127.0.0.1:4180/integrantes.html.
No requiere sesión, API o PostgreSQL. El servidor queda ejecutándose localmente.
Si se cierra, desde la raíz del proyecto:

```powershell
node tools/preview-members.mjs
```

Mantener esa terminal abierta; Ctrl+C detiene solo esta previa. Si4180 está ocupado,
comprobar si la comparativa ya está abierta antes de iniciar otra copia. No afecta
a la instalación3000/3001. Catálogos/HTML se leen al arrancar; reiniciar esta previa
si se editan. CSS y JS se sirven sin caché.

1. Alternar Apertura editorial y Académica editorial. Nombres, estados y orden
   permanecen; cambia composición, tipografía y tratamiento del curso.
2. Buscar Samira: queda una persona. Buscar zzzz: resultado vacío explicado.
   Borrar la búsqueda recupera las cuatro personas.
3. Abrir Revisar. Cerrar con Escape y comprobar retorno de foco a la misma persona.
   El diálogo es de muestra: nunca matricula ni guarda.
4. Cambiar Español/English. Se traducen interfaz y nombres accesibles; nombres de
   personas, institución, grupo y curso ficticios conservan su escritura.
5. Revisar en móvil y con teclado: etiquetas junto a datos, sin scroll horizontal;
   Tab recorre controles y las flechas cambian de propuesta en los radios nativos.
6. Comparar cuál ayuda mejor a localizar personas y entender sus estados. Elegir
   aún no modifica el diseño publicado; queda pendiente integrar tras revisión.

## Reglas adoptadas

STYLE_NAME.md2.39 prohíbe en el diseño base: iniciales decorativas en cuadrados,
baldosas de iconos, tarjetas anidadas como receta, paleta pastel/gris repetida,
gradientes ambientales/materiales decorativos indiscriminados, rejillas genéricas,
eyebrows, puntitos decorativos, franjas ornamentales, sombras/radios uniformes,
movimiento gratuito y datos/sellos inventados. Conserva excepciones funcionales
para foco, controles, estados y separadores de datos; marca y arte aprobados.

Las reglas prevalecen sobre entradas históricas contradictorias; las pantallas
anteriores no se declaran corregidas. Studio conserva libertad institucional para
elegir formas, materiales y colores sin conceder permisos ni retirar protecciones.

## Verificación ejecutada

- Cuatro pruebas i18n aprobadas y tipos de todo el monorepo correctos.
- Sintaxis de ambos módulos JS válida; sin pruebas nuevas que repitan la maqueta.
- HTTP: HTML es/en, CSS, JS, cuatro fuentes y dos SVG200; sin claves sin resolver.
  Rutas package.json/API404 y POST405; sin acceso a datos académicos.
- Navegador: ambas propuestas e idiomas; búsqueda1/0/4 resultados; foco inicial
  en Cerrar, Escape/retorno; selector de propuesta mediante flecha.
- Ambas propuestas medidas a320/390/768/1024/1440, sin overflow de página, filas,
  barra de revisión, contexto o marco. Académica inspeccionada en móvil; padding
  del lateral corregido y vuelto a revisar a390. Diálogo320:282px sin overflow.
- Contrastes sobre blanco: grafito15.62:1, texto secundario6.54:1, cinabrio5.50:1
  y acento alternativo6.66:1. No auditoría exhaustiva de accesibilidad.
- No build global: el cambio de producción solo añade claves de idioma comprobadas
  con tipos/pruebas; las propuestas son estáticas e independientes.
- Sin teléfono físico, lector de pantalla, zoom200% o emulación nueva de movimiento
  reducido. CSS limita entradas a prefers-reduced-motion:no-preference; sin ciclos
  automáticos, almacenamiento o interruptor de movimiento adicional.

Capturas inspeccionadas en C:/Users/Pc-s/.codex/outputs/auluniva:
propuesta-integrantes-apertura.jpg y propuesta-integrantes-academica.jpg.
Viewport restaurado; comparativa abierta en español con la primera propuesta.
No se accedió a cuentas reales ni se cambiaron temas, sesiones, DB o Docker.

## Archivos creados o modificados

- `STYLE_NAME.md` — Markdown: prohibiciones vigentes, precedencia y relación con Studio.
- `docs/mockups/integrantes.html` — HTML: estructura semántica, datos ficticios y diálogo.
- `docs/mockups/integrantes.css` — CSS: dos composiciones, fuentes locales, móvil, foco y movimiento.
- `docs/mockups/integrantes.mjs` — JavaScript ESM: alternancia, idioma, búsqueda y revisión local.
- `tools/preview-members.mjs` — Node.js HTTP: servidor local4180 con archivos permitidos y traducciones escapadas.
- `apps/web/src/i18n/es.ts` — TypeScript: textos españoles y nombres accesibles de la exploración.
- `apps/web/src/i18n/en.ts` — TypeScript: equivalentes ingleses con el mismo contrato de claves.
- `README.md` — Markdown: referencia a la exploración sin cambiar el estado funcional.
- `docs/decisions/0033-visual-baseline-and-design-exploration.md` — Markdown: decisión, aislamiento y elección pendiente.
- `docs/development-journal.md` — Markdown: resultados y límites de esta revisión.
- `docs/deliveries/30a-design-directions.md` — Markdown: pruebas manuales e inventario de la entrega.

Fuentes existentes: Bricolage Grotesque, Hanken Grotesk, Source Serif4 y Source
Sans3, desde paquetes Fontsource. Sin dependencias o copias nuevas; sus LICENSE
conservan los avisos SIL OFL1.1. Los SVG son los aprobados. El servidor no expone
el resto del repositorio. Al empaquetar fuentes en una futura distribución pública,
incluir siempre sus avisos. La maqueta no es un tema importable de Studio.

Esperar revisión antes de integrar o iniciar otro incremento.
