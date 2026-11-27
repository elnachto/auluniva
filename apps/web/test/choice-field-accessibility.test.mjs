import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalogs } from '../src/i18n/catalog.ts';

const require = createRequire(import.meta.url);
const compiler = require('typescript');
const source = readFileSync(
  new URL('../src/components/ui/choice-field.tsx', import.meta.url),
  'utf8',
);
const output = compiler.transpileModule(source, {
  compilerOptions: { module: compiler.ModuleKind.CommonJS, jsx: compiler.JsxEmit.ReactJSX },
});
const exports = {};
new Function('require', 'exports', output.outputText)(require, exports);

test('los radios conservan sus valores internos y publican nombres accesibles traducidos', () => {
  for (const locale of ['es', 'en']) {
    const labels = catalogs[locale];
    const markup = renderToStaticMarkup(
      createElement(exports.ChoiceField, {
        label: labels['assignment.state'],
        value: 'draft',
        onChange: () => {},
        options: [
          { value: 'draft', label: labels['assignment.draft'] },
          { value: 'published', label: labels['assignment.published'] },
        ],
      }),
    );
    const radios = [...markup.matchAll(/<input\b[^>]*>/g)].map((match) => match[0]);
    assert.equal(radios.length, 2);
    for (const value of ['draft', 'published']) {
      const radio = radios.find((input) => input.includes(`value="${value}"`));
      assert.ok(radio?.includes(`aria-label="${labels['assignment.' + value]}"`));
      assert.ok(radio?.includes('type="radio"'));
    }
  }
});
