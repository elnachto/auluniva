import assert from 'node:assert/strict';
import test from 'node:test';
import { courseGradebookHref, courseManagementAccess } from '../src/lib/course-management.ts';

const course = {
  permissions: ['course:read', 'course:update', 'course:structure', 'submission:review'],
};
test('cada sección de gestión conserva el permiso que ya exigía su acción', () => {
  assert.deepEqual(
    courseManagementAccess(
      { role: 'administrator', permissions: ['student:manage', 'teaching:manage'] },
      course,
    ),
    {
      enabled: true,
      students: true,
      teachers: true,
      presentation: true,
      layout: true,
      grades: true,
    },
  );
  assert.deepEqual(
    courseManagementAccess({ role: 'staff', permissions: [] }, { permissions: ['course:read'] }),
    {
      enabled: true,
      students: false,
      teachers: false,
      presentation: false,
      layout: false,
      grades: false,
    },
  );
  const reviewer = courseManagementAccess(
    { role: 'staff', permissions: [] },
    { permissions: ['course:read', 'submission:review'] },
  );
  assert.equal(reviewer.grades, true);
  assert.equal(reviewer.students, false);
  assert.equal(reviewer.teachers, false);
  assert.equal(reviewer.presentation, false);
});
test('estudiantes y cuentas sin acceso al curso no reciben gestión aunque tengan permisos globales', () => {
  for (const [session, value] of [
    [{ role: 'student', permissions: ['student:manage', 'teaching:manage'] }, course],
    [{ role: 'staff', permissions: ['student:manage', 'teaching:manage'] }, { permissions: [] }],
  ]) {
    assert.ok(Object.values(courseManagementAccess(session, value)).every((allowed) => !allowed));
  }
});
test('el enlace usa la ruta del libro por curso sin permitir que el identificador altere la navegación', () => {
  assert.equal(
    courseGradebookHref('12345678-1234-4234-8234-123456789abc'),
    '/administracion/cursos/12345678-1234-4234-8234-123456789abc/calificaciones',
  );
  assert.equal(
    courseGradebookHref('../otro?admin=true'),
    '/administracion/cursos/..%2Fotro%3Fadmin%3Dtrue/calificaciones',
  );
});
