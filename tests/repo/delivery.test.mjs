import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { parseCredentials } from '../../apps/api/dist/modules/identity/identity.input.js';
import { parseCourseInput } from '../../apps/api/dist/modules/courses/course.input.js';
import { unitInput } from '../../apps/api/dist/modules/course-structure/course-structure.input.js';
import { assignmentInput } from '../../apps/api/dist/modules/assignments/assignment.input.js';
import { announcementInput } from '../../apps/api/dist/modules/announcements/announcement.input.js';
import {
  draftInput,
  gradeInput,
} from '../../apps/api/dist/modules/assignments/submission.input.js';
import {
  parseQuestionInput,
  parseQuizInput,
} from '../../apps/api/dist/modules/quizzes/quiz.input.js';
import { parseRoster } from '../../apps/api/dist/modules/students/roster.js';
import { directInvite } from '../../apps/api/dist/modules/teaching/teaching-directory.controller.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const ts = createRequire(new URL('../../apps/api/package.json', import.meta.url))('typescript');
const collection = JSON.parse(read('docs/entrega/auluniva.postman_collection.json'));
const requests = collection.item.flatMap((group) => group.item);

test('README y guías nuevas enlazan archivos e imágenes existentes', () => {
  for (const path of [
    'README.md',
    'docs/entrega/api.md',
    'docs/entrega/despliegue-auluniva-org.md',
  ]) {
    const source = read(path);
    const links = [...source.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)|<img[^>]+src="([^"]+)"/g)];
    for (const match of links) {
      const href = (match[1] ?? match[2]).split('#')[0];
      if (!href || /^(https?:|mailto:)/.test(href)) continue;
      assert.ok(existsSync(resolve(root, dirname(path), href)), `${path}: ${href}`);
    }
  }
});

test('cada solicitud de Postman corresponde a un método y ruta reales', () => {
  const routes = [];
  const modules = resolve(root, 'apps/api/src/modules');
  for (const directory of readdirSync(modules))
    for (const file of readdirSync(resolve(modules, directory)).filter((name) =>
      name.endsWith('.controller.ts'),
    )) {
      const path = resolve(modules, directory, file);
      const source = ts.createSourceFile(
        path,
        readFileSync(path, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
      );
      for (const cls of source.statements.filter(ts.isClassDeclaration)) {
        const controller = (ts.getDecorators(cls) ?? []).find(
          (decorator) => decorator.expression.expression?.getText(source) === 'Controller',
        );
        if (!controller) continue;
        for (const method of cls.members.filter(ts.isMethodDeclaration)) {
          const route = (ts.getDecorators(method) ?? []).find((decorator) =>
            ['Get', 'Post', 'Patch', 'Put', 'Delete'].includes(
              decorator.expression.expression?.getText(source),
            ),
          );
          if (!route) continue;
          const path = [
            controller.expression.arguments[0]?.text,
            route.expression.arguments[0]?.text,
          ]
            .filter(Boolean)
            .join('/');
          routes.push({
            method: route.expression.expression.getText(source).toUpperCase(),
            path: path.replace(/:[^/]+/g, ':id'),
          });
        }
      }
    }
  const variables = new Set(collection.variable.map((variable) => variable.key));
  assert.equal(requests.length, 73);
  for (const item of requests) {
    const path = item.request.url
      .replace('{{baseUrl}}/', '')
      .split('?')[0]
      .replace(/\{\{[^}]+\}\}/g, ':id');
    assert.ok(
      routes.some((route) => route.method === item.request.method && route.path === path),
      `${item.name}: ${item.request.method} ${path}`,
    );
    for (const match of JSON.stringify(item).matchAll(/\{\{([^}]+)\}\}/g))
      assert.ok(variables.has(match[1]), match[1]);
    assert.ok(
      item.request.header.some(
        (header) => header.key === 'Origin' && header.value === '{{webOrigin}}',
      ),
    );
    assert.ok(
      item.request.header.some(
        (header) => header.key === 'X-Auluniva-Client' && header.value === 'web',
      ),
    );
    assert.ok(!item.request.header.some((header) => header.key.toLowerCase() === 'cookie'));
  }
});

test('cuerpos principales de la colección satisfacen los validadores reales', () => {
  const validations = {
    'Iniciar sesión (cambiar credenciales para cada rol)': parseCredentials,
    'Crear curso': parseCourseInput,
    'Crear unidad con HTML': unitInput,
    'Crear tarea': assignmentInput,
    'Publicar anuncio': announcementInput,
    'Guardar borrador privado': draftInput,
    'Publicar primera calificación': gradeInput,
    'Crear pregunta de opción única': parseQuestionInput,
    'Crear cuestionario': parseQuizInput,
    'Publicar cuestionario': parseQuizInput,
    'Invitar docente sin área': directInvite,
    'Previsualizar estudiantes en lote': parseRoster,
    'Previsualizar docentes en lote': parseRoster,
  };
  const variables = Object.fromEntries(
    collection.variable.map((value) => [value.key, value.value]),
  );
  for (const [name, validate] of Object.entries(validations)) {
    const item = requests.find((value) => value.name === name);
    const raw = item.request.body.raw.replace(
      /\{\{([^}]+)\}\}/g,
      (_match, variable) => variables[variable] || '12345678-1234-4234-8234-123456789abc',
    );
    assert.doesNotThrow(() => validate(JSON.parse(raw)), name);
  }
});

test('el script de login conserva la cookie emitida sin inventar token CSRF', () => {
  const values = new Map();
  const item = requests.find((value) => value.request.url.endsWith('/identity/login'));
  const pm = {
    response: {
      code: 200,
      headers: { get: () => '__Host-auluniva_session=opaque; Path=/; Secure; HttpOnly' },
      to: { have: { status: (status) => assert.equal(status, 200) } },
    },
    test: (_name, callback) => callback(),
    expect: (value) => ({ to: { match: (pattern) => assert.match(value, pattern) } }),
    collectionVariables: { set: (key, value) => values.set(key, value) },
  };
  new Function('pm', item.event[0].script.exec.join('\n'))(pm);
  assert.equal(values.get('sessionCookie'), '__Host-auluniva_session=opaque');
  assert.equal(values.has('csrfToken'), false);
});
