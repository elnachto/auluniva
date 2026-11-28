const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { createRequire } = require('node:module');

async function main() {
  const modules =
    process.argv[2] ||
    process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ||
    path.join(
      os.homedir(),
      '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules',
    );
  const resolveDependency = createRequire(path.join(modules, '_documento.cjs'));
  const { marked } = await import(pathToFileURL(resolveDependency.resolve('marked')).href);
  const { instance } = resolveDependency('@viz-js/viz');
  const { chromium } = resolveDependency('playwright');
  const viz = await instance();
  const source = path.join(__dirname, 'documento-proyecto.md');
  const architecture = path.resolve(__dirname, '../arquitectura');
  const markdown = fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n');
  const blocks = [...markdown.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)].map((match) => match[1]);
  const wrap = (text, max = 35) => {
    const lines = [''];
    for (const word of text.split(/\s+/)) {
      if (lines.at(-1).length + word.length + 1 > max) lines.push(word);
      else lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
    }
    return lines.join('\n');
  };
  const quote = (value) => JSON.stringify(value);
  const diagrams = [];
  for (const block of blocks) {
    const context = block.trim().startsWith('C4Context');
    const container = block.trim().startsWith('C4Container');
    const filename = context
      ? 'c4-contexto.svg'
      : container
        ? 'c4-contenedores.svg'
        : 'modelo-datos.svg';
    const dot = [
      'digraph G {',
      'graph [rankdir=TB, bgcolor="white", pad=0.3, nodesep=0.45, ranksep=0.7];',
      'node [shape=box, style="rounded", fontname="Arial", fontsize=17, margin="0.18,0.12"];',
      'edge [fontname="Arial", fontsize=13, color="#a52a21", arrowsize=0.7];',
    ];
    if (context || container) {
      const nodes = [];
      for (const line of block.split('\n')) {
        const node = line.match(
          /^\s*(Person|System_Ext|System|ContainerDb|Container)\((\w+),\s*(.*)\)\s*$/,
        );
        if (node) {
          const [, kind, id, raw] = node;
          const args = JSON.parse('[' + raw + ']');
          const stereotype =
            kind === 'Person'
              ? 'Persona'
              : kind === 'ContainerDb'
                ? 'Almacenamiento'
                : kind === 'Container'
                  ? 'Contenedor'
                  : 'Sistema';
          const label = [
            args[0],
            '[' + stereotype + ']',
            ...args.slice(1).map((text) => wrap(text, 29)),
          ].join('\n');
          dot.push(`${id} [label=${quote(label)}, penwidth=1.4];`);
          nodes.push(id);
        }
        const relationship = line.match(/^\s*Rel\((\w+),\s*(\w+),\s*(.*)\)\s*$/);
        if (relationship) {
          const [, from, to, raw] = relationship;
          const [description, technology] = JSON.parse('[' + raw + ']');
          if (!technology) throw new Error('Relación C4 sin tecnología o protocolo.');
          dot.push(
            `${from} -> ${to} [label=${quote(wrap(description) + '\n[' + wrap(technology, 36) + ']')}];`,
          );
        }
      }
      if (context) dot.push('{rank=same; estudiante; docente; admin;}');
      if (container) {
        dot.push(
          'subgraph cluster_lms {label="Auluniva: contenedores de la instalación"; fontname="Arial"; fontsize=20; style=rounded; color="#999999"; caddy; web; api; db; files; migrate;}',
        );
        dot.push('{rank=same; web; migrate;}');
      }
      const expected = context ? 6 : 7;
      if (nodes.length !== expected) throw new Error('Número inesperado de elementos C4.');
    } else if (block.trim().startsWith('erDiagram')) {
      const nodes = new Set();
      for (const line of block.split('\n')) {
        const match = line.match(/^\s*(\w+)\s+([|o{}]+)--([|o{}]+)\s+(\w+)\s*:\s*"([^"]+)"/);
        if (!match) continue;
        const [, from, left, right, to, label] = match;
        nodes.add(from);
        nodes.add(to);
        dot.push(
          `${from} -> ${to} [label=${quote(label)}, taillabel=${quote(left)}, headlabel=${quote(right)}, fontsize=11];`,
        );
      }
      for (const node of nodes)
        dot.push(`${node} [label=${quote(node.replaceAll('_', '\n'))}, fontsize=14];`);
    } else throw new Error('Tipo Mermaid no soportado para exportación estática.');
    dot.push('}');
    const svg = viz.renderString(dot.join('\n'), { format: 'svg', engine: 'dot' });
    fs.writeFileSync(path.join(architecture, filename), svg, 'utf8');
    diagrams.push({ block, filename });
  }
  let printable = markdown;
  for (const { block, filename } of diagrams) {
    const title = filename.startsWith('c4-')
      ? 'Vista estática del modelo C4 definido en Mermaid'
      : 'Modelo de datos';
    printable = printable.replace(
      '```mermaid\n' + block + '```',
      `<figure class="wide"><img src="${pathToFileURL(path.join(architecture, filename)).href}" alt="${title}"/><figcaption>${title}. Relaciones y tecnologías tomadas del bloque fuente.</figcaption></figure>`,
    );
  }
  printable = printable.replace(
    /!\[([^\]]*Ishikawa[^\]]*)\]\(\.\.\/arquitectura\/ishikawa.svg\)/i,
    `<figure class="wide"><img src="${pathToFileURL(path.join(architecture, 'ishikawa.svg')).href}" alt="Diagrama de Ishikawa"/></figure>`,
  );
  const css = `@page{size:A4;margin:18mm 17mm 20mm} @page wide{size:A4 landscape;margin:14mm}
  *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#111;font-size:10pt;line-height:1.45}h1{font-size:23pt}h2{font-size:17pt;margin-top:24pt;break-after:avoid}h3{font-size:13pt;break-after:avoid}h4{font-size:11pt;break-after:avoid}p,li{orphans:3;widows:3}a{color:#111;text-decoration:underline;overflow-wrap:anywhere}code{font-size:8.3pt;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:8pt;line-height:1.35;background:#f5f5f5;border:1px solid #ddd;padding:10px;break-inside:avoid}table{width:100%;border-collapse:collapse;font-size:8.2pt;line-height:1.35;margin:12pt 0;table-layout:fixed}th,td{border:1px solid #bbb;padding:6px;vertical-align:top;overflow-wrap:anywhere}th{background:#eee}thead{display:table-header-group}tr{break-inside:avoid}img{display:block;max-width:100%;max-height:225mm;object-fit:contain;margin:10pt auto}figure{margin:0}figure.wide{page:wide;break-before:page;break-after:page;display:flex;height:175mm;flex-direction:column;justify-content:center}figure.wide img{width:100%;max-height:165mm;margin:auto;flex:1;min-height:0}figcaption{font-size:8pt;text-align:center}hr{border:0;border-top:1px solid #ddd;margin:15pt 0}`;
  const body = marked
    .parse(printable)
    .replace(/(<h4>HU-[\s\S]*?)(?=<h4>HU-|<h3>2\.4)/g, '<section class="story">$1</section>');
  const extraCss =
    '.story{break-inside:avoid}table:has(th:nth-child(3):last-child) th:first-child{width:12%}table:has(th:nth-child(3):last-child) th:nth-child(2){width:22%}';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="${pathToFileURL(__dirname + path.sep).href}"><title>Auluniva - Documento del Proyecto</title><style>${css}${extraCss}</style></head><body>${body}</body></html>`;
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'auluniva-documento-'));
  const htmlPath = path.join(temporary, 'documento.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  const executablePath =
    process.argv[3] ||
    process.env.CHROME_PATH ||
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    const missing = await page
      .locator('img')
      .evaluateAll((images) =>
        images.filter((image) => !image.complete || !image.naturalWidth).map((image) => image.src),
      );
    if (missing.length) throw new Error('Imágenes sin cargar: ' + missing.join(', '));
    await page.pdf({
      path: path.join(__dirname, 'documento-proyecto.pdf'),
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%;font-family:Arial;font-size:8px;text-align:center;color:#333">Auluniva · Documento del proyecto · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    });
    console.log('PDF generado con todas las imágenes cargadas. HTML de revisión: ' + htmlPath);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
