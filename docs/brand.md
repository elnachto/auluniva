# Identidad Auluniva: Apertura

Versión 1.1, 10 de octubre de 2026. Identidad aprobada por el responsable y
aplicada al sitio tras revisar los SVG y el diseño Apertura viva.

## Concepto

Una apertura redondeada invita a entrar. Un punto independiente se sitúa en su
extremo abierto: una persona que encuentra su espacio, sin cerrar la forma.
La inclinación conserva el gesto de los volúmenes de portada. No es una inicial,
un birrete ni una maqueta académica. El nombre del símbolo es «Apertura».

La marca reúne símbolo y nombre; el estilo del sitio sigue siendo «Apertura viva».
La identidad se reconoce por la combinación de apertura, punto, cinabrio,
tipografía y espacio blanco. No depender solo del color para reconocerla.

## Archivos entregados

Todos viven en apps/web/public/marca y pueden abrirse sin una aplicación especial.

| Archivo                | Uso                                                                          |
| ---------------------- | ---------------------------------------------------------------------------- |
| auluniva.svg           | Marca principal: símbolo cinabrio, nombre grafito, fondo transparente.       |
| auluniva-blanco.svg    | Marca completamente blanca para fondo grafito u otro fondo oscuro sólido.    |
| auluniva-monocromo.svg | Símbolo y nombre grafito para impresión o reproducción a una tinta.          |
| simbolo.svg            | Símbolo aislado para usos compactos; conserva el mismo dibujo.               |
| nombre.svg             | Nombre cinabrio sin símbolo, cuando el contexto necesita una firma discreta. |
| identidad.svg          | Lámina de presentación con variantes, paleta y comparación de tamaños.       |

Cada archivo tiene viewBox, title y desc. Todos los textos visibles, también los
de la lámina, son trazados. No contienen imágenes incrustadas, scripts, fuentes
embebidas, referencias externas ni recursos rasterizados. El fondo de los cinco
recursos de marca es transparente; la lámina sí contiene fondos de presentación.
La versión blanca parecerá vacía en un visor con fondo blanco: revisar sobre oscuro.

## Construcción

- Módulo del símbolo: 176 × 176 unidades.
- Apertura de grosor nominal 24 unidades, extremos redondeados.
- Punto de radio 13 unidades, centro (132, 40) antes del giro.
- Giro del conjunto: -10 grados alrededor de (88, 88).
- Símbolo a la izquierda, nombre a partir de x=204 en la marca horizontal.
- Nombre: Bricolage Grotesque, wght=750, wdth=100, opsz=48.
- Tamaño de construcción del nombre: 128 unidades; baseline=130.
- Espaciado adicional: -0.045 em, conservando el kerning de la fuente.
- Fuente original intacta: solo se convierten palabras a contornos.

tools/build-brand.py es la fuente editable del sistema. Mantener idéntica geometría
entre variantes; cambiar solo el color previsto. No redibujar el símbolo a mano
en otra parte del producto ni modificar el giro de cada aplicación.

## Color y reproducción

| Color    | Valor sRGB | Responsabilidad                             |
| -------- | ---------- | ------------------------------------------- |
| Cinabrio | #ce3225    | Símbolo principal, firma y gesto expresivo. |
| Grafito  | #252525    | Nombre, lectura y fondos oscuros.           |
| Blanco   | #ffffff    | Espacio y reproducción inversa.             |

Estos valores coinciden con los tokens del sitio. Tintes, metal y sombras pertenecen
a composiciones secundarias; no al dibujo básico de la marca. No inventar códigos
Pantone o CMYK: una edición para imprenta debe prepararse con su perfil de color.
La variante monocromática puede reproducirse en negro o en una sola tinta sólida,
manteniendo símbolo y nombre del mismo color.

## Tamaños y espacio

Recomendación inicial para interfaz: marca horizontal de al menos 160 px de ancho;
símbolo de 24 px o más. La lámina compara 16, 24, 32 y 48 unidades, sin modificar
la geometría. Los 16 px se reservan para aplicaciones compactas tras comprobar
el resultado a escala real en el contexto donde se usen.

Dejar espacio libre exterior igual al grosor de la apertura: 24/176 de la altura
del símbolo a cada lado. El margen dentro del SVG no sustituye este espacio.
Escalar de forma uniforme usando el viewBox. No estirar, rotar nuevamente,
recortar el punto, apilar las letras o separar artificialmente las dos partes.

## Aplicaciones y movimiento

La marca básica es plana y estática para conservar lectura a tamaños pequeños.
Las composiciones grandes pueden desarrollar el lenguaje de aperturas con
volumen, perspectiva y superposición, como IdentitySculpture en la portada.
No aplicar sombras o extrusiones al logo pequeño ni convertirlo en un efecto glass.
La frase «Aprender. A tu manera.» acompaña piezas grandes, fuera del logo básico.

Si se anima una aplicación futura, mantener el dibujo final estable y respetar
las pausas y movimiento reducido de STYLE_NAME.md. No hacer desaparecer el
enlace de inicio ni animar continuamente un logo en la navegación.
La identidad del proyecto y la identidad de cada institución tienen ámbitos
diferentes: el símbolo no debe imponerse como logo de todos los campus futuros.

## Accesibilidad

Los SVG autónomos incluyen nombre y descripción. Si se incorporan como imagen
en HTML, usar un texto alternativo apropiado al contexto. Para un enlace al inicio,
el enlace debe tener nombre «Auluniva, inicio» y la decoración interna puede
ocultarse a tecnología de asistencia para evitar duplicaciones.
La lámina describe el conjunto; sus textos trazados no son una guía de lectura
equivalente a HTML. Esta documentación conserva toda la información en texto.

## Cómo revisar

1. Abrir http://127.0.0.1:3000/marca/identidad.svg con la web activa. La lámina
   adapta su ancho al visor; ampliar para revisar detalles y tamaños naturales.
2. Abrir auluniva.svg, simbolo.svg y nombre.svg directamente. Las formas y
   las letras deben conservarse incluso sin fuentes instaladas.
3. Abrir la versión blanca sobre un fondo oscuro en un editor vectorial.
4. Comparar símbolo a 24 y 48 px, y marca horizontal a 160 y 320 px.
5. Abrir un archivo en un editor de texto: debe contener paths y circle, sin
   imágenes base64 ni enlaces a fuentes. La lámina tampoco contiene raster.

Se comprobó renderizado y estructura XML. BrandLink reutiliza auluniva.svg en
encabezado y pie: ancho 190 px en escritorio y 160 px en móvil. En el navegador
con viewport 320 px, ancho medido 160 px y alto 40.28125 px; no hay desbordamiento
horizontal en la ruta de acceso. Layout referencia simbolo.svg para la pestaña.
Las variantes SVG originales no se modifican. La prueba de impresión y de
legibilidad del favicon en distintos navegadores sigue pendiente.

## Edición reproducible

Python es una herramienta opcional de edición; el sitio sigue funcionando con
Node, Next.js y los SVG generados. No añadir estas herramientas al runtime web.
Tras pnpm.cmd install, con Python 3.12 disponible se puede usar un entorno temporal:

```powershell
python -m venv "$env:TEMP\auluniva-brand-env"
& "$env:TEMP\auluniva-brand-env\Scripts\python.exe" -m pip install 'fonttools[woff]==4.66.1' 'uharfbuzz==0.56.3'
& "$env:TEMP\auluniva-brand-env\Scripts\python.exe" tools/build-brand.py
```

El generador usa las fuentes locales Fontsource Variable 5.3.0, instancia sus
ejes, aplica kerning con HarfBuzz y convierte los glifos mediante SVGPathPen.
No modifica archivos de fuente ni el sitio. Escribe solo los seis SVG del kit y
comprueba XML válido, títulos y ausencia de recursos externos o raster.

Créditos: Bricolage Grotesque de Mathieu Triay y autores del proyecto; Hanken
Grotesk para textos de la lámina. Ambas distribuidas bajo SIL Open Font License
1.1 en los paquetes locales. La conversión a trazados no anuncia una licencia
para Auluniva: el material original del proyecto, incluidos sus SVG, adopta
GPLv3 o posterior según docs/licensing.md. Esto no anuncia una marca registrada.

Referencias de implementación: [SVGPathPen](https://fonttools.readthedocs.io/en/latest/pens/svgPathPen.html)
y [instanciación de fuentes variables](https://fonttools.readthedocs.io/en/latest/varLib/instancer.html).
