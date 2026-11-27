import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalogs } from '../src/i18n/catalog.ts';

const require = createRequire(import.meta.url);
const compiler = require('typescript');
const output = compiler.transpileModule(
  readFileSync(new URL('../src/components/ui/workspace-checkbox.tsx', import.meta.url), 'utf8'),
  { compilerOptions: { module: compiler.ModuleKind.CommonJS, jsx: compiler.JsxEmit.ReactJSX } },
);
const exports = {};
new Function('require', 'exports', output.outputText)(require, exports);

test('los checkboxes del aula exponen el nombre traducido sin sustituir checked o disabled', () => {
  const keys = [
    'schedule.enabled',
    'schedule.allowLate',
    'announcement.visible',
    'assignment.acceptResponses',
    'enrollment.enabled',
    'teaching.readPermission',
    'teaching.editPermission',
    'announcement.managePermission',
    'assignment.managePermission',
    'structure.permission',
    'submission.reviewPermission',
    'feedback.permission',
    'grade.permission',
    'responsibility.active',
    'learningUnit.title',
  ];
  for (const locale of ['es', 'en']) {
    for (const key of keys) {
      const label = catalogs[locale][key];
      assert.ok(label && label !== 'on', key);
      const markup = renderToStaticMarkup(
        createElement(exports.WorkspaceCheckbox, { label, checked: true, disabled: true }),
      );
      assert.ok(markup.includes(`aria-label="${label}"`), key);
      assert.ok(markup.includes('type="checkbox"'));
      assert.ok(markup.includes('checked=""'));
      assert.ok(markup.includes('disabled=""'));
    }
  }
});

test('el nombre puede ser contenido institucional y un checkbox editable conserva su handler', () => {
  const markup = renderToStaticMarkup(
    createElement(exports.WorkspaceCheckbox, {
      label: 'Lecturas de <Ana> & práctica',
      checked: false,
      onChange: () => {},
      name: 'enabled',
      value: 'unit',
    }),
  );
  assert.ok(markup.includes('aria-label="Lecturas de &lt;Ana&gt; &amp; práctica"'));
  assert.ok(markup.includes('value="unit"'));
  assert.ok(!markup.includes('disabled=""'));
  assert.ok(!markup.includes('checked=""'));
});
