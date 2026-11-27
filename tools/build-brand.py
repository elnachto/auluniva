"""Genera SVG autónomos; no modifica la portada ni la configuración del LMS.

Herramientas de edición: fonttools[woff]==4.66.1, uharfbuzz==0.56.3.
Las fuentes de entrada están fijadas por pnpm a Fontsource Variable 5.3.0.
Ejecutar desde cualquier carpeta, después de instalar dependencias del proyecto.
"""

from functools import lru_cache
from html import escape
from io import BytesIO
from pathlib import Path
import xml.etree.ElementTree as ET

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'apps/web/public/marca'
RED = '#ce3225'
INK = '#252525'
MUTED = '#666666'
SHAPE = (
    'M54 24H93C99.6 24 105 29.4 105 36S99.6 48 93 48H54'
    'C43 48 36 55 36 66V112C36 123 43 130 54 130H100'
    'C111 130 118 123 118 112V86C118 79.4 123.4 74 130 74'
    'S142 79.4 142 86V112C142 139 127 154 100 154H54'
    'C27 154 12 139 12 112V66C12 39 27 24 54 24Z'
)


def number(value):
    return f'{value:.3f}'.rstrip('0').rstrip('.') or '0'


@lru_cache
def font(kind, weight):
    family = 'bricolage-grotesque' if kind == 'heading' else 'hanken-grotesk'
    variant = 'standard' if kind == 'heading' else 'wght'
    source = ROOT / f'apps/web/node_modules/@fontsource-variable/{family}/files/{family}-latin-{variant}-normal.woff2'
    original = TTFont(source)
    requested = {'wght': weight, 'wdth': 100, 'opsz': 48}
    axes = {axis.axisTag: requested.get(axis.axisTag, axis.defaultValue) for axis in original['fvar'].axes}
    instance = instantiateVariableFont(original, axes, inplace=False)
    instance.flavor = None
    buffer = BytesIO()
    instance.save(buffer)
    shaping = hb.Font(hb.Face(buffer.getvalue()))
    hb.ot_font_set_funcs(shaping)
    return instance, shaping


def outlined(text, x, baseline, size, color=INK, kind='heading', weight=750, tracking=0):
    instance, shaping = font(kind, weight)
    glyphs = instance.getGlyphSet()
    scale = size / instance['head'].unitsPerEm
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(shaping, buffer, {'kern': True, 'liga': True})
    pen = SVGPathPen(glyphs, ntos=number)
    cursor = x
    bounds = []
    for info, position in zip(buffer.glyph_infos, buffer.glyph_positions):
        if info.codepoint == 0:
            raise ValueError(f'La fuente no contiene un carácter de: {text}')
        glyph = glyphs[instance.getGlyphName(info.codepoint)]
        transform = (scale, 0, 0, -scale, cursor + position.x_offset * scale, baseline - position.y_offset * scale)
        glyph.draw(TransformPen(pen, transform))
        bound_pen = BoundsPen(glyphs)
        glyph.draw(TransformPen(bound_pen, transform))
        if bound_pen.bounds:
            bounds.append(bound_pen.bounds)
        cursor += position.x_advance * scale + tracking * size
    extent = (min(b[0] for b in bounds), min(b[1] for b in bounds), max(b[2] for b in bounds), max(b[3] for b in bounds))
    return f'<g role="img" aria-label="{escape(text, quote=True)}"><path fill="{color}" d="{pen.getCommands()}"/></g>', extent


def symbol(color=RED):
    return f'<g fill="{color}" transform="rotate(-10 88 88)"><path d="{SHAPE}"/><circle cx="132" cy="40" r="13"/></g>'


def lockup(color_symbol=RED, color_word=INK, word_only=False):
    start = 16 if word_only else 204
    word, bounds = outlined('Auluniva', start, 130, 128, color_word, tracking=-0.045)
    return ('' if word_only else symbol(color_symbol)) + word, round(bounds[2] + 18), 176


def svg(title, description, width, height, body):
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" style="max-width:100%;height:auto;display:block" role="img" aria-labelledby="brand-title brand-desc">\n'
        f'<title id="brand-title">{escape(title)}</title>\n'
        f'<desc id="brand-desc">{escape(description)}</desc>\n'
        '<!-- Letras convertidas en trazados. Bricolage Grotesque / Hanken Grotesk, SIL OFL 1.1. -->\n'
        f'{body}\n</svg>\n'
    )


def placed_lockup(x, y, width, symbol_color=RED, word_color=INK):
    body, natural, _ = lockup(symbol_color, word_color)
    return f'<g transform="translate({x} {y}) scale({number(width / natural)})">{body}</g>'


def label(text, x, baseline, size=22, color=INK, heading=False):
    return outlined(text, x, baseline, size, color, 'heading' if heading else 'body', 650 if heading else 500)[0]


def board():
    parts = ['<rect width="1440" height="1460" fill="#ffffff"/>']
    parts.append(label('Auluniva · Apertura viva', 80, 78, 28, heading=True))
    parts.append(placed_lockup(272, 145, 896))
    parts.append(label('Un espacio abierto. Una identidad propia.', 80, 470, 48, heading=True))
    parts.append(label('La apertura invita a entrar. El punto da lugar a cada persona.', 80, 516, 24, MUTED))
    parts.append('<rect x="80" y="580" width="616" height="278" rx="40" fill="#252525"/>')
    parts.append(placed_lockup(124, 620, 520, '#ffffff', '#ffffff'))
    parts.append(label('Versión blanca', 124, 821, 22, '#ffffff'))
    parts.append('<rect x="728" y="580" width="632" height="278" rx="40" fill="#f3f3f3"/>')
    parts.append(placed_lockup(780, 620, 520, INK, INK))
    parts.append(label('Una sola tinta', 780, 821, 22))
    parts.append(label('El gesto', 80, 939, 32, heading=True))
    parts.append(f'<g transform="translate(85 972) scale(1.25)">{symbol()}</g>')
    parts.append(label('Una apertura, sin iniciales.', 80, 1228, 21, MUTED))
    parts.append(label('También en pequeño.', 493, 939, 32, heading=True))
    for x, size in [(498, 16), (546, 24), (610, 32), (690, 48)]:
        parts.append(f'<g transform="translate({x} {1080 - size / 2}) scale({size / 176})">{symbol()}</g>')
        parts.append(label(f'{size} px', x - 5, 1143, 16, MUTED))
    parts.append(label('Misma forma. Distintas escalas.', 493, 1228, 21, MUTED))
    parts.append(label('La paleta', 981, 939, 32, heading=True))
    for x, color in [(987, RED), (1114, INK), (1241, '#ffffff')]:
        parts.append(f'<rect x="{x}" y="998" width="96" height="96" rx="28" fill="{color}" stroke="{color if color != "#ffffff" else "#dedede"}"/>')
        parts.append(label(color.upper(), x, 1131, 16, MUTED))
    parts.append(label('Cinabrio, grafito y blanco.', 981, 1228, 21, MUTED))
    parts.append(label('Aprender. A tu manera.', 80, 1363, 54, RED, heading=True))
    parts.append(label('Propuesta de identidad · SVG autónomos · Octubre de 2026', 80, 1417, 20, MUTED))
    return ''.join(parts)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    description = 'Símbolo de apertura redondeada inclinada con un punto separado y nombre Auluniva trazado en Bricolage Grotesque.'
    assets = {}
    for filename, mark, word, title in [
        ('auluniva.svg', RED, INK, 'Auluniva · Marca principal'),
        ('auluniva-blanco.svg', '#ffffff', '#ffffff', 'Auluniva · Marca blanca para fondo oscuro'),
        ('auluniva-monocromo.svg', INK, INK, 'Auluniva · Marca en una tinta'),
    ]:
        body, width, height = lockup(mark, word)
        assets[filename] = svg(title, description, width, height, body)
    assets['simbolo.svg'] = svg('Auluniva · Símbolo Apertura', 'Apertura cinabrio redondeada, inclinada diez grados, con un punto independiente. Sin iniciales.', 176, 176, symbol())
    body, width, height = lockup(color_word=RED, word_only=True)
    assets['nombre.svg'] = svg('Auluniva · Nombre', 'Nombre Auluniva cinabrio en trazados Bricolage Grotesque, sin dependencia de fuentes.', width, height, body)
    assets['identidad.svg'] = svg('Auluniva · Propuesta de identidad Apertura viva', 'Lámina vectorial: marca principal, blanca y monocromática, símbolo en diferentes tamaños y paleta cinabrio, grafito y blanco. Propuesta para revisión.', 1440, 1460, board())
    for filename, content in assets.items():
        root = ET.fromstring(content)
        assert root.tag == '{http://www.w3.org/2000/svg}svg'
        assert root.find('{http://www.w3.org/2000/svg}title') is not None
        assert not any(e.tag.rsplit('}', 1)[-1] in {'image', 'script', 'foreignObject', 'text'} for e in root.iter())
        assert 'href=' not in content and 'url(' not in content
        (OUTPUT / filename).write_text(content, encoding='utf-8', newline='\n')
        print(f'{filename}: {len(content.encode("utf-8"))} bytes, SVG autónomo válido')


if __name__ == '__main__':
    main()
