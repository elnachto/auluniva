import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';
import { GRADE_SOURCE } from '../dist/contracts/grade-source.js';
import { AGENDA_SOURCE } from '../dist/contracts/agenda-source.js';
describe('Respuestas escritas privadas y recepción por curso', { concurrency: false }, () => {
  const databaseName = 'auluniva_test_' + randomBytes(6).toString('hex'),
    password = 'Respuestas privadas para aprender 2026!',
    webOrigin = 'http://127.0.0.1:3000',
    setupKey = randomBytes(32).toString('base64url');
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    created = false,
    admin,
    alice,
    bob,
    teacher,
    teacherAccount,
    grant,
    institution,
    course,
    otherCourse,
    foreignCourse,
    unit,
    task,
    saved,
    received;
  const req = (path, method = 'GET', body, cookie = admin, extra = {}) =>
    fetch(origin + '/api/v1/' + path, {
      method,
      signal: AbortSignal.timeout(12000),
      headers: {
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        'Content-Type': 'application/json',
        Cookie: cookie ?? '',
        ...extra,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const json = async (r, status = 200) => {
    assert.equal(r.status, status, await r.clone().text());
    return r.json();
  };
  const login = async (email) => {
    const r = await req('identity/login', 'POST', { email, password }, '');
    await json(r);
    return r.headers.get('set-cookie').split(';')[0];
  };
  const base = (c = course, a = task) => `courses/${c.id}/assignments/${a.id}`;
  const version = (s = saved, a = task) => ({
    version: s?.version ?? 0,
    assignmentVersion: a.version,
  });
  const start = async () => {
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  };
  const editTask = async (patch = {}) => {
    task = (
      await json(
        await req(`courses/${course.id}/assignments/${task.id}`, 'PATCH', {
          title: task.title,
          instructions: task.instructions,
          dueDate: task.dueDate,
          state: task.state,
          unitId: task.unit?.id ?? null,
          version: task.version,
          ...patch,
        }),
      )
    ).assignment;
  };
  const changeGrant = async (capabilities) => {
    grant = (
      await json(
        await req('teaching/grants/' + grant.id, 'PATCH', {
          active: true,
          version: grant.version,
          capabilities,
        }),
      )
    ).grant;
  };
  before(async () => {
    const ou = new URL(parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL),
      ru = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ou.href });
    await maintenance.connect();
    assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ou.pathname, '/' + databaseName);
    await maintenance.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    ou.pathname = ru.pathname = '/' + databaseName;
    await migrate(ou.href);
    owner = new Client({ connectionString: ou.href });
    runtime = new Client({ connectionString: ru.href });
    await owner.connect();
    await runtime.connect();
    Object.assign(process.env, {
      DATABASE_URL: ru.href,
      SETUP_TOKEN: setupKey,
      WEB_ORIGIN: webOrigin,
      NODE_ENV: 'test',
    });
    await start();
    await json(
      await req(
        'installation/institution',
        'POST',
        { name: 'Written response tests', code: 'responses' },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    await json(
      await req(
        'identity/administrator',
        'POST',
        { name: 'Admin', email: 'admin@example.test', password },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    admin = await login('admin@example.test');
    institution = (await json(await req('identity/session'))).institution.id;
    course = (
      await json(
        await req('courses', 'POST', { name: 'Shared course', code: 'shared', description: '' }),
        201,
      )
    ).course;
    otherCourse = (
      await json(
        await req('courses', 'POST', { name: 'Other course', code: 'other', description: '' }),
        201,
      )
    ).course;
    const foreign = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','responses-foreign') RETURNING id",
      )
    ).rows[0].id;
    foreignCourse = {
      id: (
        await owner.query(
          "INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,'Private foreign','foreign') RETURNING id",
          [foreign],
        )
      ).rows[0].id,
    };
    for (const name of ['Alice', 'Bob']) {
      const account = await json(
        await req('students/accounts', 'POST', {
          name,
          email: name.toLowerCase() + '@example.test',
        }),
        201,
      );
      await json(
        await req('students/activate', 'POST', { token: account.invitation.token, password }, ''),
      );
      const enrollment = (
        await json(
          await req('students/enrollments', 'POST', {
            accountId: account.account.id,
            courseId: course.id,
          }),
          201,
        )
      ).enrollment;
      const value = {
        cookie: await login(name.toLowerCase() + '@example.test'),
        account: account.account,
        enrollment,
      };
      if (name === 'Alice') alice = value;
      else bob = value;
    }
    const org = (
      await json(
        await req('organization/units', 'POST', {
          name: 'Teaching team',
          code: 'team',
          kind: 'Area',
        }),
        201,
      )
    ).unit;
    const t = (
      await json(
        await req('teachers', 'POST', { name: 'Tutor', unitId: org.id, email: null, category: '' }),
        201,
      )
    ).teacher;
    const invitation = await json(
      await req('teaching/accounts', 'POST', { teacherId: t.id, email: 'tutor@example.test' }),
      201,
    );
    teacherAccount = invitation.account;
    await json(
      await req('teaching/activate', 'POST', { token: invitation.invitation.token, password }, ''),
    );
    teacher = await login('tutor@example.test');
    grant = (
      await json(
        await req('teaching/grants', 'POST', {
          accountId: teacherAccount.id,
          courseId: course.id,
          capabilities: ['course:read', 'assignment:manage'],
        }),
        201,
      )
    ).grant;
    await json(
      await req('teaching/grants', 'POST', {
        accountId: teacherAccount.id,
        courseId: otherCourse.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    unit = (
      await json(
        await req(`courses/${course.id}/units`, 'POST', {
          title: 'Published unit',
          content: 'Read carefully.',
          state: 'published',
        }),
        201,
      )
    ).unit;
    task = (
      await json(
        await req(`courses/${course.id}/assignments`, 'POST', {
          title: 'Explain your observation',
          instructions: 'Describe visible evidence. <script>literal()</script>',
          dueDate: '2000-01-01',
          state: 'published',
          unitId: unit.id,
        }),
        201,
      )
    ).assignment;
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  test('permiso propio de estudiante y revisión independiente; CSRF y campos de autoridad rechazados', async () => {
    assert.equal((await req(base() + '/my-response', 'GET', undefined, '')).status, 401);
    for (const cookie of [admin, teacher])
      assert.equal((await req(base() + '/my-response', 'GET', undefined, cookie)).status, 403);
    assert.equal(
      (await req(base() + '/received-responses', 'GET', undefined, alice.cookie)).status,
      403,
    );
    assert.equal(
      (await req(base() + '/received-responses', 'GET', undefined, teacher)).status,
      403,
    );
    assert.ok(!grant.capabilities.includes('submission:review'));
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (
          await req(
            base() + '/my-response/draft',
            'POST',
            { ...version(null), body: 'test' },
            alice.cookie,
            headers,
          )
        ).status,
        403,
      );
    for (const patch of [
      { userId: bob.account.id },
      { accountId: bob.account.id },
      { state: 'submitted' },
      { submittedAt: new Date().toISOString() },
      { grade: 100 },
      { body: 'x'.repeat(8001) },
      { body: 'bad\u0000' },
      { version: -1 },
      { assignmentVersion: 0 },
    ])
      assert.equal(
        (
          await req(
            base() + '/my-response/draft',
            'POST',
            { ...version(null), body: 'test', ...patch },
            alice.cookie,
          )
        ).status,
        400,
      );
    assert.equal(
      (
        await req(
          base() + '/my-response?accountId=' + bob.account.id,
          'GET',
          undefined,
          alice.cookie,
        )
      ).status,
      400,
    );
    await changeGrant(['course:read', 'submission:review']);
    assert.ok(
      (
        await json(await req('courses/' + course.id, 'GET', undefined, teacher))
      ).course.permissions.includes('submission:review'),
    );
    assert.equal(
      (
        await req(
          `courses/${course.id}/assignments`,
          'POST',
          { title: 'Denied', instructions: 'No', dueDate: null, state: 'published' },
          teacher,
        )
      ).status,
      403,
    );
  });
  test('borrador persiste texto literal y solo lo ve su autor; no aparece en recepción', async () => {
    const initial = await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie));
    assert.equal(initial.policy, 'open');
    assert.equal(initial.submission, null);
    const body = 'Mi respuesta 世界 مرحبا\n<script>solo texto</script>';
    saved = (
      await json(
        await req(base() + '/my-response/draft', 'POST', { ...version(null), body }, alice.cookie),
        201,
      )
    ).submission;
    assert.equal(saved.body, body);
    assert.equal(saved.state, 'draft');
    assert.equal(saved.submittedAt, null);
    assert.equal(
      (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie))).submission
        .id,
      saved.id,
    );
    assert.equal(
      (await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie))).submission,
      null,
    );
    assert.deepEqual(
      (await json(await req(base() + '/received-responses', 'GET', undefined, teacher)))
        .submissions,
      [],
    );
    const event = (
      await owner.query('SELECT changes FROM auluniva.submission_events WHERE submission_id=$1', [
        saved.id,
      ])
    ).rows[0];
    assert.doesNotMatch(JSON.stringify(event), /Mi respuesta|script|email|password/);
  });
  test('curso/institución y publicación de tarea y unidad se revalidan en cada ruta propia', async () => {
    for (const c of [otherCourse, foreignCourse, { id: randomUUID() }])
      assert.equal(
        (await req(base(c) + '/my-response', 'GET', undefined, alice.cookie)).status,
        404,
      );
    assert.equal(
      (await req(base(otherCourse) + '/received-responses', 'GET', undefined, teacher)).status,
      404,
    );
    await editTask({ state: 'draft' });
    assert.equal((await req(base() + '/my-response', 'GET', undefined, alice.cookie)).status, 404);
    assert.equal(
      (await req(base() + '/my-response/send', 'POST', version(), alice.cookie)).status,
      404,
    );
    await editTask({ state: 'published' });
    unit = (
      await json(
        await req(`courses/${course.id}/units/${unit.id}`, 'PATCH', {
          title: unit.title,
          content: unit.content,
          state: 'draft',
          version: unit.version,
        }),
      )
    ).unit;
    assert.equal((await req(base() + '/my-response', 'GET', undefined, alice.cookie)).status, 404);
    unit = (
      await json(
        await req(`courses/${course.id}/units/${unit.id}`, 'PATCH', {
          title: unit.title,
          content: unit.content,
          state: 'published',
          version: unit.version,
        }),
      )
    ).unit;
  });
  test('dos guardados concurrentes no sobrescriben; instrucciones nuevas exigen revisar y guardar', async () => {
    saved = (
      await json(
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(), body: saved.body },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    const inputs = { ...version(), body: 'Respuesta final por revisar' };
    const results = await Promise.all([
      req(base() + '/my-response/draft', 'POST', inputs, alice.cookie),
      req(base() + '/my-response/draft', 'POST', { ...inputs, body: 'Otra pestaña' }, alice.cookie),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    saved = (await results.find((r) => r.status === 201).json()).submission;
    await editTask({ instructions: 'New instructions, explicitly revised.' });
    assert.equal(
      (
        await req(
          base() + '/my-response/send',
          'POST',
          { version: saved.version, assignmentVersion: saved.assignment.version },
          alice.cookie,
        )
      ).status,
      409,
    );
    assert.equal(
      (await req(base() + '/my-response/send', 'POST', version(), alice.cookie)).status,
      409,
    );
    saved = (
      await json(
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(), body: 'Respuesta revisada' },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    assert.equal(saved.assignment.instructions, task.instructions);
  });
  test('envío final atómico e idempotente: fecha del servidor, snapshot e inmutabilidad', async () => {
    const input = version(),
      before = (await owner.query('SELECT clock_timestamp() AS t')).rows[0].t.getTime();
    const results = await Promise.all([
      req(base() + '/my-response/send', 'POST', input, alice.cookie),
      req(base() + '/my-response/send', 'POST', input, alice.cookie),
    ]);
    received = (await json(results[0], 201)).submission;
    const duplicate = (await json(results[1], 201)).submission;
    const after = (await owner.query('SELECT clock_timestamp() AS t')).rows[0].t.getTime();
    assert.deepEqual(received, duplicate);
    assert.equal(received.state, 'submitted');
    assert.ok(
      Date.parse(received.submittedAt) >= before && Date.parse(received.submittedAt) <= after,
    );
    assert.equal(received.assignment.dueDate, '2000-01-01');
    assert.ok(!('late' in received));
    assert.equal(
      (
        await owner.query(
          "SELECT count(*)::int AS n FROM auluniva.submission_events WHERE submission_id=$1 AND action='response.submitted'",
          [received.id],
        )
      ).rows[0].n,
      1,
    );
    assert.equal(
      (
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(received), body: 'Change received' },
          alice.cookie,
        )
      ).status,
      409,
    );
    await assert.rejects(
      runtime.query("UPDATE auluniva.assignment_submissions SET body='changed' WHERE id=$1", [
        received.id,
      ]),
      { code: '23514' },
    );
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.assignment_submissions WHERE id=$1', [received.id]),
      { code: '42501' },
    );
    await assert.rejects(runtime.query('SELECT * FROM auluniva.submission_events'), {
      code: '42501',
    });
    await assert.rejects(
      runtime.query('UPDATE auluniva.assignment_submissions SET account_id=$1 WHERE id=$2', [
        bob.account.id,
        received.id,
      ]),
      { code: '42501' },
    );
    await editTask({ instructions: 'Instructions edited after receipt.' });
    const reread = (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.equal(reread.assignment.instructions, received.assignment.instructions);
    const page = await json(await req(base() + '/received-responses', 'GET', undefined, teacher));
    assert.equal(page.submissions.length, 1);
    assert.equal(page.submissions[0].studentName, 'Alice');
    assert.equal(page.submissions[0].body, 'Respuesta revisada');
    assert.ok(!('email' in page.submissions[0]));
  });
  test('sin borrador o respuesta vacía no se envía; rollback de respuesta y evento', async () => {
    assert.equal(
      (await req(base() + '/my-response/send', 'POST', version(null), bob.cookie)).status,
      409,
    );
    const draft = (
      await json(
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(null), body: '\n\t ' },
          bob.cookie,
        ),
        201,
      )
    ).submission;
    assert.equal(
      (await req(base() + '/my-response/send', 'POST', version(draft), bob.cookie)).status,
      409,
    );
    await owner.query('REVOKE INSERT ON auluniva.submission_events FROM auluniva_app');
    try {
      assert.equal(
        (
          await req(
            base() + '/my-response/draft',
            'POST',
            { ...version(draft), body: 'Must roll back' },
            bob.cookie,
          )
        ).status,
        503,
      );
      assert.equal(
        (
          await owner.query('SELECT body FROM auluniva.assignment_submissions WHERE id=$1', [
            draft.id,
          ])
        ).rows[0].body,
        draft.body,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.submission_events TO auluniva_app');
    }
    const ready = (
      await json(
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(draft), body: 'Ready to submit' },
          bob.cookie,
        ),
        201,
      )
    ).submission;
    await owner.query('REVOKE INSERT ON auluniva.submission_events FROM auluniva_app');
    try {
      assert.equal(
        (await req(base() + '/my-response/send', 'POST', version(ready), bob.cookie)).status,
        503,
      );
      assert.equal(
        (
          await owner.query('SELECT state FROM auluniva.assignment_submissions WHERE id=$1', [
            ready.id,
          ])
        ).rows[0].state,
        'draft',
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.submission_events TO auluniva_app');
    }
  });
  test('revocación de matrícula durante espera impide escribir; servicio directo tampoco suplanta', async () => {
    const d = (await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie)))
      .submission;
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = req(
      base() + '/my-response/draft',
      'POST',
      { ...version(d), body: 'Must not save' },
      bob.cookie,
    );
    try {
      let waiting = false;
      for (let n = 0; n < 80; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks l JOIN pg_stat_activity a ON a.pid=l.pid WHERE a.datname=current_database() AND l.locktype='advisory' AND NOT l.granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 15));
      }
      assert.ok(waiting);
      await owner.query('UPDATE auluniva.course_enrollments SET active=false WHERE id=$1', [
        bob.enrollment.id,
      ]);
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    assert.equal((await pending).status, 404);
    assert.equal(
      (await owner.query('SELECT body FROM auluniva.assignment_submissions WHERE id=$1', [d.id]))
        .rows[0].body,
      d.body,
    );
    const { SubmissionsService } =
      await import('../dist/modules/assignments/submissions.service.js');
    const service = app.get(SubmissionsService);
    await assert.rejects(
      service.save(teacher.split('=')[1], course.id, task.id, {
        ...version(null),
        body: 'Impersonation',
      }),
      (e) => e.getStatus() === 403,
    );
    await changeGrant(['course:read', 'assignment:manage']);
    await assert.rejects(
      service.received(teacher.split('=')[1], course.id, task.id, null),
      (e) => e.getStatus() === 403,
    );
    await changeGrant(['course:read', 'submission:review']);
  });
  test('recepción paginada filtra borradores y curso antes de resolver el cursor', async () => {
    for (let n = 0; n < 22; n++) {
      const user = (
        await owner.query(
          'INSERT INTO auluniva.users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id',
          ['Page ' + n, 'page-' + n + '@example.test', 'unused'],
        )
      ).rows[0].id;
      await owner.query(
        "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'student',NULL)",
        [institution, user],
      );
      const a = (
        await owner.query(
          'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
          [institution, user],
        )
      ).rows[0].id;
      await owner.query(
        'INSERT INTO auluniva.course_enrollments(institution_id,account_id,course_id) VALUES($1,$2,$3)',
        [institution, a, course.id],
      );
      await owner.query(
        "INSERT INTO auluniva.assignment_submissions(institution_id,course_id,assignment_id,account_id,user_id,body,state,assignment_version,snapshot_title,snapshot_instructions,submitted_at) VALUES($1,$2,$3,$4,$5,'Received text','submitted',1,'Original','Original instructions',now())",
        [institution, course.id, task.id, a, user],
      );
    }
    const p = await json(await req(base() + '/received-responses', 'GET', undefined, teacher));
    assert.equal(p.submissions.length, 20);
    assert.ok(p.nextCursor);
    const q = await json(
      await req(base() + '/received-responses?after=' + p.nextCursor, 'GET', undefined, teacher),
    );
    assert.equal(q.submissions.length, 3);
    assert.equal(new Set([...p.submissions, ...q.submissions].map((s) => s.id)).size, 23);
    const bobDraft = (
      await owner.query('SELECT id FROM auluniva.assignment_submissions WHERE account_id=$1', [
        bob.account.id,
      ])
    ).rows[0].id;
    assert.deepEqual(
      (
        await json(
          await req(base() + '/received-responses?after=' + bobDraft, 'GET', undefined, teacher),
        )
      ).submissions,
      [],
    );
    assert.equal(
      (await req(base() + '/received-responses?after=bad', 'GET', undefined, teacher)).status,
      400,
    );
  });
  test('revocar revisión mientras una lectura espera retira datos antes de consultar', async () => {
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = req(base() + '/received-responses', 'GET', undefined, teacher);
    try {
      let waiting = false;
      for (let n = 0; n < 80; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks l JOIN pg_stat_activity a ON a.pid=l.pid WHERE a.datname=current_database() AND l.locktype='advisory' AND NOT l.granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 15));
      }
      assert.ok(waiting);
      await owner.query(
        "UPDATE auluniva.teaching_grants SET capabilities=ARRAY['course:read'],version=version+1 WHERE id=$1",
        [grant.id],
      );
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    assert.equal((await pending).status, 403);
    grant.version++;
    await changeGrant(['course:read', 'submission:review']);
  });
  test('relaciones de respuesta y evidencia no admiten cursos o contextos ajenos', async () => {
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.assignment_submissions(institution_id,course_id,assignment_id,account_id,user_id,body,state,assignment_version,snapshot_title,snapshot_instructions) VALUES($1,$2,$3,$4,$5,'No','draft',1,'Foreign','Foreign')",
        [institution, foreignCourse.id, task.id, alice.account.id, alice.account.userId],
      ),
      { code: '23503' },
    );
    const studentUser = (
      await owner.query('SELECT user_id FROM auluniva.student_accounts WHERE id=$1', [
        alice.account.id,
      ])
    ).rows[0].user_id;
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.submission_events(institution_id,course_id,assignment_id,submission_id,actor_user_id,action,changes) VALUES($1,$2,$3,$4,$5,'response.submitted','{}')",
        [institution, otherCourse.id, task.id, received.id, studentUser],
      ),
      { code: '23503' },
    );
  });
  let publishedFeedback;
  const feedbackPath = (submissionId = received.id, c = course, a = task) =>
    base(c, a) + '/received-responses/' + submissionId + '/feedback';
  test('devolución requiere concesión propia y consultar entregas; no se añade a grants previos', async () => {
    assert.equal((await req(feedbackPath(), 'POST', { body: 'Denied' }, teacher)).status, 403);
    assert.equal((await req(feedbackPath(), 'POST', { body: 'Denied' }, alice.cookie)).status, 403);
    assert.equal((await req(feedbackPath(), 'POST', { body: 'Denied' }, '')).status, 401);
    assert.ok(
      !(
        await json(await req('courses/' + course.id, 'GET', undefined, teacher))
      ).course.permissions.includes('submission:feedback'),
    );
    const invalid = await req('teaching/grants/' + grant.id, 'PATCH', {
      active: true,
      version: grant.version,
      capabilities: ['course:read', 'submission:feedback'],
    });
    assert.equal(invalid.status, 400);
    await assert.rejects(
      owner.query(
        "UPDATE auluniva.teaching_grants SET capabilities=ARRAY['course:read','submission:feedback'] WHERE id=$1",
        [grant.id],
      ),
      { code: '23514' },
    );
    await changeGrant(['course:read', 'submission:review', 'submission:feedback']);
    assert.ok(
      (
        await json(await req('courses/' + course.id, 'GET', undefined, teacher))
      ).course.permissions.includes('submission:feedback'),
    );
  });
  test('devolución rechaza campos de autoridad, texto inválido, CSRF y entregas fuera de contexto o borrador', async () => {
    for (const patch of [
      { body: '' },
      { body: '   ' },
      { body: 'x'.repeat(4001) },
      { body: 'bad\u0000' },
      { authorId: randomUUID() },
      { createdAt: new Date().toISOString() },
      { grade: 100 },
      { state: 'draft' },
    ])
      assert.equal(
        (await req(feedbackPath(), 'POST', { body: 'Valid', ...patch }, teacher)).status,
        400,
      );
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (await req(feedbackPath(), 'POST', { body: 'Valid' }, teacher, headers)).status,
        403,
      );
    assert.equal(
      (await req(feedbackPath() + '?author=me', 'POST', { body: 'No' }, teacher)).status,
      400,
    );
    assert.equal(
      (await req(feedbackPath(randomUUID()), 'POST', { body: 'No' }, teacher)).status,
      404,
    );
    const draft = (
      await owner.query('SELECT id FROM auluniva.assignment_submissions WHERE account_id=$1', [
        bob.account.id,
      ])
    ).rows[0].id;
    assert.equal((await req(feedbackPath(draft), 'POST', { body: 'No' }, teacher)).status, 404);
    const author = (
      await owner.query('SELECT user_id FROM auluniva.teaching_accounts WHERE id=$1', [
        teacherAccount.id,
      ])
    ).rows[0].user_id;
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.submission_feedback(institution_id,course_id,assignment_id,submission_id,author_user_id,body) VALUES($1,$2,$3,$4,$5,'Draft forbidden')",
        [institution, course.id, task.id, draft, author],
      ),
      { code: '23514' },
    );
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.submission_feedback(institution_id,course_id,assignment_id,submission_id,author_user_id,body) VALUES($1,$2,$3,$4,$5,'Foreign context')",
        [institution, otherCourse.id, task.id, received.id, author],
      ),
      { code: '23514' },
    );
    await assert.rejects(
      owner.query(
        "INSERT INTO auluniva.submission_feedback(institution_id,course_id,assignment_id,submission_id,author_user_id,body) VALUES($1,$2,$3,$4,$5,'Foreign author')",
        [institution, course.id, task.id, received.id, randomUUID()],
      ),
      { code: '23503' },
    );

    for (const c of [otherCourse, foreignCourse])
      assert.equal(
        (await req(feedbackPath(received.id, c), 'POST', { body: 'No' }, admin)).status,
        404,
      );
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.submission_feedback')).rows[0].n,
      0,
    );
  });
  test('fallo del evento revierte devolución sin tocar respuesta final', async () => {
    await owner.query('REVOKE INSERT ON auluniva.submission_events FROM auluniva_app');
    try {
      assert.equal(
        (await req(feedbackPath(), 'POST', { body: 'Should roll back' }, teacher)).status,
        503,
      );
      assert.equal(
        (await owner.query('SELECT count(*)::int AS n FROM auluniva.submission_feedback')).rows[0]
          .n,
        0,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.submission_events TO auluniva_app');
    }
    assert.equal(
      (
        await owner.query('SELECT body FROM auluniva.assignment_submissions WHERE id=$1', [
          received.id,
        ])
      ).rows[0].body,
      received.body,
    );
  });
  test('publicación concurrente conserva una devolución, autor del servidor, fecha y reintento idempotente', async () => {
    const before = (await owner.query('SELECT clock_timestamp() AS now')).rows[0].now;
    const bodies = [
      'Relaciona evidencia con tu conclusión. <script>literal</script> 世界',
      'Compara otra perspectiva.',
    ];
    const responses = await Promise.all(
      bodies.map((body) => req(feedbackPath(), 'POST', { body }, teacher)),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    publishedFeedback = (await (await responses.find((r) => r.status === 201)).json()).feedback;
    const after = (await owner.query('SELECT clock_timestamp() AS now')).rows[0].now;
    assert.ok(
      new Date(publishedFeedback.createdAt) >= before &&
        new Date(publishedFeedback.createdAt) <= after,
    );
    assert.equal(publishedFeedback.authorName, 'Tutor');
    assert.ok(bodies.includes(publishedFeedback.body));
    assert.ok(!('email' in publishedFeedback));
    const repeated = (
      await json(await req(feedbackPath(), 'POST', { body: publishedFeedback.body }, teacher), 201)
    ).feedback;
    assert.deepEqual(repeated, publishedFeedback);
    assert.equal(
      (await req(feedbackPath(), 'POST', { body: publishedFeedback.body }, admin)).status,
      409,
    );
    assert.equal((await req(feedbackPath(), 'POST', { body: 'Replacement' }, teacher)).status, 409);
    const events = (
      await owner.query(
        "SELECT changes FROM auluniva.submission_events WHERE submission_id=$1 AND action='feedback.published'",
        [received.id],
      )
    ).rows;
    assert.equal(events.length, 1);
    assert.equal(events[0].changes.feedbackId, publishedFeedback.id);
    assert.doesNotMatch(JSON.stringify(events), /Relaciona|Compara|script|email/);
    assert.equal(
      (
        await owner.query('SELECT body,version FROM auluniva.assignment_submissions WHERE id=$1', [
          received.id,
        ])
      ).rows[0].version,
      received.version,
    );
    await assert.rejects(
      runtime.query("UPDATE auluniva.submission_feedback SET body='Changed' WHERE id=$1", [
        publishedFeedback.id,
      ]),
      { code: '42501' },
    );
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.submission_feedback WHERE id=$1', [publishedFeedback.id]),
      { code: '42501' },
    );
  });
  test('autor estudiante recibe solo su devolución y la consulta docente mantiene contexto sin correo', async () => {
    const own = (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.deepEqual(own.feedback, publishedFeedback);
    assert.equal(own.body, received.body);
    assert.equal(own.submittedAt, received.submittedAt);
    await owner.query('UPDATE auluniva.course_enrollments SET active=true WHERE id=$1', [
      bob.enrollment.id,
    ]);
    assert.equal(
      (await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie))).submission
        .feedback,
      null,
    );
    const all = [];
    let cursor = null;
    do {
      const p = await json(
        await req(
          base() + '/received-responses' + (cursor ? '?after=' + cursor : ''),
          'GET',
          undefined,
          teacher,
        ),
      );
      all.push(...p.submissions);
      cursor = p.nextCursor;
    } while (cursor);
    assert.deepEqual(all.find((s) => s.id === received.id).feedback, publishedFeedback);
    assert.equal(all.filter((s) => s.feedback !== null).length, 1);
    assert.ok(all.every((s) => !('email' in s)));
    assert.equal(
      (await req(base() + '/received-responses', 'GET', undefined, alice.cookie)).status,
      403,
    );
    await editTask({ state: 'archived' });
    assert.equal((await req(base() + '/my-response', 'GET', undefined, alice.cookie)).status, 404);
    assert.equal(
      (await req(feedbackPath(), 'POST', { body: publishedFeedback.body }, teacher)).status,
      201,
    );
    await editTask({ state: 'published' });
  });
  test('revocar publicación mientras espera impide escribir incluso por servicio directo', async () => {
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = req(feedbackPath(), 'POST', { body: publishedFeedback.body }, teacher);
    try {
      let waiting = false;
      for (let n = 0; n < 80; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks l JOIN pg_stat_activity a ON a.pid=l.pid WHERE a.datname=current_database() AND l.locktype='advisory' AND NOT l.granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 15));
      }
      assert.ok(waiting);
      await owner.query(
        "UPDATE auluniva.teaching_grants SET capabilities=ARRAY['course:read','submission:review'],version=version+1 WHERE id=$1",
        [grant.id],
      );
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    assert.equal((await pending).status, 403);
    grant.version++;
    const { SubmissionsService } =
      await import('../dist/modules/assignments/submissions.service.js');
    await assert.rejects(
      app
        .get(SubmissionsService)
        .publishFeedback(teacher.split('=')[1], course.id, task.id, received.id, {
          body: 'Denied',
        }),
      (e) => e.getStatus() === 403,
    );
    assert.deepEqual(
      (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie))).submission
        .feedback,
      publishedFeedback,
    );
  });
  let bobReady;
  test('recepción inicia abierta, exige booleano y solo gestores de tareas pueden cambiarla', async () => {
    assert.equal(task.acceptingResponses, true);
    const body = {
      title: task.title,
      instructions: task.instructions,
      dueDate: task.dueDate,
      state: task.state,
      unitId: task.unit?.id ?? null,
      version: task.version,
    };
    for (const value of [null, 'false', 0, {}, []])
      assert.equal(
        (await req(base(), 'PATCH', { ...body, acceptingResponses: value })).status,
        400,
      );
    for (const cookie of [alice.cookie, teacher])
      assert.equal(
        (await req(base(), 'PATCH', { ...body, acceptingResponses: false }, cookie)).status,
        403,
      );
    const d = (await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie)))
      .submission;
    bobReady = (
      await json(
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(d), body: 'Borrador conservado al cerrar' },
          bob.cookie,
        ),
        201,
      )
    ).submission;
  });
  test('cerrar conserva borrador, recibo y devolución; bloquea guardado/envío pero admite reintento del recibo', async () => {
    const countBefore = (
      await owner.query('SELECT count(*)::int AS n FROM auluniva.submission_events')
    ).rows[0].n;
    await editTask({ acceptingResponses: false });
    assert.equal(task.acceptingResponses, false);
    const draft = await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie));
    assert.equal(draft.policy, 'closed');
    assert.equal(draft.submission.body, bobReady.body);
    assert.equal(draft.submission.version, bobReady.version);
    for (const v of [
      version(bobReady),
      { ...version(bobReady), assignmentVersion: task.version - 1 },
    ]) {
      for (const action of ['draft', 'send']) {
        const r = await req(
          base() + '/my-response/' + action,
          'POST',
          { ...v, ...(action === 'draft' ? { body: 'Must not save' } : {}) },
          bob.cookie,
        );
        assert.equal(r.status, 409);
        assert.equal((await r.json()).errorCode, 'SUBMISSIONS_CLOSED');
      }
    }
    const final = await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie));
    assert.equal(final.policy, 'closed');
    assert.equal(final.submission.submittedAt, received.submittedAt);
    assert.deepEqual(final.submission.feedback, publishedFeedback);
    const retry = await json(
      await req(
        base() + '/my-response/send',
        'POST',
        { version: received.version - 1, assignmentVersion: received.assignment.version },
        alice.cookie,
      ),
      201,
    );
    assert.equal(retry.submission.id, received.id);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.submission_events')).rows[0].n,
      countBefore,
    );
    assert.equal(
      (await req(base() + '/received-responses', 'GET', undefined, teacher)).status,
      200,
    );
    // Older editors must preserve a closed reception when omitting the new field.
    await editTask();
    assert.equal(task.acceptingResponses, false);
    const latestEvent = (
      await owner.query(
        "SELECT changes FROM auluniva.assignment_events WHERE assignment_id=$1 AND changes->'after'->>'acceptingResponses'='false' ORDER BY occurred_at DESC LIMIT 1",
        [task.id],
      )
    ).rows[0];
    assert.ok(latestEvent);
  });
  test('tarea creada cerrada no crea respuestas; reabrir exige guardar con la versión actual', async () => {
    const closed = (
      await json(
        await req(`courses/${course.id}/assignments`, 'POST', {
          title: 'Closed assignment',
          instructions: 'Read only for now.',
          dueDate: null,
          state: 'published',
          acceptingResponses: false,
        }),
        201,
      )
    ).assignment;
    const path = base(course, closed),
      initial = await json(await req(path + '/my-response', 'GET', undefined, bob.cookie));
    assert.equal(initial.policy, 'closed');
    assert.equal(initial.submission, null);
    assert.equal(
      (
        await req(
          path + '/my-response/draft',
          'POST',
          { version: 0, assignmentVersion: closed.version, body: 'Denied' },
          bob.cookie,
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.assignment_submissions WHERE assignment_id=$1',
          [closed.id],
        )
      ).rows[0].n,
      0,
    );
    await editTask({ acceptingResponses: true });
    assert.equal(task.acceptingResponses, true);
    const r = await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie));
    assert.equal(r.policy, 'open');
    assert.equal(r.submission.body, bobReady.body);
    assert.equal(
      (await req(base() + '/my-response/send', 'POST', version(bobReady), bob.cookie)).status,
      409,
    );
    bobReady = (
      await json(
        await req(
          base() + '/my-response/draft',
          'POST',
          { ...version(bobReady), body: bobReady.body },
          bob.cookie,
        ),
        201,
      )
    ).submission;
    const sent = (
      await json(
        await req(base() + '/my-response/send', 'POST', version(bobReady), bob.cookie),
        201,
      )
    ).submission;
    assert.equal(sent.state, 'submitted');
    assert.equal(sent.id, bobReady.id);
    await editTask({ acceptingResponses: false });
    const note = (
      await json(
        await req(base() + '/received-responses/' + sent.id + '/feedback', 'POST', {
          body: 'Devolución con recepción cerrada.',
        }),
        201,
      )
    ).feedback;
    const own = await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie));
    assert.equal(own.policy, 'closed');
    assert.deepEqual(own.submission.feedback, note);
    await editTask({ acceptingResponses: true });
  });
  test('cierre confirmado mientras un guardado espera se revalida antes de escribir', async () => {
    const a = (
      await json(
        await req(`courses/${course.id}/assignments`, 'POST', {
          title: 'Reception concurrency',
          instructions: 'Write evidence.',
          dueDate: null,
          state: 'published',
        }),
        201,
      )
    ).assignment;
    const path = base(course, a),
      d = (
        await json(
          await req(
            path + '/my-response/draft',
            'POST',
            { version: 0, assignmentVersion: a.version, body: 'Original draft' },
            alice.cookie,
          ),
          201,
        )
      ).submission;
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = req(
      path + '/my-response/draft',
      'POST',
      { version: d.version, assignmentVersion: a.version, body: 'Should not replace' },
      alice.cookie,
    );
    try {
      let waiting = false;
      for (let n = 0; n < 80; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks l JOIN pg_stat_activity a ON a.pid=l.pid WHERE a.datname=current_database() AND l.locktype='advisory' AND NOT l.granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 15));
      }
      assert.ok(waiting);
      await owner.query(
        'UPDATE auluniva.course_assignments SET accepting_responses=false,version=version+1 WHERE id=$1',
        [a.id],
      );
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    const denied = await pending;
    assert.equal(denied.status, 409);
    assert.equal((await denied.json()).errorCode, 'SUBMISSIONS_CLOSED');
    assert.equal(
      (await owner.query('SELECT body FROM auluniva.assignment_submissions WHERE id=$1', [d.id]))
        .rows[0].body,
      d.body,
    );
  });
  test('fallo del historial revierte el cierre y no despublica ni cambia evidencia', async () => {
    await owner.query('REVOKE INSERT ON auluniva.assignment_events FROM auluniva_app');
    try {
      const r = await req(base(), 'PATCH', {
        title: task.title,
        instructions: task.instructions,
        dueDate: task.dueDate,
        state: task.state,
        version: task.version,
        acceptingResponses: false,
      });
      assert.equal(r.status, 503);
    } finally {
      await owner.query('GRANT INSERT ON auluniva.assignment_events TO auluniva_app');
    }
    const row = (
      await owner.query(
        'SELECT accepting_responses,state,version FROM auluniva.course_assignments WHERE id=$1',
        [task.id],
      )
    ).rows[0];
    assert.equal(row.accepting_responses, true);
    assert.equal(row.state, 'published');
    assert.equal(row.version, task.version);
    const own = (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.equal(own.body, received.body);
    assert.deepEqual(own.feedback, publishedFeedback);
  });
  let scheduledOnTime, scheduledLate, scheduledReceipt;
  const scheduleFrom = async (dueDelta, cutoffDelta = dueDelta, zone = 'UTC') => {
    const now = (
      await owner.query("SELECT date_trunc('second',clock_timestamp()) AS at")
    ).rows[0].at.getTime();
    return {
      timeZone: zone,
      dueAt: new Date(now + dueDelta * 1000).toISOString(),
      cutoffAt: new Date(now + cutoffDelta * 1000).toISOString(),
    };
  };
  const makeScheduled = async (schedule) => {
    const { calendarDay } = await import('@auluniva/scheduling');
    return (
      await json(
        await req(`courses/${course.id}/assignments`, 'POST', {
          title: 'Timed assignment',
          instructions: 'Observe and explain.',
          state: 'published',
          dueDate: calendarDay(schedule.dueAt, schedule.timeZone),
          schedule,
        }),
        201,
      )
    ).assignment;
  };
  const saveFor = async (a, cookie = alice.cookie) => {
    const path = base(course, a);
    return (
      await json(
        await req(
          path + '/my-response/draft',
          'POST',
          { version: 0, assignmentVersion: a.version, body: 'A real timed response.' },
          cookie,
        ),
        201,
      )
    ).submission;
  };
  test('plazos exactos: zona/orden/UTC/precisión/campos estrictos, permiso y calendario coherente', async () => {
    const schedule = await scheduleFrom(3600, 7200),
      body = {
        title: 'Timed task',
        instructions: 'Explain.',
        state: 'published',
        dueDate: schedule.dueAt.slice(0, 10),
      };
    for (const change of [
      { timeZone: '+04:00' },
      { timeZone: 'Unknown/Zone' },
      { cutoffAt: new Date(Date.parse(schedule.dueAt) - 1000).toISOString() },
      { dueAt: '2026-02-30T10:00:00.000Z' },
      { dueAt: schedule.dueAt.replace('.000Z', '.123Z') },
      { grade: 100 },
    ])
      assert.equal(
        (
          await req(`courses/${course.id}/assignments`, 'POST', {
            ...body,
            schedule: { ...schedule, ...change },
          })
        ).status,
        400,
      );
    assert.equal(
      (await req(`courses/${course.id}/assignments`, 'POST', { ...body, dueDate: null, schedule }))
        .status,
      400,
    );
    assert.equal(
      (await req(`courses/${course.id}/assignments`, 'POST', { ...body, schedule }, teacher))
        .status,
      403,
    );
    await assert.rejects(
      owner.query(
        "UPDATE auluniva.course_assignments SET time_zone='UTC',due_at=NULL,cutoff_at=clock_timestamp() WHERE id=$1",
        [task.id],
      ),
      { code: '23514' },
    );
    await assert.rejects(
      owner.query(
        "UPDATE auluniva.course_assignments SET time_zone='Unknown/Zone',due_at='2026-01-01',cutoff_at='2026-01-02' WHERE id=$1",
        [task.id],
      ),
      { code: '23514' },
    );
  });
  test('envío en plazo conserva instante/zona, snapshot y estado calculados con PostgreSQL', async () => {
    const schedule = await scheduleFrom(3600, 7200, 'Asia/Kathmandu');
    scheduledOnTime = await makeScheduled(schedule);
    const path = base(course, scheduledOnTime);
    assert.deepEqual(scheduledOnTime.schedule, schedule);
    assert.equal(scheduledOnTime.reception, 'open');
    const mine = await json(await req(path + '/my-response', 'GET', undefined, alice.cookie));
    assert.equal(mine.reception, 'open');
    assert.deepEqual(mine.assignment.schedule, schedule);
    assert.ok(Number.isFinite(Date.parse(mine.serverNow)));
    const draft = await saveFor(scheduledOnTime);
    assert.equal(draft.timingStatus, null);
    assert.deepEqual(draft.assignment.schedule, schedule);
    assert.equal(
      (
        await req(
          path + '/my-response/send',
          'POST',
          {
            version: draft.version,
            assignmentVersion: scheduledOnTime.version,
            timingStatus: 'on_time',
          },
          alice.cookie,
        )
      ).status,
      400,
    );
    scheduledReceipt = (
      await json(
        await req(
          path + '/my-response/send',
          'POST',
          { version: draft.version, assignmentVersion: scheduledOnTime.version },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    assert.equal(scheduledReceipt.timingStatus, 'on_time');
    assert.deepEqual(scheduledReceipt.assignment.schedule, schedule);
    assert.equal(
      (
        await owner.query(
          'SELECT submitted_at<snapshot_due_at AS valid FROM auluniva.assignment_submissions WHERE id=$1',
          [scheduledReceipt.id],
        )
      ).rows[0].valid,
      true,
    );
    assert.equal(
      (await json(await req(path + '/my-response', 'GET', undefined, bob.cookie))).submission,
      null,
    );
    await assert.rejects(
      runtime.query("UPDATE auluniva.assignment_submissions SET timing_status='late' WHERE id=$1", [
        scheduledReceipt.id,
      ]),
      { code: '23514' },
    );
    assert.equal(
      (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie))).submission
        .timingStatus,
      null,
    );
  });
  test('margen de atraso permite guardar/enviar y conserva clasificación original al editar después', async () => {
    const schedule = await scheduleFrom(-60, 3600);
    scheduledLate = await makeScheduled(schedule);
    const path = base(course, scheduledLate),
      draft = await saveFor(scheduledLate);
    assert.equal(scheduledLate.reception, 'late');
    assert.equal(
      (await json(await req(path + '/my-response', 'GET', undefined, alice.cookie))).reception,
      'late',
    );
    const sent = (
      await json(
        await req(
          path + '/my-response/send',
          'POST',
          { version: draft.version, assignmentVersion: scheduledLate.version },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    assert.equal(sent.timingStatus, 'late');
    assert.equal(
      (
        await owner.query(
          'SELECT submitted_at>=snapshot_due_at AND submitted_at<snapshot_cutoff_at AS valid FROM auluniva.assignment_submissions WHERE id=$1',
          [sent.id],
        )
      ).rows[0].valid,
      true,
    );
    const next = await scheduleFrom(3600, 7200);
    scheduledLate = (
      await json(
        await req(path, 'PATCH', {
          title: scheduledLate.title,
          instructions: scheduledLate.instructions,
          state: 'published',
          version: scheduledLate.version,
          dueDate: next.dueAt.slice(0, 10),
          schedule: next,
        }),
      )
    ).assignment;
    const reread = (await json(await req(path + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.equal(reread.timingStatus, 'late');
    assert.deepEqual(reread.assignment.schedule, schedule);
    assert.deepEqual(
      (
        await json(
          await req(
            path + '/my-response/send',
            'POST',
            { version: sent.version, assignmentVersion: sent.assignment.version },
            alice.cookie,
          ),
          201,
        )
      ).submission,
      reread,
    );
  });
  test('cierre temporal rechaza nuevos datos y conserva consulta/recibo e idempotencia previa', async () => {
    const closed = await makeScheduled(await scheduleFrom(-120, -60)),
      path = base(course, closed);
    assert.equal(closed.reception, 'closed_time');
    const own = await json(await req(path + '/my-response', 'GET', undefined, alice.cookie));
    assert.equal(own.policy, 'closed');
    assert.equal(own.submission, null);
    for (const action of ['draft', 'send']) {
      const r = await req(
        path + '/my-response/' + action,
        'POST',
        {
          version: 0,
          assignmentVersion: closed.version,
          ...(action === 'draft' ? { body: 'No' } : {}),
        },
        alice.cookie,
      );
      assert.equal(r.status, 409);
      assert.equal((await r.json()).errorCode, 'SUBMISSION_DEADLINE_PASSED');
    }
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.assignment_submissions WHERE assignment_id=$1',
          [closed.id],
        )
      ).rows[0].n,
      0,
    );
    const previous = scheduledOnTime.schedule,
      newSchedule = await scheduleFrom(-120, -60, previous.timeZone),
      { calendarDay } = await import('@auluniva/scheduling');
    scheduledOnTime = (
      await json(
        await req(base(course, scheduledOnTime), 'PATCH', {
          title: scheduledOnTime.title,
          instructions: scheduledOnTime.instructions,
          state: 'published',
          version: scheduledOnTime.version,
          dueDate: calendarDay(newSchedule.dueAt, newSchedule.timeZone),
          schedule: newSchedule,
        }),
      )
    ).assignment;
    const receipt = await json(
      await req(base(course, scheduledOnTime) + '/my-response', 'GET', undefined, alice.cookie),
    );
    assert.equal(receipt.reception, 'closed_time');
    assert.deepEqual(receipt.submission.assignment.schedule, previous);
    assert.equal(
      (
        await req(
          base(course, scheduledOnTime) + '/my-response/send',
          'POST',
          {
            version: scheduledReceipt.version,
            assignmentVersion: scheduledReceipt.assignment.version,
          },
          alice.cookie,
        )
      ).status,
      201,
    );
  });
  test('cierre manual prevalece; reabrir no evita cutoff y clientes antiguos no eliminan horario', async () => {
    const a = scheduledOnTime,
      path = base(course, a),
      fields = { title: a.title, instructions: a.instructions, state: a.state, dueDate: a.dueDate };
    const manual = (
      await json(
        await req(path, 'PATCH', { ...fields, version: a.version, acceptingResponses: false }),
      )
    ).assignment;
    assert.deepEqual(manual.schedule, a.schedule);
    assert.equal(manual.reception, 'closed_manual');
    const reopened = (
      await json(
        await req(path, 'PATCH', { ...fields, version: manual.version, acceptingResponses: true }),
      )
    ).assignment;
    assert.equal(reopened.reception, 'closed_time');
    assert.equal(
      (await req(path, 'PATCH', { ...fields, version: reopened.version, dueDate: null })).status,
      400,
    );
    const noSchedule = (
      await json(await req(path, 'PATCH', { ...fields, version: reopened.version, schedule: null }))
    ).assignment;
    assert.equal(noSchedule.reception, 'open');
    assert.equal(noSchedule.schedule, null);
    scheduledOnTime = noSchedule;
    assert.deepEqual(
      (await json(await req(path + '/my-response', 'GET', undefined, alice.cookie))).submission
        .assignment.schedule,
      scheduledReceipt.assignment.schedule,
    );
  });
  test('fallo de evento revierte edición de plazos y snapshot no se altera', async () => {
    const a = scheduledLate,
      schedule = await scheduleFrom(7200, 10800);
    await owner.query('REVOKE INSERT ON auluniva.assignment_events FROM auluniva_app');
    try {
      assert.equal(
        (
          await req(base(course, a), 'PATCH', {
            title: a.title,
            instructions: a.instructions,
            state: a.state,
            dueDate: schedule.dueAt.slice(0, 10),
            version: a.version,
            schedule,
          })
        ).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.assignment_events TO auluniva_app');
    }
    const rows = (await json(await req(`courses/${course.id}/assignments`))).assignments;
    assert.deepEqual(rows.find((r) => r.id === a.id).schedule, a.schedule);
  });
  test('agenda usa próximo instante y zona; excluye cierres y no depende del filtro de cursos', async () => {
    const future = await makeScheduled(await scheduleFrom(30, 180, 'Asia/Kathmandu'));
    const late = await makeScheduled(await scheduleFrom(-30, 90, 'America/New_York'));
    const closed = await makeScheduled(await scheduleFrom(-30, -10));
    const manual = await makeScheduled(await scheduleFrom(40, 200));
    await json(
      await req(base(course, manual), 'PATCH', {
        title: manual.title,
        instructions: manual.instructions,
        state: manual.state,
        dueDate: manual.dueDate,
        version: manual.version,
        acceptingResponses: false,
      }),
    );
    const upcoming = (
      await json(await req('courses/overview?q=no-matching-course', 'GET', undefined, alice.cookie))
    ).upcoming;
    const f = upcoming.find((a) => a.id === future.id),
      l = upcoming.find((a) => a.id === late.id);
    assert.ok(f);
    assert.ok(l);
    assert.equal(f.at, future.schedule.dueAt);
    assert.equal(f.kind, 'due');
    assert.equal(f.timeZone, 'Asia/Kathmandu');
    assert.equal(l.at, late.schedule.cutoffAt);
    assert.equal(l.kind, 'cutoff');
    assert.equal(l.timeZone, 'America/New_York');
    assert.ok(!upcoming.some((a) => a.id === closed.id || a.id === manual.id));
  });
  test('plazo que termina durante espera de bloqueo se comprueba otra vez en la mutación', async () => {
    let a = await makeScheduled(await scheduleFrom(60)),
      draft = await saveFor(a);
    const path = base(course, a);
    // Keep the row wait below the production 1.5-second statement timeout, without changing it.
    await owner.query(
      'SELECT pg_sleep(((0.90 - (extract(epoch FROM clock_timestamp()) % 1)+1)%1)::double precision)',
    );
    const near = await scheduleFrom(2);
    a = (
      await json(
        await req(path, 'PATCH', {
          title: a.title,
          instructions: a.instructions,
          state: a.state,
          version: a.version,
          dueDate: near.dueAt.slice(0, 10),
          schedule: near,
        }),
      )
    ).assignment;
    draft = (
      await json(
        await req(
          path + '/my-response/draft',
          'POST',
          { version: draft.version, assignmentVersion: a.version, body: draft.body },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    await owner.query('BEGIN');
    await owner.query('SELECT id FROM auluniva.assignment_submissions WHERE id=$1 FOR UPDATE', [
      draft.id,
    ]);
    const pending = req(
      path + '/my-response/send',
      'POST',
      { version: draft.version, assignmentVersion: a.version },
      alice.cookie,
    );
    try {
      let waiting = false;
      for (let n = 0; n < 80; n++) {
        await owner.query('SELECT pg_stat_clear_snapshot()');
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE '%FOR UPDATE%') AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 15));
      }
      assert.ok(waiting);
      await owner.query(
        'SELECT pg_sleep(GREATEST(0,extract(epoch FROM ($1::timestamptz-clock_timestamp())))+0.05)',
        [a.schedule.cutoffAt],
      );
      await owner.query('COMMIT');
    } catch (e) {
      await owner.query('ROLLBACK');
      throw e;
    }
    const r = await pending;
    assert.equal(r.status, 409);
    assert.equal((await r.json()).errorCode, 'SUBMISSION_DEADLINE_PASSED');
    const own = (await json(await req(path + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.equal(own.state, 'draft');
    assert.equal(own.version, draft.version);
    assert.equal(own.timingStatus, null);
  });
  const gradePath = (submission = received.id, c = course, a = task) =>
    base(c, a) + '/received-responses/' + submission + '/grade';
  const initialGrade = { version: 0, scoreUnits: 0, reason: null };
  let correctedGrade;
  test('calificar requiere permiso propio por curso y una entrega final; valida origen y datos', async () => {
    assert.equal((await req(gradePath(), 'POST', initialGrade, '')).status, 401);
    for (const cookie of [teacher, alice.cookie])
      assert.equal((await req(gradePath(), 'POST', initialGrade, cookie)).status, 403);
    const invalidGrant = {
      active: true,
      version: grant.version,
      capabilities: ['course:read', 'submission:grade'],
    };
    assert.equal((await req('teaching/grants/' + grant.id, 'PATCH', invalidGrant)).status, 400);
    await changeGrant(['course:read', 'submission:review', 'submission:grade']);
    assert.ok(
      (
        await json(await req('courses/' + course.id, 'GET', undefined, teacher))
      ).course.permissions.includes('submission:grade'),
    );
    assert.equal(
      (await req(gradePath(received.id, otherCourse), 'POST', initialGrade, teacher)).status,
      404,
    );
    assert.equal(
      (await req(gradePath(received.id, foreignCourse), 'POST', initialGrade, admin)).status,
      404,
    );
    assert.equal((await req(gradePath(randomUUID()), 'POST', initialGrade, teacher)).status, 404);
    const draftTask = await makeScheduled(await scheduleFrom(600));
    const draft = await saveFor(draftTask, bob.cookie);
    assert.equal(draft.state, 'draft');
    assert.equal(
      (await req(gradePath(draft.id, course, draftTask), 'POST', initialGrade, teacher)).status,
      404,
    );
    assert.equal(
      (await req(gradePath(), 'POST', initialGrade, teacher, { Origin: 'https://foreign.test' }))
        .status,
      403,
    );
    for (const patch of [
      { scoreUnits: -1 },
      { scoreUnits: 10001 },
      { scoreUnits: 5.2 },
      { scoreUnits: '9000' },
      { reason: 'Unexpected' },
      { version: 1 },
      { version: -1 },
      { actorId: randomUUID() },
      { publishedAt: '2026-01-01' },
    ]) {
      assert.equal(
        (await req(gradePath(), 'POST', { ...initialGrade, ...patch }, teacher)).status,
        400,
      );
    }
    const author = (
      await owner.query('SELECT user_id FROM auluniva.teaching_accounts WHERE id=$1', [
        teacherAccount.id,
      ])
    ).rows[0].user_id;
    await assert.rejects(
      owner.query(
        `INSERT INTO auluniva.submission_grade_revisions
    (institution_id,course_id,assignment_id,submission_id,version,score_units,author_user_id)
    VALUES($1,$2,$3,$4,1,5000,$5)`,
        [institution, course.id, draftTask.id, draft.id, author],
      ),
      { code: '23514' },
    );
  });
  test('publicación y corrección versionadas; cada estudiante recibe solo su propia nota', async () => {
    await editTask({ acceptingResponses: false });
    const before = (await owner.query('SELECT clock_timestamp() AS at')).rows[0].at;
    const published = (await json(await req(gradePath(), 'POST', initialGrade, teacher), 201))
      .grade;
    assert.equal(published.scoreUnits, 0);
    assert.equal(published.version, 1);
    const after = (await owner.query('SELECT clock_timestamp() AS at')).rows[0].at;
    assert.ok(
      new Date(published.publishedAt) >= before && new Date(published.publishedAt) <= after,
    );
    assert.equal(
      (await req(gradePath(), 'POST', { version: 1, scoreUnits: 8250, reason: '   ' }, teacher))
        .status,
      400,
    );
    const changes = [
      { version: 1, scoreUnits: 8250, reason: 'Revisión de criterios' },
      { version: 1, scoreUnits: 9000, reason: 'Corrección alternativa' },
    ];
    const results = await Promise.all(
      changes.map((input) => req(gradePath(), 'POST', input, teacher)),
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal((await results.find((r) => r.status === 409).json()).errorCode, 'GRADE_CONFLICT');
    correctedGrade = (await results.find((r) => r.status === 201).json()).grade;
    assert.equal(correctedGrade.version, 2);
    const history = (
      await owner.query(
        'SELECT version,score_units,reason,author_user_id FROM auluniva.submission_grade_revisions WHERE submission_id=$1 ORDER BY version',
        [received.id],
      )
    ).rows;
    assert.deepEqual(
      history.map((r) => r.score_units),
      [0, correctedGrade.scoreUnits],
    );
    assert.equal(
      history[1].reason,
      changes.find((r) => r.scoreUnits === correctedGrade.scoreUnits).reason,
    );
    assert.equal(history[1].author_user_id, history[0].author_user_id);
    assert.deepEqual(Object.keys(correctedGrade).sort(), ['publishedAt', 'scoreUnits', 'version']);
    const own = (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.deepEqual(own.grade, correctedGrade);
    assert.equal(own.body, received.body);
    assert.equal(own.submittedAt, received.submittedAt);
    assert.deepEqual(own.feedback, publishedFeedback);
    assert.equal(
      (await json(await req(base() + '/my-response', 'GET', undefined, bob.cookie))).submission
        .grade,
      null,
    );
    const pages = [];
    let cursor = null;
    do {
      const page = await json(
        await req(
          base() + '/received-responses' + (cursor ? '?after=' + cursor : ''),
          'GET',
          undefined,
          teacher,
        ),
      );
      pages.push(...page.submissions);
      cursor = page.nextCursor;
    } while (cursor);
    assert.deepEqual(pages.find((row) => row.id === received.id).grade, correctedGrade);
    await assert.rejects(
      runtime.query(
        'UPDATE auluniva.submission_grade_revisions SET score_units=5000 WHERE submission_id=$1',
        [received.id],
      ),
      { code: '42501' },
    );
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.submission_grade_revisions WHERE submission_id=$1', [
        received.id,
      ]),
      { code: '42501' },
    );
    await changeGrant(['course:read', 'submission:review']);
    assert.equal(
      (
        await req(
          gradePath(),
          'POST',
          { version: 2, scoreUnits: 9900, reason: 'Sin permiso' },
          teacher,
        )
      ).status,
      403,
    );
  });
  test('tabla de revisión exige concesión por curso y no revela borradores', async () => {
    const a = await makeScheduled(await scheduleFrom(600));
    const draft = await saveFor(a);
    const path = base(course, a);
    assert.equal((await req(path + '/review-roster', 'GET', undefined, '')).status, 401);
    assert.equal((await req(path + '/review-roster', 'GET', undefined, alice.cookie)).status, 403);
    const roster = await json(await req(path + '/review-roster', 'GET', undefined, teacher));
    const own = roster.students.find((row) => row.accountId === alice.account.id);
    assert.equal(own.state, 'missing');
    assert.equal(own.submissionId, null);
    assert.equal(own.grade, null);
    assert.ok(!JSON.stringify(roster).includes(draft.body));
    assert.ok(!JSON.stringify(roster).includes(draft.id));
    assert.ok(roster.students.every((row) => !('email' in row) && !('body' in row)));
    assert.equal(
      (await req(path + '/received-responses/' + draft.id, 'GET', undefined, teacher)).status,
      404,
    );
    for (const c of [otherCourse, foreignCourse])
      assert.equal(
        (await req(base(c, a) + '/review-roster', 'GET', undefined, teacher)).status,
        404,
      );
    for (const query of [
      'state=draft',
      'state=all',
      'studentId=' + alice.account.id,
      'q=' + encodeURIComponent('bad\u0000'),
    ])
      assert.equal(
        (await req(path + '/review-roster?' + query, 'GET', undefined, teacher)).status,
        400,
      );
    await changeGrant(['course:read']);
    try {
      assert.equal((await req(path + '/review-roster', 'GET', undefined, teacher)).status, 403);
    } finally {
      await changeGrant(['course:read', 'submission:review']);
    }
    const sent = (
      await json(
        await req(
          path + '/my-response/send',
          'POST',
          { version: draft.version, assignmentVersion: a.version },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    const detail = (
      await json(await req(path + '/received-responses/' + sent.id, 'GET', undefined, teacher))
    ).submission;
    assert.equal(detail.body, draft.body);
    assert.equal(detail.studentName, 'Alice');
    assert.equal(
      (await req(path + '/received-responses/' + sent.id, 'GET', undefined, bob.cookie)).status,
      403,
    );
    assert.equal(
      (
        await req(
          base(otherCourse, a) + '/received-responses/' + sent.id,
          'GET',
          undefined,
          teacher,
        )
      ).status,
      404,
    );
    let page = await json(
      await req(path + '/review-roster?state=submitted', 'GET', undefined, teacher),
    );
    assert.ok(page.students.some((row) => row.accountId === alice.account.id));
    await json(
      await req(path + '/received-responses/' + sent.id + '/grade', 'POST', {
        version: 0,
        scoreUnits: 0,
        reason: null,
      }),
      201,
    );
    page = await json(await req(path + '/review-roster?state=graded', 'GET', undefined, teacher));
    assert.equal(
      page.students.find((row) => row.accountId === alice.account.id).grade.scoreUnits,
      0,
    );
    assert.ok(
      !(
        await json(await req(path + '/review-roster?state=submitted', 'GET', undefined, teacher))
      ).students.some((row) => row.accountId === alice.account.id),
    );
  });
  test('la tabla distingue atraso y conserva finales al retirar una matrícula', async () => {
    const a = await makeScheduled(await scheduleFrom(-60, 600));
    const draft = await saveFor(a, bob.cookie);
    const path = base(course, a);
    const sent = (
      await json(
        await req(
          path + '/my-response/send',
          'POST',
          { version: draft.version, assignmentVersion: a.version },
          bob.cookie,
        ),
        201,
      )
    ).submission;
    assert.equal(sent.timingStatus, 'late');
    await owner.query('UPDATE auluniva.course_enrollments SET active=false WHERE id=$1', [
      bob.enrollment.id,
    ]);
    try {
      const rows = (
        await json(await req(path + '/review-roster?state=late', 'GET', undefined, teacher))
      ).students;
      assert.ok(
        rows.some((row) => row.accountId === bob.account.id && row.submissionId === sent.id),
      );
      assert.equal(
        (await req(path + '/received-responses/' + sent.id, 'GET', undefined, bob.cookie)).status,
        403,
      );
    } finally {
      await owner.query('UPDATE auluniva.course_enrollments SET active=true WHERE id=$1', [
        bob.enrollment.id,
      ]);
    }
  });
  test('la búsqueda pagina antes de exponer metadatos y permite 40 estudiantes en una consulta', async () => {
    const a = await makeScheduled(await scheduleFrom(600));
    const hash = (
      await owner.query('SELECT password_hash FROM auluniva.users WHERE email=$1', [
        'alice@example.test',
      ])
    ).rows[0].password_hash;
    for (let n = 0; n < 52; n++) {
      const user = randomUUID(),
        account = randomUUID();
      await owner.query(
        'INSERT INTO auluniva.users(id,name,email,password_hash) VALUES($1,$2,$3,$4)',
        [user, 'Roster ' + String(n).padStart(2, '0'), 'roster-' + n + '@example.test', hash],
      );
      await owner.query(
        "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role,activated_at) VALUES($1,$2,'student',now())",
        [institution, user],
      );
      await owner.query(
        'INSERT INTO auluniva.student_accounts(id,institution_id,user_id) VALUES($1,$2,$3)',
        [account, institution, user],
      );
      await owner.query(
        'INSERT INTO auluniva.course_enrollments(institution_id,course_id,account_id) VALUES($1,$2,$3)',
        [institution, course.id, account],
      );
    }
    const path = base(course, a) + '/review-roster?q=Roster&state=missing';
    const first = await json(await req(path, 'GET', undefined, teacher));
    assert.equal(first.total, 52);
    assert.equal(first.students.length, 50);
    assert.ok(first.nextCursor);
    assert.ok(
      first.students.every(
        (row) => row.studentName.startsWith('Roster ') && row.state === 'missing',
      ),
    );
    const second = await json(
      await req(path + '&after=' + first.nextCursor, 'GET', undefined, teacher),
    );
    assert.equal(second.students.length, 2);
    assert.equal(second.nextCursor, null);
    assert.equal(
      new Set([...first.students, ...second.students].map((row) => row.accountId)).size,
      52,
    );
  });
  test('GradeSource limita notas al propio estudiante y exige revisión por curso para ver el grupo', async () => {
    const source = app.get(GRADE_SOURCE),
      token = (cookie) => cookie.slice(cookie.indexOf('=') + 1);
    const own = await source.entries(token(alice.cookie), course.id);
    assert.ok(own.length > 0);
    assert.ok(own.every((entry) => entry.studentId === alice.account.id));
    assert.equal(
      own.find((entry) => entry.itemId === task.id).scoreUnits,
      correctedGrade.scoreUnits,
    );
    assert.ok(!JSON.stringify(own).includes(bob.account.id));
    const group = await source.entries(token(teacher), course.id);
    assert.ok(group.some((entry) => entry.studentId === bob.account.id));
    assert.equal(
      group.find((entry) => entry.itemId === task.id && entry.studentId === bob.account.id)
        .scoreUnits,
      null,
    );
    for (const entry of group)
      assert.ok(!('body' in entry) && !('email' in entry) && !('reason' in entry));
    await assert.rejects(source.entries('', course.id), (error) => error.getStatus() === 401);
    for (const cookie of [alice.cookie, teacher, admin])
      await assert.rejects(
        source.entries(token(cookie), foreignCourse.id),
        (error) => error.getStatus() === 404,
      );
    await changeGrant(['course:read']);
    await assert.rejects(
      source.entries(token(teacher), course.id),
      (error) => error.getStatus() === 403,
    );
    await changeGrant(['course:read', 'submission:review']);
  });
  test('GradeSource aplica publicación combinada a items y notas del estudiante', async () => {
    const source = app.get(GRADE_SOURCE),
      token = (cookie) => cookie.slice(cookie.indexOf('=') + 1);
    assert.ok(
      (await source.items(token(alice.cookie), course.id)).some(
        (item) => item.id === task.id && item.maxScoreUnits === 10000,
      ),
    );
    unit = (
      await json(
        await req(`courses/${course.id}/units/${unit.id}`, 'PATCH', {
          title: unit.title,
          content: unit.content,
          state: 'draft',
          version: unit.version,
        }),
      )
    ).unit;
    assert.ok(
      !(await source.items(token(alice.cookie), course.id)).some((item) => item.id === task.id),
    );
    assert.ok(
      !(await source.entries(token(alice.cookie), course.id)).some(
        (entry) => entry.itemId === task.id,
      ),
    );
    assert.ok((await source.items(token(teacher), course.id)).some((item) => item.id === task.id));
    unit = (
      await json(
        await req(`courses/${course.id}/units/${unit.id}`, 'PATCH', {
          title: unit.title,
          content: unit.content,
          state: 'published',
          version: unit.version,
        }),
      )
    ).unit;
  });
  test('AgendaSource solo admite estudiantes vigentes y fechas publicadas de sus matrículas', async () => {
    const source = app.get(AGENDA_SOURCE),
      token = (cookie) => cookie.slice(cookie.indexOf('=') + 1);
    for (const cookie of [admin, teacher])
      await assert.rejects(source.upcoming(token(cookie)), (error) => error.getStatus() === 403);
    await assert.rejects(source.upcoming(''), (error) => error.getStatus() === 401);
    const future = await makeScheduled(await scheduleFrom(600));
    const create = async (c, patch = {}) =>
      (
        await json(
          await req(`courses/${c.id}/assignments`, 'POST', {
            title: 'Agenda source scope',
            instructions: 'Read',
            state: 'published',
            dueDate: '2099-01-01',
            ...patch,
          }),
          201,
        )
      ).assignment;
    const inaccessible = await create(otherCourse),
      draft = await create(course, { state: 'draft' }),
      closed = await create(course, { acceptingResponses: false });
    let rows = await source.upcoming(token(alice.cookie), 100);
    assert.ok(
      rows.some(
        (row) =>
          row.id === future.id &&
          row.source === 'assignment' &&
          row.kind === 'due' &&
          row.at === future.schedule.dueAt,
      ),
    );
    assert.ok(rows.every((row) => row.courseId === course.id));
    assert.ok(!rows.some((row) => [inaccessible.id, draft.id, closed.id].includes(row.id)));
    alice.enrollment = (
      await json(
        await req(`students/enrollments/${alice.enrollment.id}`, 'PATCH', {
          active: false,
          version: alice.enrollment.version,
        }),
      )
    ).enrollment;
    rows = await source.upcoming(token(alice.cookie), 100);
    assert.deepEqual(rows, []);
    await assert.rejects(
      app.get(GRADE_SOURCE).entries(token(alice.cookie), course.id),
      (error) => error.getStatus() === 404,
    );
    alice.enrollment = (
      await json(
        await req(`students/enrollments/${alice.enrollment.id}`, 'PATCH', {
          active: true,
          version: alice.enrollment.version,
        }),
      )
    ).enrollment;
  });
  test('el recibo congela HTML sanitizado y formato incluso si la tarea cambia', async () => {
    const rich = (
      await json(
        await req('courses/' + course.id + '/assignments', 'POST', {
          title: 'Rich instructions snapshot',
          instructions: '<p>Safe <strong>instructions</strong><script>x()</script></p>',
          format: 'html',
          state: 'published',
          dueDate: null,
        }),
        201,
      )
    ).assignment;
    const path = 'courses/' + course.id + '/assignments/' + rich.id;
    assert.equal((await req(path + '/my-response', 'GET', undefined, teacher)).status, 403);
    const draft = (
      await json(
        await req(
          path + '/my-response/draft',
          'POST',
          { body: 'Student answer', version: 0, assignmentVersion: rich.version },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    assert.equal(draft.assignment.format, 'html');
    assert.equal(draft.assignment.instructions, '<p>Safe <strong>instructions</strong></p>');
    const receipt = (
      await json(
        await req(
          path + '/my-response/send',
          'POST',
          { version: draft.version, assignmentVersion: rich.version },
          alice.cookie,
        ),
        201,
      )
    ).submission;
    const edited = await req(path, 'PATCH', {
      title: rich.title,
      instructions: 'Plain new instructions',
      format: 'plain',
      dueDate: null,
      state: 'published',
      version: rich.version,
    });
    await json(edited);
    const mine = (await json(await req(path + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.equal(mine.assignment.format, 'html');
    assert.equal(mine.assignment.instructions, receipt.assignment.instructions);
    await assert.rejects(
      runtime.query(
        'UPDATE auluniva.assignment_submissions SET snapshot_content_format=$1 WHERE id=$2',
        ['plain', receipt.id],
      ),
      (error) => error.code === '23514',
    );
  });
  test('recibo conserva datos tras reinicio; no se reviven sesiones terminadas', async () => {
    await app.close();
    await start();
    const s = (await json(await req(base() + '/my-response', 'GET', undefined, alice.cookie)))
      .submission;
    assert.equal(s.id, received.id);
    assert.equal(s.submittedAt, received.submittedAt);
    assert.equal(s.body, received.body);
    assert.deepEqual(s.feedback, publishedFeedback);
    assert.deepEqual(s.grade, correctedGrade);
    await json(await req('identity/logout', 'POST', {}, alice.cookie));
    assert.equal((await req(base() + '/my-response', 'GET', undefined, alice.cookie)).status, 401);
  });
});
