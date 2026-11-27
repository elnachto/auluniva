import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createHarness, password } from './support/harness.mjs';

describe(
  'Administración: docentes sin área, lotes, matrícula masiva y cursos vinculados',
  { concurrency: false },
  () => {
    let h, course, other, studentCookie, teacherCookie, teacherAccount;
    const holder = [
      'course:read',
      'course:update',
      'announcement:manage',
      'assignment:manage',
      'course:structure',
      'submission:review',
      'submission:feedback',
      'submission:grade',
      'quiz:manage',
      'quiz:grade',
    ];
    before(async () => {
      h = await createHarness('Admin batch test');
      const make = (code) =>
        h
          .req('courses', 'POST', { name: 'Course ' + code, code, description: '' })
          .then((r) => h.json(r, 201))
          .then((r) => r.course);
      course = await make('main-course');
      other = await make('other-course');
      const s = await h.json(
        await h.req('students/accounts', 'POST', {
          name: 'Student One',
          email: 'one@example.test',
        }),
        201,
      );
      await h.json(
        await h.req('students/activate', 'POST', { token: s.invitation.token, password }, ''),
        200,
      );
      studentCookie = await h.login('one@example.test');
    });
    after(async () => {
      await h?.close();
    });

    test('invita docente sin área: crea docente, cuenta, invitación y eventos en una transacción', async () => {
      const r = await h.json(
        await h.req('teaching/directory', 'POST', {
          name: '  Lucía Fernández ',
          email: 'Lucia@Example.test',
        }),
        201,
      );
      assert.equal(r.account.name, 'Lucía Fernández');
      assert.equal(r.account.email, 'lucia@example.test');
      assert.equal(r.account.unitName, '');
      assert.equal(r.account.activated, false);
      assert.match(r.invitation.token, /^[A-Za-z0-9_-]{43}$/);
      teacherAccount = r.account;
      const row = (
        await h.owner.query('SELECT unit_id FROM auluniva.teachers WHERE id=$1', [
          r.account.teacherId,
        ])
      ).rows[0];
      assert.equal(row.unit_id, null);
      const events = (
        await h.owner.query(
          'SELECT action FROM auluniva.teaching_events WHERE account_id=$1 UNION ALL SELECT action FROM auluniva.teacher_events WHERE teacher_id=$2',
          [r.account.id, r.account.teacherId],
        )
      ).rows.map((e) => e.action);
      assert.deepEqual(events.sort(), ['account.invited', 'teacher.created']);
      const listed = await h.json(await h.req('teaching/accounts?q=fern'), 200);
      assert.equal(listed.accounts.length, 1);
      assert.equal(
        (await h.req('teaching/directory', 'POST', { name: 'Otra', email: 'lucia@example.test' }))
          .status,
        409,
      );
      for (const body of [
        { name: 'x', email: 'a@example.test' },
        { name: 'Válido', email: 'no-correo' },
        { name: 'Válido', email: 'a@example.test', unitId: course.id },
        { name: 'Ctrl\u0007', email: 'b@example.test' },
      ])
        assert.equal((await h.req('teaching/directory', 'POST', body)).status, 400);

      const grant = await h.json(
        await h.req('teaching/grants', 'POST', {
          accountId: r.account.id,
          courseId: course.id,
          capabilities: holder,
        }),
        201,
      );
      assert.equal(grant.grant.effective, false);
      assert.equal(grant.grant.pending, true);
      assert.deepEqual(grant.grant.capabilities, [...holder].sort());
      assert.equal(
        (await h.req('identity/login', 'POST', { email: 'lucia@example.test', password }, ''))
          .status,
        401,
      );
      await h.json(
        await h.req('teaching/activate', 'POST', { token: r.invitation.token, password }, ''),
        200,
      );
      teacherCookie = await h.login('lucia@example.test');
      const seen = await h.json(
        await h.req('courses/' + course.id, 'GET', undefined, teacherCookie),
        200,
      );
      assert.ok(seen.course.permissions.includes('quiz:manage'));
      assert.equal(
        (await h.req('courses/' + other.id, 'GET', undefined, teacherCookie)).status,
        404,
      );
      const effective = await h.json(await h.req('teaching/grants?courseId=' + course.id), 200);
      assert.equal(effective.grants[0].effective, true);
      assert.equal(effective.grants[0].pending, false);
    });

    test('lote de docentes: la vista previa no crea nada y la confirmación solo crea filas válidas', async () => {
      const rows = [
        { name: 'Docente Uno', email: 'd1@example.test' },
        { name: 'D', email: 'd2@example.test' },
        { name: 'Docente Tres', email: 'nope' },
        { name: 'Docente Cuatro', email: 'D1@example.test' },
        { name: 'Ya existe', email: 'lucia@example.test' },
      ];
      const before = (await h.owner.query('SELECT count(*)::int AS n FROM auluniva.users')).rows[0]
        .n;
      const preview = await h.json(
        await h.req('teaching/directory/batch', 'POST', { rows, dryRun: true }),
        200,
      );
      assert.equal(preview.ready, 1);
      assert.deepEqual(
        preview.results.map((r) => r.issue),
        [null, 'name', 'email', 'duplicate', 'taken'],
      );
      assert.ok(preview.results.every((r) => !r.invitation));
      assert.equal(
        (await h.owner.query('SELECT count(*)::int AS n FROM auluniva.users')).rows[0].n,
        before,
      );
      const done = await h.json(
        await h.req('teaching/directory/batch', 'POST', { rows, dryRun: false }),
        200,
      );
      assert.equal(done.results.filter((r) => r.invitation).length, 1);
      assert.equal(done.results[0].account.email, 'd1@example.test');
      assert.equal(
        (await h.owner.query('SELECT count(*)::int AS n FROM auluniva.users')).rows[0].n,
        before + 1,
      );
      const tooMany = Array.from({ length: 201 }, (_, i) => ({
        name: 'P ' + i,
        email: `p${i}@x.test`,
      }));
      assert.equal(
        (await h.req('teaching/directory/batch', 'POST', { rows: tooMany, dryRun: true })).status,
        400,
      );
      assert.equal(
        (await h.req('teaching/directory/batch', 'POST', { rows: [], dryRun: true })).status,
        400,
      );
    });

    test('lote de estudiantes y matrícula masiva por cuenta y por correo, con reactivación', async () => {
      const created = await h.json(
        await h.req('students/accounts/batch', 'POST', {
          rows: [
            { name: 'Ana Quispe', email: 'ana@example.test' },
            { name: 'Mateo Vargas', email: 'mateo@example.test' },
            { name: 'Repetida', email: 'one@example.test' },
          ],
          dryRun: false,
        }),
        200,
      );
      assert.deepEqual(
        created.results.map((r) => r.issue),
        [null, null, 'taken'],
      );
      const [ana, mateo] = created.results.map((r) => r.account);
      const preview = await h.json(
        await h.req('students/enrollments/batch', 'POST', {
          courseId: course.id,
          accountIds: [ana.id],
          emails: ['MATEO@example.test', 'ghost@example.test', 'ana@example.test'],
          dryRun: true,
        }),
        200,
      );
      assert.deepEqual(
        preview.results.map((r) => [r.key, r.outcome]),
        [
          [ana.id, 'enrolled'],
          ['mateo@example.test', 'enrolled'],
          ['ghost@example.test', 'notFound'],
        ],
      );
      assert.equal(
        (
          await h.owner.query(
            'SELECT count(*)::int AS n FROM auluniva.course_enrollments WHERE course_id=$1',
            [course.id],
          )
        ).rows[0].n,
        0,
      );
      const done = await h.json(
        await h.req('students/enrollments/batch', 'POST', {
          courseId: course.id,
          accountIds: [ana.id, mateo.id],
          dryRun: false,
        }),
        200,
      );
      assert.deepEqual(
        done.results.map((r) => r.outcome),
        ['enrolled', 'enrolled'],
      );
      const list = await h.json(await h.req('students/enrollments?courseId=' + course.id), 200);
      const anaEnrollment = list.enrollments.find((e) => e.accountId === ana.id);
      await h.json(
        await h.req('students/enrollments/' + anaEnrollment.id, 'PATCH', {
          active: false,
          version: anaEnrollment.version,
        }),
        200,
      );
      const again = await h.json(
        await h.req('students/enrollments/batch', 'POST', {
          courseId: course.id,
          accountIds: [ana.id, mateo.id],
          dryRun: false,
        }),
        200,
      );
      assert.deepEqual(
        again.results.map((r) => r.outcome),
        ['reactivated', 'already'],
      );
      const events = (
        await h.owner.query(
          "SELECT count(*)::int AS n FROM auluniva.student_events WHERE account_id=$1 AND action LIKE 'enrollment.%'",
          [ana.id],
        )
      ).rows[0].n;
      assert.equal(events, 3);
      assert.equal(
        (
          await h.req('students/enrollments/batch', 'POST', {
            courseId: '00000000-0000-4000-8000-000000000000',
            emails: ['ana@example.test'],
            dryRun: true,
          })
        ).status,
        404,
      );
    });

    test('cursos con asignatura y periodo: validación, filtro y cambios solo por administración', async () => {
      const subject = (
        await h.json(
          await h.req('subjects', 'POST', {
            name: 'Programación I',
            code: 'sis-112',
            description: '',
          }),
          201,
        )
      ).subject;
      const period = (
        await h.json(
          await h.req('academics/periods', 'POST', {
            name: 'Semestre 1-2027',
            code: '2027-1',
            startsOn: '2027-02-01',
            endsOn: '2027-07-01',
          }),
          201,
        )
      ).period;
      const linked = await h.json(
        await h.req('courses', 'POST', {
          name: 'Programación I · A',
          code: 'sis-112-a',
          description: '',
          subjectId: subject.id,
          periodId: period.id,
        }),
        201,
      );
      assert.equal(linked.course.subjectId, subject.id);
      assert.equal(linked.course.periodName, 'Semestre 1-2027');
      assert.equal(linked.course.subjectName, 'Programación I');
      const filtered = await h.json(await h.req('courses?periodId=' + period.id), 200);
      assert.deepEqual(
        filtered.courses.map((c) => c.code),
        ['sis-112-a'],
      );
      const none = await h.json(await h.req('courses?periodId=none'), 200);
      assert.ok(none.courses.every((c) => c.periodId === null));
      assert.equal((await h.req('courses?periodId=bad')).status, 400);
      assert.equal(
        (
          await h.req('courses', 'POST', {
            name: 'Ghost',
            code: 'ghost',
            description: '',
            subjectId: '00000000-0000-4000-8000-000000000000',
          })
        ).status,
        404,
      );
      await h.owner.query('UPDATE auluniva.subjects SET active=false WHERE id=$1', [subject.id]);
      assert.equal(
        (
          await h.req('courses', 'POST', {
            name: 'Inactive',
            code: 'inactive',
            description: '',
            subjectId: subject.id,
          })
        ).status,
        404,
      );
      await h.owner.query('UPDATE auluniva.subjects SET active=true WHERE id=$1', [subject.id]);
      const unlinked = await h.json(
        await h.req('courses/' + linked.course.id, 'PATCH', {
          name: linked.course.name,
          description: '',
          version: linked.course.version,
          periodId: null,
        }),
        200,
      );
      assert.equal(unlinked.course.periodId, null);
      assert.equal(unlinked.course.subjectId, subject.id);
      assert.ok(unlinked.course.permissions.includes('quiz:grade'));
      const current = await h.json(
        await h.req('courses/' + course.id, 'GET', undefined, teacherCookie),
        200,
      );
      assert.equal(
        (
          await h.req(
            'courses/' + course.id,
            'PATCH',
            {
              name: 'Renamed',
              description: '',
              version: current.course.version,
              subjectId: subject.id,
            },
            teacherCookie,
          )
        ).status,
        403,
      );
      await h.json(
        await h.req(
          'courses/' + course.id,
          'PATCH',
          { name: 'Renamed', description: '', version: current.course.version },
          teacherCookie,
        ),
        200,
      );
    });

    test('lote de asignaturas desde un plan: vista previa, existentes y repetidas', async () => {
      const rows = [
        { name: 'Programación I', code: 'sis-112', description: 'Semestre 2' },
        { name: 'Cálculo I', code: 'mat-101', description: 'Semestre 1' },
        { name: 'Cálculo I repetido', code: 'mat-101', description: '' },
      ];
      const preview = await h.json(
        await h.req('subjects/batch', 'POST', { rows, dryRun: true }),
        200,
      );
      assert.deepEqual(
        preview.results.map((r) => r.issue),
        ['exists', null, 'duplicate'],
      );
      assert.equal(preview.ready, 1);
      const done = await h.json(
        await h.req('subjects/batch', 'POST', { rows, dryRun: false }),
        200,
      );
      assert.equal(done.results[1].subject.code, 'mat-101');
      const again = await h.json(
        await h.req('subjects/batch', 'POST', { rows, dryRun: true }),
        200,
      );
      assert.equal(again.ready, 0);
      assert.equal(
        (
          await h.req('subjects/batch', 'POST', {
            rows: [{ name: 'Bad', code: 'BAD CODE', description: '' }],
            dryRun: true,
          })
        ).status,
        400,
      );
    });

    test('resumen de administración: cifras reales, actividad acotada y solo para administración', async () => {
      const r = await h.json(await h.req('courses/summary'), 200);
      const users = await h.owner.query(
        'SELECT count(*) FILTER (WHERE m.activated_at IS NOT NULL)::int AS activated, count(*)::int AS total FROM auluniva.student_accounts a JOIN auluniva.institution_memberships m ON (m.institution_id,m.user_id)=(a.institution_id,a.user_id) WHERE a.active',
      );
      assert.equal(r.totals.students, users.rows[0].total);
      assert.equal(r.totals.studentsActivated, users.rows[0].activated);
      assert.equal(r.totals.courses, (await h.json(await h.req('courses'), 200)).courses.length);
      assert.equal(r.totals.activeCourses, 1);
      assert.equal(r.totals.submitted, 0);
      assert.equal(r.totals.ungraded, 0);
      assert.ok(r.courses.length <= 6);
      assert.ok(r.activity.length > 0 && r.activity.length <= 8);
      assert.ok(
        r.activity.every((a, i) => i === 0 || Date.parse(r.activity[i - 1].at) >= Date.parse(a.at)),
      );
      assert.ok(r.activity.every((a) => !('email' in a)));
      assert.equal((await h.req('courses/summary?x=1')).status, 400);
      for (const cookie of [studentCookie, teacherCookie])
        assert.equal((await h.req('courses/summary', 'GET', undefined, cookie)).status, 403);
      assert.equal((await h.req('courses/summary', 'GET', undefined, '')).status, 401);
    });
    test('nadie sin administración puede invitar, importar, matricular en lote ni importar planes', async () => {
      const calls = [
        ['teaching/directory', { name: 'Intrusa', email: 'x1@example.test' }],
        [
          'teaching/directory/batch',
          { rows: [{ name: 'Intrusa', email: 'x2@example.test' }], dryRun: false },
        ],
        [
          'students/accounts/batch',
          { rows: [{ name: 'Intrusa', email: 'x3@example.test' }], dryRun: false },
        ],
        [
          'students/enrollments/batch',
          { courseId: course.id, emails: ['one@example.test'], dryRun: false },
        ],
        [
          'subjects/batch',
          { rows: [{ name: 'Intrusa', code: 'x-1', description: '' }], dryRun: false },
        ],
        ['courses', { name: 'Intruso', code: 'intruso', description: '' }],
      ];
      for (const cookie of [studentCookie, teacherCookie])
        for (const [path, body] of calls)
          assert.equal((await h.req(path, 'POST', body, cookie)).status, 403, path);
      for (const [path, body] of calls)
        assert.equal((await h.req(path, 'POST', body, '')).status, 401, path);
      const leaked = (
        await h.owner.query(
          "SELECT count(*)::int AS n FROM auluniva.users WHERE email LIKE 'x%@example.test'",
        )
      ).rows[0].n;
      assert.equal(leaked, 0);
      assert.equal(
        (await h.req('teaching/grants?courseId=' + course.id, 'GET', undefined, teacherCookie))
          .status,
        403,
      );
      assert.ok(teacherAccount);
    });
  },
);
