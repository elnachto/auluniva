import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shellSessionState } from '../src/lib/shell-session.ts';

test('access routes never show checking or redirect', () => {
  assert.deepEqual(
    shellSessionState({
      access: true,
      pathname: '/acceso',
      loading: true,
      role: null,
      hasSession: false,
      hasError: false,
    }),
    { checking: false, redirectTo: null },
  );
});

test('checking is true only during initial load without a session', () => {
  assert.deepEqual(
    shellSessionState({
      access: false,
      pathname: '/aula',
      loading: true,
      role: null,
      hasSession: false,
      hasError: false,
    }),
    { checking: true, redirectTo: null },
  );
  assert.deepEqual(
    shellSessionState({
      access: false,
      pathname: '/aula',
      loading: true,
      role: 'student',
      hasSession: true,
      hasError: false,
    }),
    { checking: false, redirectTo: null },
  );
});

test('role redirects keep students in /aula and staff/admin in /administracion', () => {
  assert.deepEqual(
    shellSessionState({
      access: false,
      pathname: '/administracion/cursos',
      loading: false,
      role: 'student',
      hasSession: true,
      hasError: false,
    }),
    { checking: false, redirectTo: '/aula' },
  );
  assert.deepEqual(
    shellSessionState({
      access: false,
      pathname: '/aula/cursos',
      loading: false,
      role: 'administrator',
      hasSession: true,
      hasError: false,
    }),
    { checking: false, redirectTo: '/administracion' },
  );
});

test('missing session after load redirects to login with next path', () => {
  assert.deepEqual(
    shellSessionState({
      access: false,
      pathname: '/aula/cursos',
      loading: false,
      role: null,
      hasSession: false,
      hasError: false,
    }),
    { checking: false, redirectTo: '/acceso?returnTo=%2Faula%2Fcursos' },
  );
});
