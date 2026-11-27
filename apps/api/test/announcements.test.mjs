import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { migrate } from '../scripts/migrate.mjs';
describe('Anuncios y autorización por curso', { concurrency: false }, () => {
  const databaseName = 'auluniva_test_' + randomBytes(6).toString('hex'),
    password = 'Anuncios con permisos propios 2026!',
    setupKey = randomBytes(32).toString('base64url'),
    webOrigin = 'http://127.0.0.1:3000';
  let maintenance,
    owner,
    runtime,
    app,
    origin,
    created = false,
    admin,
    editor,
    reader,
    institution,
    course,
    otherCourse,
    foreignCourse,
    grant,
    account,
    announcement;
  const request = (path, method = 'GET', body, auth = admin, headers = {}) =>
    fetch(origin + '/api/v1/' + path, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        Cookie: auth ?? '',
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const json = async (r, status) => {
    assert.equal(r.status, status, await r.clone().text());
    return r.json();
  };
  const login = async (email) => {
    const r = await request('identity/login', 'POST', { email, password }, '');
    await json(r, 200);
    return r.headers.get('set-cookie').split(';')[0];
  };
  const base = (c = course) => 'courses/' + c.id + '/announcements';
  const edit = (r, changes = {}) => ({
    title: r.title,
    body: r.body,
    active: r.active,
    version: r.version,
    ...changes,
  });
  const start = async () => {
    const { AppModule } = await import('../dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  };
  const changeGrant = async (caps) => {
    grant = (
      await json(
        await request('teaching/grants/' + grant.id, 'PATCH', {
          capabilities: caps,
          active: true,
          version: grant.version,
        }),
        200,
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
      await request(
        'installation/institution',
        'POST',
        { name: 'Announcements test', code: 'announcements-test' },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    await json(
      await request(
        'identity/administrator',
        'POST',
        { name: 'Admin', email: 'admin@example.test', password },
        '',
        { Authorization: 'Bearer ' + setupKey },
      ),
      201,
    );
    admin = await login('admin@example.test');
    institution = (await json(await request('identity/session'), 200)).institution.id;
    const unit = (
      await json(
        await request('organization/units', 'POST', { name: 'Team', code: 'team', kind: 'Area' }),
        201,
      )
    ).unit;
    for (const [name, email] of [
      ['Editor', 'editor@example.test'],
      ['Reader', 'reader@example.test'],
    ]) {
      const t = (
        await json(
          await request('teachers', 'POST', { name, unitId: unit.id, email: null, category: '' }),
          201,
        )
      ).teacher;
      const a = await json(
        await request('teaching/accounts', 'POST', { teacherId: t.id, email }),
        201,
      );
      await json(
        await request('teaching/activate', 'POST', { token: a.invitation.token, password }, ''),
        200,
      );
      if (name === 'Editor') {
        editor = await login(email);
        account = a.account;
      } else reader = { cookie: await login(email), account: a.account };
    }
    const make = async (code) =>
      (
        await json(
          await request('courses', 'POST', { name: 'Course ' + code, code, description: '' }),
          201,
        )
      ).course;
    course = await make('announcements');
    otherCourse = await make('other');
    grant = (
      await json(
        await request('teaching/grants', 'POST', {
          accountId: account.id,
          courseId: course.id,
          capabilities: ['course:read', 'course:update'],
        }),
        201,
      )
    ).grant;
    await json(
      await request('teaching/grants', 'POST', {
        accountId: account.id,
        courseId: otherCourse.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    await json(
      await request('teaching/grants', 'POST', {
        accountId: reader.account.id,
        courseId: course.id,
        capabilities: ['course:read'],
      }),
      201,
    );
    const fi = (
      await owner.query(
        "INSERT INTO auluniva.institutions(name,code) VALUES('Foreign','foreign-announcements') RETURNING id",
      )
    ).rows[0].id;
    foreignCourse = {
      id: (
        await owner.query(
          "INSERT INTO auluniva.courses(institution_id,name,code) VALUES($1,'Private foreign','private') RETURNING id",
          [fi],
        )
      ).rows[0].id,
    };
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query(`DROP DATABASE "${databaseName}"`);
    await maintenance?.end();
  });
  test('sesión, CSRF y permiso independiente; presentación no implica anuncios', async () => {
    for (const [method, body] of [
      ['GET', undefined],
      ['POST', { title: 'Test', body: 'Hello' }],
    ])
      assert.equal((await request(base(), method, body, '')).status, 401);
    assert.equal(
      (await request(base(), 'POST', { title: 'Test', body: 'Hello' }, editor)).status,
      403,
    );
    assert.equal((await request('courses/' + course.id, 'GET', undefined, editor)).status, 200);
    const previous = (
      await json(await request('courses/' + course.id, 'GET', undefined, editor), 200)
    ).course;
    assert.ok(previous.permissions.includes('course:update'));
    assert.ok(!previous.permissions.includes('announcement:manage'));
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal(
        (await request(base(), 'POST', { title: 'Test', body: 'Hello' }, admin, headers)).status,
        403,
      );
    await changeGrant(['course:read', 'announcement:manage']);
    const now = (await json(await request('courses/' + course.id, 'GET', undefined, editor), 200))
      .course;
    assert.ok(now.permissions.includes('announcement:manage'));
    assert.ok(!now.permissions.includes('course:update'));
  });
  test('validación estricta Unicode, límites, versiones y contexto no editable', async () => {
    for (const bad of [
      { title: 'x', body: 'ok' },
      { title: 'Test', body: '' },
      { title: 'Test', body: 'x'.repeat(8001) },
      { title: 'x'.repeat(161), body: 'ok' },
      { title: 'Test\nwrong', body: 'ok' },
      { title: 'Test', body: 'bad\u0000' },
      { title: 'Test', body: 'bad\u202e' },
      [],
      { title: 'Test', body: 'ok', active: false },
      { title: 'Test', body: 'ok', institutionId: institution },
      { title: 'Test', body: 'ok', actorId: randomUUID() },
    ])
      assert.equal((await request(base(), 'POST', bad, editor)).status, 400);
    for (const q of [
      '?after=bad',
      '?publishedOnly=false',
      '?publishedOnly=true&publishedOnly=true',
      '?role=administrator',
    ])
      assert.equal((await request(base() + q)).status, 400);
    assert.equal(
      (
        await request(
          base() + '?after=' + randomUUID(),
          'POST',
          { title: 'Test', body: 'ok' },
          editor,
        )
      ).status,
      400,
    );
  });
  test('publica texto literal, devuelve contrato mínimo y evento sin duplicar contenido', async () => {
    const body = 'مرحبا 世界\n<script>alert("literal")</script> & <img src=x onerror=alert(1)> 👩🏽‍🏫';
    const r = await request(base(), 'POST', { title: 'Bienvenidos 世界', body }, editor);
    assert.match(r.headers.get('cache-control'), /no-store/);
    announcement = (await json(r, 201)).announcement;
    assert.equal(announcement.body, body);
    assert.equal(announcement.active, true);
    assert.deepEqual(Object.keys(announcement).sort(), [
      'active',
      'body',
      'createdAt',
      'format',
      'id',
      'title',
      'updatedAt',
      'version',
    ]);
    const event = (
      await owner.query('SELECT * FROM auluniva.announcement_events WHERE announcement_id=$1', [
        announcement.id,
      ])
    ).rows[0];
    assert.equal(event.actor_user_id, account.userId);
    assert.equal(event.institution_id, institution);
    assert.doesNotMatch(JSON.stringify(event.changes), /literal|password|token|email/);
    const page = await json(await request(base(), 'GET', undefined, reader.cookie), 200);
    assert.equal(page.announcements[0].body, body);
  });
  test('no cruza curso ni institución ni permite actuar con capacidad de otro curso', async () => {
    for (const c of [otherCourse, foreignCourse, { id: randomUUID() }]) {
      const r = await request(base(c), 'POST', { title: 'Bad', body: 'Must not appear' }, editor);
      assert.equal(r.status, 404);
      assert.doesNotMatch(await r.text(), /Private foreign/);
    }
    assert.equal(
      (await request(base(otherCourse) + '/' + announcement.id, 'PATCH', edit(announcement)))
        .status,
      404,
    );
    assert.equal((await request(base(foreignCourse), 'GET', undefined, editor)).status, 404);
    assert.equal(
      (await request(base() + '/' + announcement.id, 'PATCH', edit(announcement), reader.cookie))
        .status,
      403,
    );
    for (const extra of [
      { courseId: otherCourse.id },
      { id: randomUUID() },
      { version: 0 },
      { version: 1.5 },
      { active: 'false' },
    ])
      assert.equal(
        (
          await request(
            base() + '/' + announcement.id,
            'PATCH',
            { ...edit(announcement), ...extra },
            editor,
          )
        ).status,
        400,
      );
    for (const method of ['PUT', 'DELETE'])
      assert.equal((await request(base() + '/' + announcement.id, method, {}, editor)).status, 404);
  });
  test('edita y archiva sin borrar; lectura y vista publicada excluyen archivados', async () => {
    announcement = (
      await json(
        await request(
          base() + '/' + announcement.id,
          'PATCH',
          edit(announcement, { title: 'Updated', active: false }),
          editor,
        ),
        200,
      )
    ).announcement;
    assert.equal(announcement.version, 2);
    assert.equal(
      (await json(await request(base(), 'GET', undefined, reader.cookie), 200)).announcements
        .length,
      0,
    );
    assert.equal(
      (await json(await request(base() + '?publishedOnly=true', 'GET', undefined, editor), 200))
        .announcements.length,
      0,
    );
    assert.equal(
      (await json(await request(base(), 'GET', undefined, editor), 200)).announcements[0].active,
      false,
    );
    announcement = (
      await json(
        await request(
          base() + '/' + announcement.id,
          'PATCH',
          edit(announcement, { active: true }),
          editor,
        ),
        200,
      )
    ).announcement;
    assert.equal(
      (await json(await request(base(), 'GET', undefined, reader.cookie), 200)).announcements
        .length,
      1,
    );
  });
  test('filtra antes de paginar, ordena fecha/id, sin contenido ajeno o archivado', async () => {
    const ids = [];
    for (let n = 0; n < 24; n++) {
      const a = (
        await owner.query(
          "INSERT INTO auluniva.course_announcements(institution_id,course_id,title,body,active,created_at) VALUES($1,$2,'Published','Visible',true,'2026-01-01') RETURNING id",
          [institution, course.id],
        )
      ).rows[0].id;
      ids.push(a);
    }
    for (let n = 0; n < 22; n++)
      await owner.query(
        "INSERT INTO auluniva.course_announcements(institution_id,course_id,title,body,active) VALUES($1,$2,'Archived private','Hidden content',false)",
        [institution, course.id],
      );
    const a = await json(await request(base(), 'GET', undefined, reader.cookie), 200),
      b = await json(
        await request(base() + '?after=' + a.nextCursor, 'GET', undefined, reader.cookie),
        200,
      );
    assert.equal(a.announcements.length, 20);
    assert.equal(b.announcements.length, 5);
    assert.equal(b.nextCursor, null);
    assert.equal(new Set([...a.announcements, ...b.announcements].map((r) => r.id)).size, 25);
    assert.ok(a.announcements.every((r) => r.active));
    assert.doesNotMatch(JSON.stringify([a, b]), /Hidden content/);
    const other = (
      await json(await request(base(otherCourse), 'POST', { title: 'Other', body: 'Private' }), 201)
    ).announcement;
    assert.equal(
      (
        await json(
          await request(base() + '?after=' + other.id, 'GET', undefined, reader.cookie),
          200,
        )
      ).announcements.length,
      0,
    );
  });
  test('ediciones concurrentes producen un solo cambio y un conflicto', async () => {
    const results = await Promise.all([
      request(
        base() + '/' + announcement.id,
        'PATCH',
        edit(announcement, { title: 'A one' }),
        editor,
      ),
      request(
        base() + '/' + announcement.id,
        'PATCH',
        edit(announcement, { title: 'B two' }),
        editor,
      ),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    announcement = (await results.find((r) => r.status === 200).json()).announcement;
    assert.equal(
      (
        await request(
          base() + '/' + announcement.id,
          'PATCH',
          edit({ ...announcement, version: 1 }),
          editor,
        )
      ).status,
      409,
    );
  });
  test('eventos atómicos y privilegios SQL limitados; referencias institucionales', async () => {
    await assert.rejects(
      runtime.query('DELETE FROM auluniva.course_announcements WHERE id=$1', [announcement.id]),
      { code: '42501' },
    );
    await assert.rejects(
      runtime.query('UPDATE auluniva.course_announcements SET course_id=$1 WHERE id=$2', [
        otherCourse.id,
        announcement.id,
      ]),
      { code: '42501' },
    );
    await assert.rejects(runtime.query('SELECT * FROM auluniva.announcement_events'), {
      code: '42501',
    });
    await assert.rejects(
      runtime.query("UPDATE auluniva.announcement_events SET action='announcement.created'"),
      { code: '42501' },
    );
    await assert.rejects(
      owner.query(
        'INSERT INTO auluniva.course_announcements(institution_id,course_id,title,body) VALUES($1,$2,$3,$4)',
        [institution, foreignCourse.id, 'Bad', 'Bad'],
      ),
      { code: '23503' },
    );
    await owner.query('REVOKE INSERT ON auluniva.announcement_events FROM auluniva_app');
    try {
      assert.equal(
        (await request(base(), 'POST', { title: 'Rollback', body: 'Absent' }, editor)).status,
        503,
      );
      assert.equal(
        (
          await request(
            base() + '/' + announcement.id,
            'PATCH',
            edit(announcement, { title: 'Rollback' }),
            editor,
          )
        ).status,
        503,
      );
    } finally {
      await owner.query('GRANT INSERT ON auluniva.announcement_events TO auluniva_app');
    }
    const current = (
      await owner.query('SELECT title,version FROM auluniva.course_announcements WHERE id=$1', [
        announcement.id,
      ])
    ).rows[0];
    assert.equal(current.title, announcement.title);
    assert.equal(current.version, announcement.version);
    assert.equal(
      (
        await owner.query(
          "SELECT count(*)::int AS n FROM auluniva.course_announcements WHERE title='Rollback'",
        )
      ).rows[0].n,
      0,
    );
  });
  test('revocar mientras escritura espera bloqueo impide guardar, conserva consulta', async () => {
    await owner.query('BEGIN');
    await owner.query('SELECT pg_advisory_xact_lock(hashtextextended($1::text,1791673200))', [
      institution,
    ]);
    const pending = request(
      base() + '/' + announcement.id,
      'PATCH',
      edit(announcement, { title: 'Must not save' }),
      editor,
    );
    try {
      let waiting = false;
      for (let n = 0; n < 50; n++) {
        waiting = (
          await owner.query(
            "SELECT EXISTS(SELECT 1 FROM pg_locks l JOIN pg_stat_activity s ON s.pid=l.pid WHERE s.datname=current_database() AND l.locktype='advisory' AND NOT l.granted) AS waiting",
          )
        ).rows[0].waiting;
        if (waiting) break;
        await new Promise((r) => setTimeout(r, 20));
      }
      assert.equal(waiting, true);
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
    assert.equal((await request(base(), 'GET', undefined, editor)).status, 200);
    assert.equal(
      (
        await owner.query('SELECT title FROM auluniva.course_announcements WHERE id=$1', [
          announcement.id,
        ])
      ).rows[0].title,
      announcement.title,
    );
  });
  test('servicio directo no evita política y datos persisten tras reiniciar', async () => {
    const { AnnouncementsService } =
      await import('../dist/modules/announcements/announcements.service.js');
    const token = editor.slice(editor.indexOf('=') + 1);
    await assert.rejects(
      app.get(AnnouncementsService).create(token, course.id, { title: 'Bypass', body: 'No' }),
      (e) => e.getStatus() === 403,
    );
    await app.close();
    await start();
    const page = await json(await request(base() + '?publishedOnly=true'), 200);
    assert.ok(
      page.announcements.some((r) => r.id === announcement.id && r.title === announcement.title),
    );
    const hash = createHash('sha256').update(token).digest('hex');
    await owner.query('UPDATE auluniva.sessions SET expires_at=now() WHERE token_hash=$1', [hash]);
    assert.equal((await request(base(), 'GET', undefined, editor)).status, 401);
  });
  test('HTML de anuncio se limpia al guardar y exige gestión', async () => {
    const data = {
      title: 'Rich announcement',
      body: '<p>Safe <strong>news</strong><img src="javascript:x" alt="x"></p>',
      format: 'html',
    };
    assert.equal((await request(base(), 'POST', data, '')).status, 401);
    assert.equal((await request(base(), 'POST', data, reader.cookie)).status, 403);
    const row = (await json(await request(base(), 'POST', data), 201)).announcement;
    assert.equal(row.body, '<p>Safe <strong>news</strong></p>');
    assert.equal(row.format, 'html');
    const stored = (
      await owner.query(
        'SELECT body,content_format FROM auluniva.course_announcements WHERE id=$1',
        [row.id],
      )
    ).rows[0];
    assert.equal(stored.body, row.body);
    assert.equal(stored.content_format, 'html');
  });
});
