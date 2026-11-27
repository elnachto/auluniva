import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createHarness, password } from './support/harness.mjs';

const next = 'Una frase nueva para entrar 2027!';
const third = 'Otra frase distinta para entrar 2028!';
const sha = (value) => createHash('sha256').update(value).digest('hex');

describe('Contraseñas: cambio propio y restablecimiento de acceso', { concurrency: false }, () => {
  let h, student, other, pending, teacher;
  const account = async (kind, email, name) => {
    const path = kind === 'student' ? 'students/accounts' : 'teaching/directory';
    const created = await h.json(await h.req(path, 'POST', { name, email }), 201);
    return { ...created.account, kind, email, token: created.invitation.token };
  };
  const activate = async (person) => {
    const path = person.kind === 'student' ? 'students/activate' : 'teaching/activate';
    await h.json(await h.req(path, 'POST', { token: person.token, password }, ''), 200);
    return person;
  };
  const resetPath = (person) =>
    `${person.kind === 'student' ? 'students' : 'teaching'}/accounts/${person.id}/password-reset`;
  const issue = async (person) =>
    (await h.json(await h.req(resetPath(person), 'POST', {}), 200)).reset;
  const consume = (token, value, headers = {}) =>
    h.req(
      'identity/password-reset',
      'POST',
      { token, password: value, confirmation: value },
      '',
      headers,
    );
  const change = (cookie, currentPassword, newPassword, extra = {}) =>
    h.req(
      'identity/password',
      'POST',
      { currentPassword, newPassword, confirmation: newPassword, ...extra },
      cookie,
    );
  const alive = async (cookie) =>
    (await h.req('identity/session', 'GET', undefined, cookie)).status;
  const loginStatus = async (email, secret) =>
    (await h.req('identity/login', 'POST', { email, password: secret }, '')).status;
  const state = async () =>
    (
      await h.owner.query(
        'SELECT u.email,u.password_hash,(SELECT count(*)::int FROM auluniva.sessions s WHERE s.user_id=u.id) AS sessions,(SELECT count(*)::int FROM auluniva.password_resets p WHERE p.user_id=u.id) AS resets FROM auluniva.users u ORDER BY u.email',
      )
    ).rows;

  before(async () => {
    h = await createHarness('Passwords test');
    student = await activate(await account('student', 'ana@example.test', 'Ana Prueba'));
    other = await activate(await account('student', 'beto@example.test', 'Beto Prueba'));
    pending = await account('student', 'carla@example.test', 'Carla Pendiente');
    teacher = await activate(await account('teacher', 'lucia@example.test', 'Lucía Docente'));
  });
  beforeEach(async () => {
    await h.owner.query('DELETE FROM auluniva.auth_attempts');
  });
  after(async () => {
    await h?.close();
  });

  test('cambiar la contraseña exige sesión, origen propio, clave actual y reglas', async () => {
    const cookie = await h.login(student.email);
    const before = await state();
    assert.equal((await change('', password, next)).status, 401);
    const foreign = await h.req(
      'identity/password',
      'POST',
      { currentPassword: password, newPassword: next, confirmation: next },
      cookie,
      { Origin: 'https://evil.test' },
    );
    assert.equal(foreign.status, 403);
    const wrong = await h.json(await change(cookie, third, next), 400);
    assert.equal(wrong.errorCode, 'CURRENT_PASSWORD_INVALID');
    for (const response of [
      await change(cookie, password, 'a'.repeat(14)),
      await change(cookie, password, 'a'.repeat(129)),
      await change(cookie, password, next, { confirmation: third }),
      await change(cookie, password, next, { userId: other.userId }),
    ])
      assert.equal(response.status, 400);
    assert.deepEqual(await state(), before);
    assert.equal(await alive(cookie), 200);
  });

  test('estudiante, docente y administrador cambian su clave y cierran las demás sesiones', async () => {
    for (const email of [student.email, teacher.email, 'admin@example.test']) {
      await h.owner.query('DELETE FROM auluniva.auth_attempts');
      const current = await h.login(email);
      const second = await h.login(email);
      const bystander = await h.login(other.email);
      assert.deepEqual(await h.json(await change(current, password, next), 200), { changed: true });
      assert.equal(await alive(current), 200);
      assert.equal(await alive(second), 401);
      assert.equal(await alive(bystander), 200);
      assert.equal(await loginStatus(email, password), 401);
      assert.equal(await loginStatus(email, next), 200);
      await h.owner.query('DELETE FROM auluniva.auth_attempts');
      await h.json(await change(await h.login(email, next), next, password), 200);
      if (email === 'admin@example.test') h.admin = await h.login(email);
    }
  });

  test('solo la administración genera enlaces y solo para cuentas activas y activadas', async () => {
    const studentCookie = await h.login(other.email);
    const teacherCookie = await h.login(teacher.email);
    const before = await state();
    for (const person of [student, teacher]) {
      assert.equal((await h.req(resetPath(person), 'POST', {}, '')).status, 401);
      for (const cookie of [studentCookie, teacherCookie])
        assert.equal((await h.req(resetPath(person), 'POST', {}, cookie)).status, 403);
      const foreign = await h.req(resetPath(person), 'POST', {}, h.admin, {
        Origin: 'https://evil.test',
      });
      assert.equal(foreign.status, 403);
      assert.equal((await h.req(resetPath(person), 'POST', { userId: 'x' })).status, 400);
    }
    assert.equal((await h.req(resetPath(pending), 'POST', {})).status, 409);
    const crossed = { ...student, kind: 'teacher' };
    assert.equal((await h.req(resetPath(crossed), 'POST', {})).status, 404);
    assert.deepEqual(await state(), before);
  });

  test('el enlace dura 72 horas, se audita, es de un solo uso y revoca las sesiones', async () => {
    for (const person of [student, teacher]) {
      await h.owner.query('DELETE FROM auluniva.auth_attempts');
      const session = await h.login(person.email);
      const first = await issue(person);
      const link = await issue(person);
      assert.match(link.token, /^[A-Za-z0-9_-]{43}$/);
      assert.ok(Math.abs(Date.parse(link.expiresAt) - Date.now() - 72 * 3600_000) < 60_000);
      const audit = (
        await h.owner.query(
          'SELECT u.email AS actor,p.created_at,p.token_hash,p.consumed_at,p.revoked_at,extract(epoch FROM p.expires_at-p.created_at)/3600 AS hours FROM auluniva.password_resets p JOIN auluniva.users u ON u.id=p.created_by WHERE p.token_hash=$1',
          [sha(link.token)],
        )
      ).rows[0];
      assert.equal(audit.actor, 'admin@example.test');
      assert.equal(Number(audit.hours), 72);
      assert.ok(audit.created_at instanceof Date);
      assert.equal(audit.consumed_at, null);
      assert.equal(await alive(session), 200, 'generar el enlace no cierra sesiones');
      assert.equal((await consume(first.token, next)).status, 400);
      assert.equal((await consume(link.token, 'corta')).status, 400);
      assert.equal((await consume(link.token, next, { Origin: 'https://evil.test' })).status, 403);
      assert.deepEqual(await h.json(await consume(link.token, next), 200), { reset: true });
      assert.equal(await alive(session), 401);
      assert.equal(await loginStatus(person.email, password), 401);
      assert.equal(await loginStatus(person.email, next), 200);
      const reused = await h.json(await consume(link.token, third), 400);
      assert.equal(reused.errorCode, 'RESET_UNAVAILABLE');
      assert.equal(await loginStatus(person.email, next), 200);
      await h.owner.query('DELETE FROM auluniva.auth_attempts');
      await h.json(await consume((await issue(person)).token, password), 200);
    }
    assert.equal((await consume('x'.repeat(43), next)).status, 400);
  });

  test('un enlace caducado, o anterior a un cambio de clave, no sirve', async () => {
    const expired = await issue(student);
    await h.owner.query(
      "UPDATE auluniva.password_resets SET created_at=now()-interval '73 hours',expires_at=now()-interval '1 hour' WHERE token_hash=$1",
      [sha(expired.token)],
    );
    assert.equal((await consume(expired.token, next)).status, 400);
    const stale = await issue(student);
    const cookie = await h.login(student.email);
    await h.json(await change(cookie, password, third), 200);
    assert.equal((await consume(stale.token, next)).status, 400);
    assert.equal(await loginStatus(student.email, third), 200);
    await h.json(await change(await h.login(student.email, third), third, password), 200);
  });

  test('suspender la cuenta o desactivar el perfil docente anula los enlaces', async () => {
    const students = await h.json(await h.req('students/accounts?q=beto'), 200);
    const link = await issue(other);
    const suspended = await h.json(
      await h.req('students/accounts/' + other.id, 'PATCH', {
        active: false,
        version: students.accounts[0].version,
      }),
      200,
    );
    assert.equal((await h.req(resetPath(other), 'POST', {})).status, 409);
    assert.equal((await consume(link.token, next)).status, 400);
    await h.json(
      await h.req('students/accounts/' + other.id, 'PATCH', {
        active: true,
        version: suspended.account.version,
      }),
      200,
    );
    assert.equal((await consume(link.token, next)).status, 400, 'reactivar no lo recupera');

    const unit = (
      await h.json(
        await h.req('organization/units', 'POST', {
          name: 'Area',
          code: 'area',
          kind: 'Area',
          parentId: null,
        }),
        201,
      )
    ).unit;
    const fields = { name: 'Marta Docente', email: null, category: '' };
    const profile = (
      await h.json(await h.req('teachers', 'POST', { ...fields, unitId: unit.id }), 201)
    ).teacher;
    const invited = await h.json(
      await h.req('teaching/accounts', 'POST', {
        teacherId: profile.id,
        email: 'marta@example.test',
      }),
      201,
    );
    const marta = await activate({
      ...invited.account,
      kind: 'teacher',
      token: invited.invitation.token,
    });
    const teacherLink = await issue(marta);
    const update = (active, version) =>
      h.req('teachers/' + profile.id, 'PATCH', { ...fields, active, version });
    await h.json(await update(false, profile.version), 200);
    assert.equal((await h.req(resetPath(marta), 'POST', {})).status, 409);
    assert.equal((await consume(teacherLink.token, next)).status, 400);
    await h.json(await update(true, profile.version + 1), 200);
    assert.equal((await consume(teacherLink.token, next)).status, 400);
    const accountLink = await issue(teacher);
    const current = (await h.json(await h.req('teaching/accounts?q=lucia'), 200)).accounts[0];
    await h.json(
      await h.req('teaching/accounts/' + teacher.id, 'PATCH', {
        active: false,
        version: current.version,
      }),
      200,
    );
    assert.equal((await consume(accountLink.token, next)).status, 400);
  });

  test('ambos flujos limitan los intentos', async () => {
    const cookie = await h.login(student.email);
    await h.owner.query('DELETE FROM auluniva.auth_attempts');
    for (let attempt = 0; attempt < 10; attempt += 1)
      assert.equal((await change(cookie, third, next)).status, 400);
    assert.equal((await change(cookie, password, next)).status, 429);
    await h.owner.query('DELETE FROM auluniva.auth_attempts');
    const token = 'z'.repeat(43);
    for (let attempt = 0; attempt < 10; attempt += 1)
      assert.equal((await consume(token, next)).status, 400);
    assert.equal((await consume(token, next)).status, 429);
  });

  test('el rol de la aplicación no puede escribir claves ni borrar la auditoría', async () => {
    const privileges = (
      await h.owner.query(
        "SELECT has_column_privilege('auluniva_app','auluniva.users','password_hash','UPDATE') AS users,has_table_privilege('auluniva_app','auluniva.password_resets','DELETE') AS erase,has_column_privilege('auluniva_app','auluniva.password_resets','created_by','UPDATE') AS actor,has_column_privilege('auluniva_app','auluniva.password_resets','consumed_at','UPDATE') AS consumed",
      )
    ).rows[0];
    assert.deepEqual(privileges, { users: false, erase: false, actor: false, consumed: false });
  });
});
