import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';

describe('Integrantes de grupos sin concesiones implícitas', { concurrency: false }, () => {
  const databaseName = `auluniva_test_${randomBytes(6).toString('hex')}`,
    setupKey = randomBytes(32).toString('base64url'),
    webOrigin = 'http://127.0.0.1:3000',
    password = 'Una contraseña para integrantes 2026!';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    admin,
    student,
    staff,
    institution,
    subject,
    course,
    group,
    otherGroup,
    unlinked,
    account,
    pending,
    member,
    foreign,
    created = false;
  const req = (path, method = 'GET', body, cookie = admin, headers = {}) =>
    fetch(`${origin}/api/v1/${path}`, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        Cookie: cookie ?? '',
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const json = async (r, status) => {
    assert.equal(r.status, status, await r.clone().text());
    return r.json();
  };
  const login = async (email) => {
    const r = await req('identity/login', 'POST', { email, password }, '');
    await json(r, 200);
    return r.headers.get('set-cookie').split(';')[0];
  };
  const path = (g = group) => 'academics/groups/' + g.id + '/members';
  const add = (a = account, g = group) => req(path(g), 'POST', { accountId: a.id });
  const update = (r, active, version = r.version, g = group) =>
    req(path(g) + '/' + r.id, 'PATCH', { active, version });
  const editGroup = async (g, active, courseId = g.course?.id ?? null) =>
    (
      await json(
        await req('academics/groups/' + g.id, 'PATCH', {
          name: g.name,
          code: g.code,
          courseId,
          active,
          version: g.version,
        }),
        200,
      )
    ).group;
  before(async () => {
    const ownerUrl = new URL(
        parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL,
      ),
      runtimeUrl = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ownerUrl.href });
    await maintenance.connect();
    assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ownerUrl.pathname, '/' + databaseName);
    await maintenance.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    ownerUrl.pathname = runtimeUrl.pathname = '/' + databaseName;
    await migrate(ownerUrl.href);
    owner = new Client({ connectionString: ownerUrl.href });
    runtime = new Client({ connectionString: runtimeUrl.href });
    await owner.connect();
    await runtime.connect();
    Object.assign(process.env, {
      DATABASE_URL: runtimeUrl.href,
      SETUP_TOKEN: setupKey,
      WEB_ORIGIN: webOrigin,
      NODE_ENV: 'test',
    });
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
    await json(
      await req(
        'installation/institution',
        'POST',
        { name: 'Group membership test', code: 'group-members-test' },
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
    institution = (await json(await req('identity/session'), 200)).institution.id;
    subject = (
      await json(
        await req('subjects', 'POST', {
          name: 'Creative practice',
          code: 'creative',
          description: '',
        }),
        201,
      )
    ).subject;
    course = (
      await json(
        await req('courses', 'POST', {
          name: 'Shared course',
          code: 'shared',
          description: 'Existing content',
        }),
        201,
      )
    ).course;
    const makeGroup = async (code, linked = true) =>
      (
        await json(
          await req('academics/groups', 'POST', {
            name: 'Group ' + code,
            code,
            subjectId: subject.id,
            periodId: null,
            courseId: linked ? course.id : null,
          }),
          201,
        )
      ).group;
    group = await makeGroup('morning');
    otherGroup = await makeGroup('afternoon');
    unlinked = await makeGroup('unlinked', false);
    const invitation = await json(
      await req('students/accounts', 'POST', {
        name: 'Jamie Ω 学生',
        email: 'student@example.test',
      }),
      201,
    );
    account = invitation.account;
    await json(
      await req('students/activate', 'POST', { token: invitation.invitation.token, password }, ''),
      200,
    );
    student = await login('student@example.test');
    pending = (
      await json(
        await req('students/accounts', 'POST', {
          name: 'Taylor pending',
          email: 'pending@example.test',
        }),
        201,
      )
    ).account;
    const unit = (
      await json(
        await req('organization/units', 'POST', {
          name: 'Team',
          code: 'team',
          kind: 'Area',
          parentId: null,
        }),
        201,
      )
    ).unit;
    const director = await json(
      await req('responsibilities', 'POST', {
        name: 'Director',
        email: 'director@example.test',
        unitId: unit.id,
        title: 'Director',
        capabilities: ['organization:read', 'teacher:read', 'teacher:manage'],
        includeDescendants: true,
      }),
      201,
    );
    await json(
      await req(
        'responsibilities/activate',
        'POST',
        { token: director.invitation.token, password },
        '',
      ),
      200,
    );
    staff = await login('director@example.test');
    const fi = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-members') RETURNING id",
      )
    ).rows[0].id;
    const fs = (
      await owner.query(
        "INSERT INTO auluniva.subjects(institution_id,name,code) VALUES($1,'Secret subject','secret') RETURNING id",
        [fi],
      )
    ).rows[0].id;
    const fg = (
      await owner.query(
        "INSERT INTO auluniva.teaching_groups(institution_id,subject_id,name,code) VALUES($1,$2,'Secret group','secret') RETURNING id",
        [fi, fs],
      )
    ).rows[0].id;
    const fu = (
      await owner.query(
        "INSERT INTO auluniva.users(name,email,password_hash) SELECT 'Secret student','secret@example.test',password_hash FROM auluniva.users WHERE id=$1 RETURNING id",
        [account.userId],
      )
    ).rows[0].id;
    await owner.query(
      "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role) VALUES($1,$2,'student')",
      [fi, fu],
    );
    const fa = (
      await owner.query(
        'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
        [fi, fu],
      )
    ).rows[0].id;
    foreign = { institution: fi, group: fg, account: fa };
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  test('sesión y capacidades explícitas, protección CSRF y comprobación dentro del servicio', async () => {
    assert.equal((await req(path(), 'GET', undefined, '')).status, 401);
    for (const cookie of [staff, student]) {
      assert.equal((await req(path(), 'GET', undefined, cookie)).status, 403);
      assert.equal((await req(path(), 'POST', { accountId: account.id }, cookie)).status, 403);
    }
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (await req(path(), 'POST', { accountId: account.id }, admin, headers)).status,
        403,
      );
    const { GroupMembersService } =
      await import('../dist/modules/academics/group-members.service.js');
    await assert.rejects(
      app.get(GroupMembersService).add(staff.split('=').slice(1).join('='), group.id, account.id),
      (e) => e.getStatus() === 403,
    );
    const session = await json(await req('identity/session'), 200);
    assert.ok(session.permissions.includes('group:members:read'));
    assert.ok(session.permissions.includes('group:members:manage'));
  });
  test('contratos estrictos: UUID, curso/rol/institución inyectados, consultas y versiones', async () => {
    for (const b of [
      { accountId: 'bad' },
      { accountId: account.id, institutionId: institution },
      { accountId: account.id, courseId: course.id },
      { accountId: account.id, active: true },
      { accountId: [account.id] },
      null,
    ])
      assert.equal((await req(path(), 'POST', b)).status, 400);
    for (const q of [
      'after=bad',
      'accountId=' + account.id,
      'after=' + randomUUID() + '&after=' + randomUUID(),
    ])
      assert.equal((await req(path() + '?' + q)).status, 400);
    assert.equal((await req('academics/groups/bad/members')).status, 400);
    assert.equal(
      (await req(path() + '?after=' + randomUUID(), 'POST', { accountId: account.id })).status,
      400,
    );
    for (const b of [
      { active: true, version: 0 },
      { active: 'true', version: 1 },
      { active: true, version: 1, groupId: group.id },
      { active: true, version: 2147483647 },
    ])
      assert.equal((await req(path() + '/' + randomUUID(), 'PATCH', b)).status, 400);
  });
  test('referencias ajenas y ausentes son indistinguibles y no exponen directorios', async () => {
    assert.deepEqual(
      await json(await req('academics/groups/' + foreign.group + '/members'), 404),
      await json(await req('academics/groups/' + randomUUID() + '/members'), 404),
    );
    assert.deepEqual(
      await json(await add({ id: foreign.account }), 404),
      await json(await add({ id: randomUUID() }), 404),
    );
    const foreignMember = (
      await owner.query(
        'INSERT INTO auluniva.teaching_group_members(institution_id,group_id,account_id) VALUES($1,$2,$3) RETURNING id',
        [foreign.institution, foreign.group, foreign.account],
      )
    ).rows[0];
    assert.deepEqual(
      await json(await update({ ...foreignMember, version: 1 }, false), 404),
      await json(await update({ id: randomUUID(), version: 1 }, false), 404),
    );
    assert.doesNotMatch(
      JSON.stringify(await json(await req(path()), 200)),
      /Secret|secret@example|institution_id/,
    );
  });
  test('agregar no matricula; pendientes se conservan y cada grupo tiene su propia pertenencia', async () => {
    member = (await json(await add(), 201)).member;
    assert.equal(member.name, 'Jamie Ω 学生');
    assert.equal(member.courseAccess, 'not-enrolled');
    assert.equal(member.version, 1);
    assert.equal(
      (await owner.query('SELECT count(*)::int AS n FROM auluniva.course_enrollments')).rows[0].n,
      0,
    );
    assert.equal((await req('courses/' + course.id, 'GET', undefined, student)).status, 404);
    const p = (await json(await add(pending), 201)).member;
    assert.equal(p.courseAccess, 'activation-pending');
    const u = (await json(await add(account, unlinked), 201)).member;
    assert.equal(u.courseAccess, 'no-course');
    await json(await add(account, otherGroup), 201);
    assert.equal((await add()).status, 409);
    const page = await json(await req(path()), 200);
    assert.equal(page.group.course.id, course.id);
    assert.equal(page.members.length, 2);
    assert.equal((await update(member, false, 1, otherGroup)).status, 404);
  });
  test('matrícula independiente: retirar pertenencia o desactivar grupo no quita acceso ni altera otros grupos', async () => {
    const enrollment = (
      await json(
        await req('students/enrollments', 'POST', { accountId: account.id, courseId: course.id }),
        201,
      )
    ).enrollment;
    member = (await json(await update(member, false), 200)).member;
    assert.equal(member.courseAccess, 'available');
    assert.equal(member.active, false);
    assert.equal((await req('courses/' + course.id, 'GET', undefined, student)).status, 200);
    assert.deepEqual(
      (await json(await req('students/enrollments?courseId=' + course.id), 200)).enrollments[0],
      enrollment,
    );
    assert.equal((await json(await req(path(otherGroup)), 200)).members[0].active, true);
    group = await editGroup(group, false);
    assert.equal((await req('courses/' + course.id, 'GET', undefined, student)).status, 200);
    assert.equal((await update(member, true)).status, 409);
    assert.equal((await add(pending, group)).status, 409);
    group = await editGroup(group, true);
    member = (await json(await update(member, true), 200)).member;
    await json(
      await req('students/enrollments/' + enrollment.id, 'PATCH', {
        active: false,
        version: enrollment.version,
      }),
      200,
    );
    assert.equal(
      (await json(await req(path()), 200)).members.find((m) => m.id === member.id).courseAccess,
      'enrollment-inactive',
    );
    assert.equal((await req('courses/' + course.id, 'GET', undefined, student)).status, 404);
    await json(
      await req('students/enrollments/' + enrollment.id, 'PATCH', {
        active: true,
        version: enrollment.version + 1,
      }),
      200,
    );
    unlinked = await editGroup(unlinked, true, course.id);
    assert.equal((await json(await req(path(unlinked)), 200)).members[0].courseAccess, 'available');
  });
  test('suspensión de cuenta y concurrencia: estados vivos, un ganador, no sobrescribir cambios', async () => {
    let a = (
      await json(
        await req('students/accounts/' + account.id, 'PATCH', {
          active: false,
          version: account.version,
        }),
        200,
      )
    ).account;
    assert.equal(
      (await json(await req(path()), 200)).members.find((m) => m.id === member.id).courseAccess,
      'account-inactive',
    );
    assert.equal((await update(member, true)).status, 409);
    assert.equal((await add(account, { id: unlinked.id })).status, 409);
    member = (await json(await update(member, false), 200)).member;
    a = (
      await json(
        await req('students/accounts/' + a.id, 'PATCH', { active: true, version: a.version }),
        200,
      )
    ).account;
    account = a;
    student = await login('student@example.test');
    const results = await Promise.all([update(member, true), update(member, true)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    member = (await json(await req(path()), 200)).members.find((m) => m.id === member.id);
    assert.equal(member.active, true);
    assert.equal((await update(member, false, 1)).status, 409);
  });
  let enrollmentGroup, enrollmentCourse, enrollmentMember, enrollmentPending, enrollmentPeer;
  const review = async (g, a = account) => {
    const p = await json(await req(path(g)), 200),
      m = p.members.find((m) => m.accountId === a.id);
    assert.ok(m);
    return {
      member: m,
      body: {
        courseId: p.group.course?.id ?? course.id,
        groupVersion: p.group.version,
        memberVersion: m.version,
        enrollment: m.enrollment ? { id: m.enrollment.id, version: m.enrollment.version } : null,
      },
    };
  };
  const confirm = (g, m, body, cookie = admin, headers = {}) =>
    req(path(g) + '/' + m.id + '/enrollment', 'POST', body, cookie, headers);
  test('matrícula desde grupo: contrato estricto, CSRF y autorización de guard y servicio', async () => {
    enrollmentCourse = (
      await json(
        await req('courses', 'POST', {
          name: 'Reviewed group course',
          code: 'reviewed-enrollment',
          description: 'Explicit access',
        }),
        201,
      )
    ).course;
    const make = async (code, courseId) =>
      (
        await json(
          await req('academics/groups', 'POST', {
            name: 'Reviewed ' + code,
            code,
            subjectId: subject.id,
            periodId: null,
            courseId,
          }),
          201,
        )
      ).group;
    enrollmentGroup = await make('enrollment-source', enrollmentCourse.id);
    enrollmentPeer = await make('enrollment-peer', enrollmentCourse.id);
    enrollmentMember = (await json(await add(account, enrollmentGroup), 201)).member;
    await json(await add(account, enrollmentPeer), 201);
    enrollmentPending = (await json(await add(pending, enrollmentGroup), 201)).member;
    const { body } = await review(enrollmentGroup);
    assert.equal((await confirm(enrollmentGroup, enrollmentMember, body, '')).status, 401);
    for (const cookie of [staff, student])
      assert.equal((await confirm(enrollmentGroup, enrollmentMember, body, cookie)).status, 403);
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (await confirm(enrollmentGroup, enrollmentMember, body, admin, headers)).status,
        403,
      );
    for (const b of [
      { ...body, courseId: 'bad' },
      { ...body, groupVersion: 0 },
      { ...body, memberVersion: '1' },
      { ...body, enrollment: undefined },
      { ...body, enrollment: { id: randomUUID(), version: 0 } },
      { ...body, enrollment: { id: randomUUID(), version: 1, active: true } },
      { ...body, accountId: account.id },
      { ...body, institutionId: institution },
      { ...body, role: 'administrator' },
    ])
      assert.equal((await confirm(enrollmentGroup, enrollmentMember, b)).status, 400);
    assert.equal(
      (
        await req(
          path(enrollmentGroup) + '/' + enrollmentMember.id + '/enrollment?after=' + randomUUID(),
          'POST',
          body,
        )
      ).status,
      400,
    );
    const { GroupMembersService } =
      await import('../dist/modules/academics/group-members.service.js');
    await assert.rejects(
      app
        .get(GroupMembersService)
        .enroll(staff.split('=').slice(1).join('='), enrollmentGroup.id, enrollmentMember.id, body),
      (e) => e.getStatus() === 403,
    );
    assert.ok(
      (await json(await req('identity/session'), 200)).permissions.includes(
        'group:enrollment:manage',
      ),
    );
  });
  test('confirmación crea una sola matrícula auditada, da acceso y no modifica pertenencias', async () => {
    const { body } = await review(enrollmentGroup),
      before = await json(await req(path(enrollmentGroup)), 200);
    assert.equal(
      (await req('courses/' + enrollmentCourse.id, 'GET', undefined, student)).status,
      404,
    );
    enrollmentMember = (await json(await confirm(enrollmentGroup, enrollmentMember, body), 200))
      .member;
    assert.equal(enrollmentMember.enrollment.active, true);
    assert.equal(enrollmentMember.enrollment.version, 1);
    assert.equal(enrollmentMember.courseAccess, 'available');
    assert.equal(enrollmentMember.version, 1);
    assert.equal(
      (await req('courses/' + enrollmentCourse.id, 'GET', undefined, student)).status,
      200,
    );
    const e = (
      await owner.query('SELECT * FROM auluniva.student_events WHERE enrollment_id=$1', [
        enrollmentMember.enrollment.id,
      ])
    ).rows[0];
    assert.equal(e.action, 'enrollment.created');
    assert.deepEqual(e.changes.source, {
      groupId: enrollmentGroup.id,
      memberId: enrollmentMember.id,
    });
    assert.doesNotMatch(JSON.stringify(e.changes), /Jamie|example|password|token/);
    assert.equal((await confirm(enrollmentGroup, enrollmentMember, body)).status, 409);
    const fresh = await review(enrollmentGroup);
    assert.equal((await confirm(enrollmentGroup, fresh.member, fresh.body)).status, 409);
    const peer = await review(enrollmentPeer);
    assert.equal(peer.member.enrollment.id, enrollmentMember.enrollment.id);
    assert.equal((await confirm(enrollmentPeer, peer.member, peer.body)).status, 409);
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.course_enrollments WHERE institution_id=$1 AND course_id=$2 AND account_id=$3',
          [institution, enrollmentCourse.id, account.id],
        )
      ).rows[0].n,
      1,
    );
    assert.deepEqual((await json(await req(path(enrollmentGroup)), 200)).group, before.group);
    const withdrawn = (
      await json(
        await update(enrollmentMember, false, enrollmentMember.version, enrollmentGroup),
        200,
      )
    ).member;
    assert.equal(withdrawn.enrollment.id, enrollmentMember.enrollment.id);
    assert.equal(withdrawn.enrollment.active, true);
    assert.equal(
      (await req('courses/' + enrollmentCourse.id, 'GET', undefined, student)).status,
      200,
    );
    enrollmentMember = (
      await json(await update(withdrawn, true, withdrawn.version, enrollmentGroup), 200)
    ).member;
  });
  test('matrícula pendiente prepara acceso sin activar la cuenta; restauración conserva identidad y controla concurrencia', async () => {
    const pendingReview = await review(enrollmentGroup, pending);
    enrollmentPending = (
      await json(await confirm(enrollmentGroup, pendingReview.member, pendingReview.body), 200)
    ).member;
    assert.equal(enrollmentPending.enrollment.active, true);
    assert.equal(enrollmentPending.courseAccess, 'activation-pending');
    assert.equal(
      (
        await owner.query(
          'SELECT activated_at FROM auluniva.institution_memberships WHERE institution_id=$1 AND user_id=$2',
          [institution, pending.userId],
        )
      ).rows[0].activated_at,
      null,
    );
    await json(
      await req('students/enrollments/' + enrollmentMember.enrollment.id, 'PATCH', {
        active: false,
        version: enrollmentMember.enrollment.version,
      }),
      200,
    );
    const r = await review(enrollmentGroup);
    assert.equal(r.member.enrollment.active, false);
    assert.equal(
      (await req('courses/' + enrollmentCourse.id, 'GET', undefined, student)).status,
      404,
    );
    const results = await Promise.all([
      confirm(enrollmentGroup, r.member, r.body),
      confirm(enrollmentGroup, r.member, r.body),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    enrollmentMember = (await review(enrollmentGroup)).member;
    assert.equal(enrollmentMember.enrollment.id, r.member.enrollment.id);
    assert.equal(enrollmentMember.enrollment.version, r.member.enrollment.version + 1);
    assert.equal(enrollmentMember.version, r.member.version);
    assert.equal(
      (await req('courses/' + enrollmentCourse.id, 'GET', undefined, student)).status,
      200,
    );
  });
  test('referencias ajenas o ausentes y curso inyectado no pueden conceder acceso', async () => {
    const r = await review(enrollmentGroup);
    assert.deepEqual(
      await json(await confirm({ id: foreign.group }, r.member, r.body), 404),
      await json(await confirm({ id: randomUUID() }, r.member, r.body), 404),
    );
    const fm = (
      await owner.query(
        'SELECT id FROM auluniva.teaching_group_members WHERE institution_id=$1 AND group_id=$2',
        [foreign.institution, foreign.group],
      )
    ).rows[0];
    assert.deepEqual(
      await json(await confirm(enrollmentGroup, fm, r.body), 404),
      await json(await confirm(enrollmentGroup, { id: randomUUID() }, r.body), 404),
    );
    assert.equal((await confirm(enrollmentPeer, r.member, r.body)).status, 404);
    for (const courseId of [course.id, randomUUID(), foreign.account])
      assert.equal((await confirm(enrollmentGroup, r.member, { ...r.body, courseId })).status, 409);
    const g = (
      await json(
        await req('academics/groups', 'POST', {
          name: 'No course',
          code: 'no-enrollment-course',
          subjectId: subject.id,
          periodId: null,
          courseId: null,
        }),
        201,
      )
    ).group;
    const m = (await json(await add(account, g), 201)).member;
    assert.equal(
      (
        await confirm(g, m, {
          courseId: enrollmentCourse.id,
          groupVersion: g.version,
          memberVersion: m.version,
          enrollment: null,
        })
      ).status,
      409,
    );
  });
  test('grupo, pertenencia, cuenta y versión de matrícula se revalidan al confirmar', async () => {
    await json(
      await req('students/enrollments/' + enrollmentMember.enrollment.id, 'PATCH', {
        active: false,
        version: enrollmentMember.enrollment.version,
      }),
      200,
    );
    let r = await review(enrollmentGroup);
    for (const change of [
      { groupVersion: r.body.groupVersion + 1 },
      { memberVersion: r.body.memberVersion + 1 },
      { enrollment: null },
      { enrollment: { id: randomUUID(), version: r.body.enrollment.version } },
      { enrollment: { id: r.body.enrollment.id, version: r.body.enrollment.version + 1 } },
    ])
      assert.equal(
        (await confirm(enrollmentGroup, r.member, { ...r.body, ...change })).status,
        409,
      );
    let m = (await json(await update(r.member, false, r.member.version, enrollmentGroup), 200))
      .member;
    assert.equal((await confirm(enrollmentGroup, r.member, r.body)).status, 409);
    m = (await json(await update(m, true, m.version, enrollmentGroup), 200)).member;
    r = await review(enrollmentGroup);
    enrollmentGroup = await editGroup(enrollmentGroup, false);
    assert.equal((await confirm(enrollmentGroup, r.member, r.body)).status, 409);
    enrollmentGroup = await editGroup(enrollmentGroup, true);
    assert.equal((await confirm(enrollmentGroup, r.member, r.body)).status, 409);
    r = await review(enrollmentGroup);
    account = (
      await json(
        await req('students/accounts/' + account.id, 'PATCH', {
          active: false,
          version: account.version,
        }),
        200,
      )
    ).account;
    assert.equal((await confirm(enrollmentGroup, r.member, r.body)).status, 409);
    account = (
      await json(
        await req('students/accounts/' + account.id, 'PATCH', {
          active: true,
          version: account.version,
        }),
        200,
      )
    ).account;
    student = await login('student@example.test');
    const saved = (await review(enrollmentGroup)).member;
    assert.equal(saved.enrollment.active, false);
    enrollmentMember = saved;
  });
  test('fallo de auditoría revierte creación y restauración sin modificar el grupo', async () => {
    const extra = (
      await json(
        await req('students/accounts', 'POST', {
          name: 'Extra student',
          email: 'enrollment-rollback@example.test',
        }),
        201,
      )
    ).account;
    await json(await add(extra, enrollmentGroup), 201);
    const addReview = await review(enrollmentGroup, extra),
      restoreReview = await review(enrollmentGroup);
    await owner.query('REVOKE INSERT ON auluniva.student_events FROM auluniva_app');
    try {
      assert.equal((await confirm(enrollmentGroup, addReview.member, addReview.body)).status, 503);
      assert.equal(
        (await confirm(enrollmentGroup, restoreReview.member, restoreReview.body)).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.student_events TO auluniva_app');
    }
    assert.equal((await review(enrollmentGroup, extra)).member.enrollment, null);
    assert.deepEqual((await review(enrollmentGroup)).member, restoreReview.member);
  });
  test('revocar sesión mientras espera el bloqueo también impide matricular desde grupo', async () => {
    const r = await review(enrollmentGroup);
    await owner.query('BEGIN');
    let response;
    try {
      await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      response = confirm(enrollmentGroup, r.member, r.body);
      let waiting = false;
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline) {
        waiting = !!(
          await owner.query(
            "SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted AND database=(SELECT oid FROM pg_database WHERE datname=current_database())",
          )
        ).rowCount;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 25));
      }
      assert.equal(waiting, true);
      await owner.query(
        "DELETE FROM auluniva.sessions WHERE institution_id=$1 AND user_id=(SELECT id FROM auluniva.users WHERE email='admin@example.test')",
        [institution],
      );
      await owner.query('COMMIT');
      assert.equal((await response).status, 401);
    } finally {
      await owner.query('ROLLBACK');
      if (response) await response;
    }
    admin = await login('admin@example.test');
    assert.deepEqual((await review(enrollmentGroup)).member, r.member);
  });
  test('paginación acotada dentro del grupo y sin duplicados ni miembros de otros grupos', async () => {
    for (let n = 0; n < 22; n++) {
      const u = (
        await owner.query(
          'INSERT INTO auluniva.users(name,email,password_hash) SELECT $2,$3,password_hash FROM auluniva.users WHERE id=$1 RETURNING id',
          [account.userId, 'Page ' + n, `page-${n}@example.test`],
        )
      ).rows[0].id;
      await owner.query(
        "INSERT INTO auluniva.institution_memberships(institution_id,user_id,role) VALUES($1,$2,'student')",
        [institution, u],
      );
      const a = (
        await owner.query(
          'INSERT INTO auluniva.student_accounts(institution_id,user_id) VALUES($1,$2) RETURNING id',
          [institution, u],
        )
      ).rows[0].id;
      await owner.query(
        'INSERT INTO auluniva.teaching_group_members(institution_id,group_id,account_id) VALUES($1,$2,$3)',
        [institution, group.id, a],
      );
    }
    const ids = [];
    let after = null;
    do {
      const p = await json(await req(path() + (after ? '?after=' + after : '')), 200);
      assert.ok(p.members.length <= 20);
      ids.push(...p.members.map((m) => m.id));
      after = p.nextCursor;
    } while (after);
    assert.equal(ids.length, 24);
    assert.equal(new Set(ids).size, 24);
    assert.equal((await json(await req(path(otherGroup)), 200)).members.length, 1);
  });
  const savedMember = async () => {
    let after = null;
    do {
      const page = await json(await req(path() + (after ? '?after=' + after : '')), 200);
      const row = page.members.find((m) => m.id === member.id);
      if (row) return row;
      after = page.nextCursor;
    } while (after);
    assert.fail('La pertenencia guardada no aparece en ninguna página');
  };
  test('auditoría sin datos personales, rollback atómico, FK y privilegios mínimos', async () => {
    const events = (
      await owner.query(
        'SELECT * FROM auluniva.group_member_events WHERE member_id=$1 ORDER BY occurred_at',
        [member.id],
      )
    ).rows;
    assert.equal(events[0].action, 'member.added');
    assert.ok(events.length >= 5);
    assert.doesNotMatch(
      JSON.stringify(events.map((e) => e.changes)),
      /Jamie|example|token|password|email/,
    );
    await owner.query('REVOKE INSERT ON auluniva.group_member_events FROM auluniva_app');
    try {
      assert.equal((await update(member, false)).status, 503);
      assert.equal((await add(pending, otherGroup)).status, 503);
    } finally {
      await owner.query('GRANT INSERT ON auluniva.group_member_events TO auluniva_app');
    }
    assert.deepEqual(await savedMember(), member);
    assert.equal(
      (
        await owner.query(
          'SELECT count(*)::int AS n FROM auluniva.teaching_group_members WHERE group_id=$1 AND account_id=$2',
          [otherGroup.id, pending.id],
        )
      ).rows[0].n,
      0,
    );
    for (const sql of [
      'DELETE FROM auluniva.teaching_group_members',
      'UPDATE auluniva.teaching_group_members SET group_id=group_id',
      'UPDATE auluniva.teaching_group_members SET account_id=account_id',
      'UPDATE auluniva.teaching_group_members SET institution_id=institution_id',
      'SELECT * FROM auluniva.group_member_events',
      'UPDATE auluniva.group_member_events SET action=action',
      'DELETE FROM auluniva.group_member_events',
    ])
      await assert.rejects(runtime.query(sql), (e) => e.code === '42501');
    for (const [g, a] of [
      [foreign.group, account.id],
      [group.id, foreign.account],
    ])
      await assert.rejects(
        owner.query(
          'INSERT INTO auluniva.teaching_group_members(institution_id,group_id,account_id) VALUES($1,$2,$3)',
          [institution, g, a],
        ),
        (e) => e.code === '23503',
      );
  });
  test('revocación mientras espera el bloqueo impide guardar; persistencia al reiniciar', async () => {
    await owner.query('BEGIN');
    let response;
    try {
      await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
        institution,
      ]);
      response = update(member, false);
      let waiting = false;
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline) {
        waiting = !!(
          await owner.query(
            "SELECT 1 FROM pg_locks WHERE locktype='advisory' AND NOT granted AND database=(SELECT oid FROM pg_database WHERE datname=current_database())",
          )
        ).rowCount;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 25));
      }
      assert.equal(waiting, true);
      await owner.query('DELETE FROM auluniva.sessions');
      await owner.query('COMMIT');
      assert.equal((await response).status, 401);
    } finally {
      await owner.query('ROLLBACK');
      if (response) await response;
    }
    await app.close();
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
    admin = await login('admin@example.test');
    assert.deepEqual(await savedMember(), member);
  });
});
