import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalogs } from '../src/i18n/catalog.ts';
import { createScheduleDraft } from '../src/lib/assignment-schedule-draft.ts';
const require = createRequire(import.meta.url);
const ts = require('typescript');
let locale = 'es';
function load(url) {
  const exports = {};
  const source = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const localRequire = (id) => {
    if (id.endsWith('/locale-provider'))
      return {
        useLocale: () => ({
          locale,
          t: (key, values = {}) =>
            Object.entries(values).reduce(
              (text, [name, value]) => text.replace('{' + name + '}', value),
              catalogs[locale][key],
            ),
        }),
      };
    if (id.startsWith('.')) {
      const base = new URL(id, url);
      for (const ext of ['.tsx', '.ts']) {
        try {
          return load(new URL(base.href + ext));
        } catch (e) {
          if (e.code !== 'ENOENT') throw e;
        }
      }
    }
    return require(id);
  };
  new Function('require', 'exports', source)(localRequire, exports);
  return exports;
}
const { AssignmentHeading } = load(
  new URL('../src/components/assignment-heading.tsx', import.meta.url),
);
test('cabecera real usa Apertura y fecha traducida sin UUID ni segundos', () => {
  for (locale of ['es', 'en']) {
    const html = renderToStaticMarkup(
      createElement(AssignmentHeading, {
        id: 'task-heading',
        title: 'Práctica <1>',
        dueDate: '2026-11-30',
      }),
    );
    assert.ok(html.includes('Práctica &lt;1&gt;'));
    assert.ok(html.includes('ap3-page-heading-secondary'));
    assert.ok(html.includes('ap3-activity-mark'));
    assert.equal((html.match(/class="ap3-volume-object"/g) || []).length, 1);
    assert.ok(html.includes(catalogs[locale]['aula.assignment.kind']));
    assert.ok(!html.includes('GMT'));
  }
});
test('tarea sin fecha no inventa un plazo', () => {
  locale = 'es';
  const html = renderToStaticMarkup(
    createElement(AssignmentHeading, { id: 'new', title: 'Nueva tarea', dueDate: null }),
  );
  assert.ok(html.includes(catalogs.es['assignment.noDue']));
});

const { CourseAssignmentsDialog } = load(
  new URL('../src/components/course-assignments-dialog.tsx', import.meta.url),
);
test('edición conserva el título requerido y monta un único editor de instrucciones', () => {
  locale = 'es';
  const model = {
    t: (key) => catalogs.es[key],
    id: (key) => 'form-' + key,
    busy: false,
    blocked: false,
    error: null,
    editor: { row: null },
    draft: {
      title: 'Real task title',
      instructions: 'Initial instructions',
      format: 'plain',
      timing: createScheduleDraft(null),
      dueDate: '',
      unit: null,
      state: 'draft',
      acceptingResponses: true,
    },
    setDraft: () => {},
    dialog: { current: null },
    first: { current: null },
    close: () => {},
    refresh: () => {},
    submit: () => {},
    courseId: '12345678-1234-4234-8234-123456789abc',
  };
  const html = renderToStaticMarkup(createElement(CourseAssignmentsDialog, { model }));
  assert.match(
    html,
    /<input[^>]*id="form-assignment-name"[^>]*required=""[^>]*value="Real task title"/,
  );
  assert.equal((html.match(/class="rich-editor"/g) || []).length, 1);
  assert.ok(!html.includes('<textarea'));
});
