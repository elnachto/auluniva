import assert from 'node:assert/strict';
import test from 'node:test';
import {
  destinationForRole,
  loginLocation,
  privateReturnPath,
  reportSessionResponse,
  sessionExpiredEvent,
} from '../src/lib/session-navigation.ts';

test('retorno solo a páginas privadas conocidas, incluidos curso y vista estudiante', () => {
  const course = '/administracion/cursos/12345678-1234-1234-1234-123456789abc';
  for (const path of [
    '/administracion',
    '/administracion/estudiantes',
    '/administracion/asignaturas',
    '/administracion/planificacion',
    '/administracion/organizacion',
    '/administracion/apariencia',
    '/administracion/cursos',
    course,
    course + '/vista-estudiante',
    '/aula',
    '/aula/cursos',
    course.replace('/administracion', '/aula'),
  ]) {
    assert.equal(privateReturnPath(path), path);
    assert.equal(
      new URL(loginLocation(path), 'https://example.test').searchParams.get('returnTo'),
      path,
    );
  }
});

test('destino después de entrar respeta el espacio del rol y rechaza rutas ajenas', () => {
  assert.equal(destinationForRole('/administracion/estudiantes', 'student'), '/aula');
  assert.equal(destinationForRole('/aula/cursos', 'student'), '/aula/cursos');
  assert.equal(destinationForRole('/aula/cursos', 'administrator'), '/administracion');
  assert.equal(
    destinationForRole('/administracion/estudiantes', 'staff'),
    '/administracion/estudiantes',
  );
  for (const path of [
    'https://evil.test',
    '/aula/../administracion',
    '/aula/cursos?role=administrator',
    '/aula/cursos/not-a-uuid',
    '/aula#secret',
  ])
    assert.equal(destinationForRole(path, 'student'), '/aula');
});
test('rechaza redirecciones externas, esquemas ejecutables, escapes, duplicados y bucles', () => {
  for (const value of [
    undefined,
    null,
    [],
    ['/administracion/asignaturas', 'https://evil.test'],
    'https://evil.test',
    '//evil.test',
    'javascript:alert(1)',
    '/\\evil.test',
    '/administracion/../acceso',
    '/administracion/%2e%2e/acceso',
    '/administracion?next=https://evil.test',
    '/administracion#x',
    '/acceso',
    '/activar',
    '/administracion/unknown',
    '/administracion\n',
  ]) {
    assert.equal(privateReturnPath(value), '/administracion');
  }
});
test('solo el 401 confirmado notifica; 403, fallos del servicio y respuestas abortadas no expulsan', () => {
  const previous = globalThis.window,
    target = new EventTarget();
  let events = 0;
  globalThis.window = target;
  target.addEventListener(sessionExpiredEvent, () => events++);
  try {
    for (const status of [200, 400, 403, 404, 429, 500, 503]) reportSessionResponse(status);
    const controller = new AbortController();
    controller.abort();
    reportSessionResponse(401, controller.signal);
    assert.equal(events, 0);
    reportSessionResponse(401);
    assert.equal(events, 1);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
test('la validación puede ejecutarse en servidor sin acceder a window', () => {
  assert.equal(typeof window, 'undefined');
  assert.doesNotThrow(() => reportSessionResponse(401));
});
