import 'reflect-metadata';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createHash, randomBytes } from 'node:crypto';
import { before, after, describe, test } from 'node:test';
import { Client } from 'pg';
import { NestFactory } from '@nestjs/core';
import { initialAppearance, defaults } from '@auluniva/appearance';
import { studioSettingsOf, accessPageOf } from '@auluniva/appearance/studio-document';
import { parseStudioDesign, serializeStudioDesign } from '@auluniva/appearance/studio-transfer';
import { migrate } from '../scripts/migrate.mjs';
import { runner } from 'node-pg-migrate';
import { fileURLToPath } from 'node:url';

describe('Apariencia institucional con PostgreSQL aislado', { concurrency: false }, () => {
  const databaseName = 'auluniva_test_' + randomBytes(6).toString('hex');
  const setupKey = randomBytes(32).toString('base64url');
  const webOrigin = 'http://127.0.0.1:3000';
  const credentials = {
    name: 'Administradora aislada',
    email: 'appearance@example.test',
    password: 'Un espacio con muchas formas de aprender!',
  };
  let maintenance,
    owner,
    runtime,
    app,
    AppModule,
    origin,
    cookie,
    institutionId,
    userId,
    foreignId,
    migratedTheme,
    legacyDraft,
    created = false;
  const request = (path = 'appearance', method = 'GET', body, headers = {}) =>
    fetch(origin + '/api/v1/' + path, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        Origin: webOrigin,
        'X-Auluniva-Client': 'web',
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const input = (version, options = {}) => ({ ...defaults, version, ...options });
  async function start() {
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
  }
  async function privateTheme() {
    return (await (await request('appearance/manage')).json()).appearance;
  }
  before(async () => {
    const ownerUrl = new URL(
      parseEnv(readFileSync('.env.migration', 'utf8')).MIGRATION_DATABASE_URL,
    );
    const runtimeUrl = new URL(parseEnv(readFileSync('.env', 'utf8')).DATABASE_URL);
    maintenance = new Client({ connectionString: ownerUrl.href });
    await maintenance.connect();
    assert.match(databaseName, /^auluniva_test_[a-f0-9]{12}$/);
    assert.notEqual(ownerUrl.pathname, '/' + databaseName);
    await maintenance.query('CREATE DATABASE "' + databaseName + '"');
    created = true;
    ownerUrl.pathname = runtimeUrl.pathname = '/' + databaseName;
    // Reproduce una instalación de siete migraciones, con tema real del contrato 1.
    await runner({
      databaseUrl: ownerUrl.href,
      dir: fileURLToPath(new URL('../migrations', import.meta.url)),
      migrationsTable: 'schema_migrations',
      direction: 'up',
      count: 7,
      singleTransaction: true,
      checkOrder: true,
      log: () => {},
    });
    const legacy = new Client({ connectionString: ownerUrl.href });
    await legacy.connect();
    try {
      const id = (
        await legacy.query(
          "INSERT INTO auluniva.institutions (name, code) VALUES ('Tema previo', 'legacy-appearance') RETURNING id",
        )
      ).rows[0].id;
      migratedTheme = (
        await legacy.query(
          "INSERT INTO auluniva.institution_appearance (institution_id, brand_color, heading_font, corners, version, updated_at) VALUES ($1, '#003d31', 'expressive', 'rounded', 5, '2026-10-09T12:00:00Z') RETURNING *",
          [id],
        )
      ).rows[0];
      assert.equal(migratedTheme.schema_version, 1);
    } finally {
      await legacy.end();
    }
    // Actualiza hasta Studio21 y conserva un borrador previo al nuevo documento de acceso.
    await runner({
      databaseUrl: ownerUrl.href,
      dir: fileURLToPath(new URL('../migrations', import.meta.url)),
      migrationsTable: 'schema_migrations',
      direction: 'up',
      count: 12,
      singleTransaction: true,
      checkOrder: true,
      log: () => {},
    });
    const prior = new Client({ connectionString: ownerUrl.href });
    await prior.connect();
    try {
      legacyDraft = (
        await prior.query(
          "INSERT INTO auluniva.appearance_drafts (institution_id,settings,base_version,version,updated_at) VALUES ($1,$2::jsonb,5,11,'2026-10-13T12:00:00Z') RETURNING *",
          [migratedTheme.institution_id, JSON.stringify({ ...defaults, canvas: 'warm' })],
        )
      ).rows[0];
    } finally {
      await prior.end();
    }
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
    ({ AppModule } = await import('../dist/app.module.js'));
    await start();
  });
  test('migración conserva color, fuente, forma, revisión, fecha e historial del contrato anterior', async () => {
    const theme = (
      await owner.query('SELECT * FROM auluniva.institution_appearance WHERE institution_id = $1', [
        migratedTheme.institution_id,
      ])
    ).rows[0];
    for (const key of ['brand_color', 'heading_font', 'corners', 'version', 'updated_at'])
      assert.deepEqual(theme[key], migratedTheme[key]);
    assert.equal(theme.schema_version, 2);
    assert.equal(theme.canvas, 'mist');
    assert.equal(theme.spacing, 'comfortable');
    assert.equal(
      (await owner.query('SELECT count(*)::int AS count FROM auluniva.appearance_events')).rows[0]
        .count,
      0,
    );
    assert.equal(theme.access_page, null);
    assert.deepEqual(
      (
        await owner.query('SELECT * FROM auluniva.appearance_drafts WHERE institution_id=$1', [
          migratedTheme.institution_id,
        ])
      ).rows[0],
      legacyDraft,
    );
  });
  after(async () => {
    await app?.close();
    await runtime?.end();
    await owner?.end();
    if (created && /^auluniva_test_[a-f0-9]{12}$/.test(databaseName))
      await maintenance.query('DROP DATABASE "' + databaseName + '"');
    await maintenance?.end();
  });
  test('sin institución publica solo valores seguros, sin caché ni autoridad de escritura', async () => {
    const response = await request();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.deepEqual(await response.json(), { appearance: initialAppearance });
    assert.equal((await request('appearance/manage')).status, 401);
    assert.equal((await request(undefined, 'PATCH', input(0))).status, 401);
    assert.equal((await request('appearance?institutionId=foreign')).status, 400);
  });
  test('sesión real habilita permisos explícitos; no se aceptan roles afirmados por cliente', async () => {
    assert.equal(
      (
        await request(
          'installation/institution',
          'POST',
          { name: 'Institución aislada', code: 'appearance-test' },
          { Authorization: 'Bearer ' + setupKey },
        )
      ).status,
      201,
    );
    assert.equal(
      (
        await request('identity/administrator', 'POST', credentials, {
          Authorization: 'Bearer ' + setupKey,
        })
      ).status,
      201,
    );
    const response = await request('identity/login', 'POST', {
      email: credentials.email,
      password: credentials.password,
    });
    assert.equal(response.status, 200);
    cookie = response.headers.get('set-cookie').split(';')[0];
    const session = await (await request('identity/session')).json();
    institutionId = session.institution.id;
    userId = session.user.id;
    const { permits } = await import('../dist/modules/identity/access.policy.js');
    assert.equal(permits('administrator', 'appearance:update'), true);
    assert.equal(permits('student', 'appearance:update'), false);
    assert.equal(permits('administrator', 'grades:write'), false);
    for (const headers of [
      { Cookie: '' },
      {
        Cookie: 'auluniva_session=' + randomBytes(32).toString('base64url'),
        'X-Role': 'administrator',
      },
    ]) {
      assert.equal((await request('appearance/manage', 'GET', undefined, headers)).status, 401);
      assert.equal((await request(undefined, 'PATCH', input(0), headers)).status, 401);
    }
  });
  test('CSRF, campos adicionales, fuentes/CSS arbitrarios y contraste insuficiente se rechazan', async () => {
    for (const headers of [
      { Origin: '' },
      { Origin: 'https://foreign.test' },
      { 'X-Auluniva-Client': '' },
    ])
      assert.equal((await request(undefined, 'PATCH', input(0), headers)).status, 403);
    for (const field of [
      'institutionId',
      'actorUserId',
      'schemaVersion',
      'updatedAt',
      'css',
      'role',
    ])
      assert.equal(
        (await request(undefined, 'PATCH', { ...input(0), [field]: 'extra' })).status,
        400,
      );
    for (const value of [
      input(-1),
      input(1.5),
      input('0'),
      input(2147483646),
      input(0, { headingFont: 'url(https://font.test)' }),
      input(0, { corners: '0; display:none' }),
      input(0, { canvas: 'url(https://external.test)' }),
      input(0, { spacing: '0;display:none' }),
      input(0, { canvas: null }),
      input(0, { brandColor: '#000; background:red' }),
      [],
      defaults,
    ])
      assert.equal((await request(undefined, 'PATCH', value)).status, 400);
    const low = await request(undefined, 'PATCH', input(0, { brandColor: '#ffff00' }));
    assert.equal(low.status, 400);
    assert.equal((await low.json()).errorCode, 'LOW_CONTRAST');
    assert.equal(
      (await request('appearance?institutionId=foreign', 'PATCH', input(0))).status,
      400,
    );
    assert.equal((await privateTheme()).version, 0);
  });
  test('primer guardado concurrente confirma solo una apariencia y un evento', async () => {
    const responses = await Promise.all([
      request(undefined, 'PATCH', input(0, { brandColor: '#245A49', headingFont: 'humanist' })),
      request(undefined, 'PATCH', input(0, { brandColor: '#245a49', headingFont: 'humanist' })),
    ]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
    const theme = await privateTheme();
    assert.equal(theme.version, 1);
    assert.equal(theme.brandColor, '#245a49');
    assert.equal(theme.headingFont, 'humanist');
    assert.ok(Number.isFinite(Date.parse(theme.updatedAt)));
    const events = (
      await owner.query(
        'SELECT institution_id, actor_user_id, changes FROM auluniva.appearance_events',
      )
    ).rows;
    assert.equal(events.length, 1);
    assert.equal(events[0].actor_user_id, userId);
    assert.equal(events[0].institution_id, institutionId);
    assert.deepEqual(events[0].changes.before, initialAppearance);
    assert.deepEqual(events[0].changes.after, theme);
    const publicResponse = await request(undefined, 'GET', undefined, { Cookie: '' });
    assert.deepEqual(await publicResponse.json(), { appearance: theme });
  });
  test('edición y valores predeterminados son persistentes, versionados y auditados', async () => {
    assert.equal((await request(undefined, 'PATCH', input(0))).status, 409);
    assert.equal((await request(undefined, 'PATCH', input(1, { corners: 'soft' }))).status, 200);
    assert.equal((await privateTheme()).version, 2);
    assert.equal((await privateTheme()).corners, 'soft');
    await app.close();
    await start();
    assert.equal((await privateTheme()).corners, 'soft');
    assert.equal((await request(undefined, 'PATCH', input(2))).status, 200);
    assert.equal((await privateTheme()).corners, defaults.corners);
    assert.equal((await privateTheme()).version, 3);
  });
  test('fallo de auditoría revierte edición y responde sin detalles SQL', async () => {
    const before = await privateTheme();
    await owner.query('REVOKE INSERT ON auluniva.appearance_events FROM auluniva_app');
    try {
      const response = await request(
        undefined,
        'PATCH',
        input(before.version, { brandColor: '#245a49' }),
      );
      assert.equal(response.status, 503);
      assert.doesNotMatch(
        await response.text(),
        /permission denied|appearance_events|auluniva_app|INSERT INTO/,
      );
      assert.deepEqual(await privateTheme(), before);
    } finally {
      await owner.query('GRANT INSERT ON auluniva.appearance_events TO auluniva_app');
    }
  });
  test('dos ediciones de una versión existente no se sobrescriben', async () => {
    const before = await privateTheme();
    const responses = await Promise.all([
      request(undefined, 'PATCH', input(before.version, { brandColor: '#245a49' })),
      request(undefined, 'PATCH', input(before.version, { brandColor: '#3a4775' })),
    ]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
    const saved = await privateTheme();
    assert.equal(saved.version, before.version + 1);
    assert.ok(['#245a49', '#3a4775'].includes(saved.brandColor));
    const events = await owner.query(
      "SELECT changes FROM auluniva.appearance_events WHERE institution_id = $1 AND (changes->'after'->>'version')::int = $2",
      [institutionId, saved.version],
    );
    assert.equal(events.rowCount, 1);
    assert.deepEqual(events.rows[0].changes.before, before);
    assert.deepEqual(events.rows[0].changes.after, saved);
  });
  test('configuración ajena y sesión de otra institución no alteran el contexto activo', async () => {
    foreignId = (
      await owner.query(
        "INSERT INTO auluniva.institutions (name, code) VALUES ('Otra aislada', 'foreign-theme') RETURNING id",
      )
    ).rows[0].id;
    await owner.query(
      "INSERT INTO auluniva.institution_appearance (institution_id, brand_color, heading_font, corners, version) VALUES ($1, '#000000', 'humanist', 'soft', 1)",
      [foreignId],
    );
    await owner.query(
      "INSERT INTO auluniva.institution_memberships (institution_id, user_id, role) VALUES ($1, $2, 'administrator')",
      [foreignId, userId],
    );
    const token = randomBytes(32).toString('base64url');
    await owner.query(
      "INSERT INTO auluniva.sessions (token_hash, institution_id, user_id, expires_at) VALUES ($1, $2, $3, now() + interval '1 hour')",
      [createHash('sha256').update(token).digest('hex'), foreignId, userId],
    );
    for (const [path, method, body] of [
      ['appearance/manage', 'GET', undefined],
      ['appearance', 'PATCH', input(1)],
    ])
      assert.equal(
        (await request(path, method, body, { Cookie: 'auluniva_session=' + token })).status,
        401,
      );
    assert.notEqual((await privateTheme()).brandColor, '#000000');
    await assert.rejects(
      owner.query(
        'INSERT INTO auluniva.appearance_events (institution_id, actor_user_id, changes) VALUES ($1, $2, $3)',
        [
          foreignId,
          (
            await owner.query(
              "INSERT INTO auluniva.users (name, email, password_hash) VALUES ('Ajeno', 'foreign@example.test', 'invalid') RETURNING id",
            )
          ).rows[0].id,
          '{}',
        ],
      ),
      { code: '23503' },
    );
  });
  test('nuevos ajustes persisten tras reinicio y un cliente anterior no los restablece', async () => {
    const before = await privateTheme();
    const response = await request(
      undefined,
      'PATCH',
      input(before.version, { canvas: 'warm', spacing: 'compact' }),
    );
    assert.equal(response.status, 200);
    const saved = (await response.json()).appearance;
    assert.equal(saved.schemaVersion, 2);
    assert.equal(saved.canvas, 'warm');
    assert.equal(saved.spacing, 'compact');
    await app.close();
    await start();
    assert.deepEqual(await privateTheme(), saved);
    const legacy = {
      brandColor: '#003d31',
      headingFont: 'humanist',
      corners: 'soft',
      version: saved.version,
    };
    assert.equal((await request(undefined, 'PATCH', legacy)).status, 200);
    const updated = await privateTheme();
    assert.equal(updated.canvas, 'warm');
    assert.equal(updated.spacing, 'compact');
    assert.equal(updated.version, saved.version + 1);
    const events = await owner.query(
      "SELECT changes FROM auluniva.appearance_events WHERE institution_id = $1 AND (changes->'after'->>'version')::int = $2",
      [institutionId, updated.version],
    );
    assert.equal(events.rowCount, 1);
    assert.deepEqual(events.rows[0].changes.before, saved);
    assert.deepEqual(events.rows[0].changes.after, updated);
    for (const column of ['canvas', 'spacing'])
      await assert.rejects(
        owner.query(
          `UPDATE auluniva.institution_appearance SET ${column} = 'arbitrary' WHERE institution_id = $1`,
          [institutionId],
        ),
        { code: '23514' },
      );
  });
  test('rol SQL limita columnas y no puede borrar temas ni leer/alterar historial', async () => {
    for (const sql of [
      'UPDATE auluniva.institution_appearance SET institution_id = institution_id',
      'UPDATE auluniva.institution_appearance SET schema_version = 1',
      'DELETE FROM auluniva.institution_appearance',
      'SELECT * FROM auluniva.appearance_events',
      "UPDATE auluniva.appearance_events SET action = 'appearance.updated'",
      'DELETE FROM auluniva.appearance_events',
    ])
      await assert.rejects(runtime.query(sql), { code: '42501' });
    for (const method of ['POST', 'PUT', 'DELETE'])
      assert.equal((await request(undefined, method, input(3))).status, 404);
  });
  const studio = async () => await (await request('appearance/studio')).json();
  const draftInput = (state, options = {}) => ({
    ...settings(state.appearance),
    version: state.appearance.version,
    draftVersion: state.draft.version,
    ...options,
  });
  const settings = (value) => studioSettingsOf(value);
  const versions = (state) => ({
    version: state.appearance.version,
    draftVersion: state.draft.version,
  });
  test('Studio protege borrador e historial y migra solo la publicación vigente', async () => {
    for (const path of ['appearance/studio', 'appearance/revisions']) {
      assert.equal((await request(path, 'GET', undefined, { Cookie: '' })).status, 401);
      assert.equal((await request(path + '?institutionId=foreign')).status, 400);
    }
    for (const [path, method] of [
      ['appearance/draft', 'PATCH'],
      ['appearance/draft/publish', 'POST'],
      ['appearance/draft/discard', 'POST'],
    ]) {
      assert.equal((await request(path, method, {}, { Cookie: '' })).status, 401);
      assert.equal(
        (await request(path, method, {}, { Origin: 'https://foreign.test' })).status,
        403,
      );
    }
    const seeded = (
      await owner.query(
        'SELECT appearance FROM auluniva.appearance_revisions WHERE institution_id=$1',
        [migratedTheme.institution_id],
      )
    ).rows;
    assert.equal(seeded.length, 1);
    assert.equal(seeded[0].appearance.version, 5);
    const result = await request('appearance/revisions');
    assert.match(result.headers.get('cache-control'), /no-store/);
    assert.doesNotMatch(await result.text(), /actor|institution_id|password|token|@example/);
    for (const query of ['before=0', 'before=abc', 'before=9999999999', 'before=1&other=2'])
      assert.equal((await request('appearance/revisions?' + query)).status, 400);
  });
  test('guardar borrador conserva publicación, sobrevive reinicio y no acepta CSS ni campos ajenos', async () => {
    const before = await studio();
    for (const extra of [
      { css: 'body{display:none}' },
      { institutionId: foreignId },
      { draftVersion: -1 },
      { canvas: null },
      { brandColor: '#ffffff' },
    ])
      assert.equal(
        (await request('appearance/draft', 'PATCH', draftInput(before, extra))).status,
        400,
      );
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, { brandColor: '#245a49' })))
        .status,
      200,
    );
    const saved = await studio();
    assert.equal(saved.draft.version, before.draft.version + 1);
    assert.equal(saved.draft.settings.brandColor, '#245a49');
    assert.deepEqual(saved.appearance, before.appearance);
    assert.deepEqual(
      (await (await request('appearance', 'GET', undefined, { Cookie: '' })).json()).appearance,
      before.appearance,
    );
    assert.doesNotMatch(
      await (await request('appearance', 'GET', undefined, { Cookie: '' })).text(),
      /draft|settings|baseVersion/,
    );
    await app.close();
    await start();
    assert.deepEqual(await studio(), saved);
    assert.equal((await request('appearance/draft', 'PATCH', draftInput(before))).status, 409);
  });
  test('dos cambios concurrentes del mismo borrador no se sobrescriben', async () => {
    const before = await studio();
    const responses = await Promise.all(
      ['#155344', '#3a4775'].map((brandColor) =>
        request('appearance/draft', 'PATCH', draftInput(before, { brandColor })),
      ),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    assert.equal((await studio()).draft.version, before.draft.version + 1);
  });
  test('publicación doble confirma una versión y limpia el borrador de forma atómica', async () => {
    const before = await studio();
    const responses = await Promise.all([
      request('appearance/draft/publish', 'POST', versions(before)),
      request('appearance/draft/publish', 'POST', versions(before)),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    const published = await studio();
    assert.equal(published.appearance.version, before.appearance.version + 1);
    assert.equal(published.draft.settings, null);
    assert.equal(published.draft.version, before.draft.version + 1);
    assert.deepEqual(settings(published.appearance), before.draft.settings);
    const revisions = (await (await request('appearance/revisions')).json()).revisions;
    assert.deepEqual(revisions[0], published.appearance);
    assert.equal(
      (await request('appearance/draft/publish', 'POST', versions(published))).status,
      409,
    );
    for (const sql of [
      'DELETE FROM auluniva.appearance_drafts',
      'UPDATE auluniva.appearance_revisions SET version=version',
      'DELETE FROM auluniva.appearance_revisions',
      'SELECT * FROM auluniva.appearance_draft_events',
      'DELETE FROM auluniva.appearance_draft_events',
    ])
      await assert.rejects(runtime.query(sql), { code: '42501' });
  });
  test('un cliente anterior invalida la base de borrador sin perderlo; revisar y guardar permite continuar', async () => {
    const before = await studio();
    await request('appearance/draft', 'PATCH', draftInput(before, { canvas: 'white' }));
    const saved = await studio();
    assert.equal(
      (await request('appearance', 'PATCH', input(saved.appearance.version, { canvas: 'warm' })))
        .status,
      200,
    );
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 409);
    const stale = await studio();
    assert.equal(stale.draft.baseVersion, saved.appearance.version);
    assert.equal(stale.draft.settings.canvas, 'white');
    assert.equal((await request('appearance/draft/publish', 'POST', versions(stale))).status, 409);
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(stale, stale.draft.settings))).status,
      200,
    );
    const reviewed = await studio();
    assert.equal(reviewed.draft.baseVersion, reviewed.appearance.version);
    assert.equal(
      (await request('appearance/draft/publish', 'POST', versions(reviewed))).status,
      201,
    );
  });
  test('recuperar una publicación crea otra revisión y descartar conserva el estilo publicado', async () => {
    const history = (await (await request('appearance/revisions')).json()).revisions;
    const previous = history[1];
    const before = await studio();
    await request('appearance/draft', 'PATCH', draftInput(before, settings(previous)));
    const saved = await studio();
    assert.deepEqual(saved.appearance, before.appearance);
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    const restored = await studio();
    assert.equal(restored.appearance.version, before.appearance.version + 1);
    assert.deepEqual(settings(restored.appearance), settings(previous));
    await request('appearance/draft', 'PATCH', draftInput(restored, { canvas: 'white' }));
    const pending = await studio();
    assert.equal(
      (await request('appearance/draft/discard', 'POST', versions(restored))).status,
      409,
    );
    assert.equal(
      (await request('appearance/draft/discard', 'POST', versions(pending))).status,
      201,
    );
    const discarded = await studio();
    assert.equal(discarded.draft.settings, null);
    assert.deepEqual(discarded.appearance, restored.appearance);
  });
  test('fallos de auditoría e historial revierten todo Studio, sin detalles SQL', async () => {
    const before = await studio();
    await owner.query('REVOKE INSERT ON auluniva.appearance_draft_events FROM auluniva_app');
    try {
      const response = await request(
        'appearance/draft',
        'PATCH',
        draftInput(before, { brandColor: '#155344' }),
      );
      assert.equal(response.status, 503);
      assert.doesNotMatch(
        await response.text(),
        /appearance_draft_events|permission denied|INSERT/,
      );
      assert.deepEqual(await studio(), before);
    } finally {
      await owner.query('GRANT INSERT ON auluniva.appearance_draft_events TO auluniva_app');
    }
    await request('appearance/draft', 'PATCH', draftInput(before, { brandColor: '#155344' }));
    const pending = await studio();
    for (const table of ['appearance_revisions', 'appearance_draft_events']) {
      await owner.query('REVOKE INSERT ON auluniva.' + table + ' FROM auluniva_app');
      try {
        assert.equal(
          (await request('appearance/draft/publish', 'POST', versions(pending))).status,
          503,
        );
        assert.deepEqual(await studio(), pending);
      } finally {
        await owner.query('GRANT INSERT ON auluniva.' + table + ' TO auluniva_app');
      }
    }
  });
  test('historial paginado no mezcla instituciones ni devuelve más de veinte versiones', async () => {
    let current = await privateTheme();
    for (let i = 0; i < 21; i++)
      current = (await (await request('appearance', 'PATCH', input(current.version))).json())
        .appearance;
    const page = await (await request('appearance/revisions')).json();
    assert.equal(page.revisions.length, 20);
    assert.ok(page.nextBefore);
    assert.equal(page.revisions[0].version, current.version);
    const next = await (await request('appearance/revisions?before=' + page.nextBefore)).json();
    assert.ok(next.revisions.length);
    assert.ok(next.revisions.every((r) => r.version < page.nextBefore));
    assert.equal(
      new Set([...page.revisions, ...next.revisions].map((r) => r.version)).size,
      page.revisions.length + next.revisions.length,
    );
    assert.ok([...page.revisions, ...next.revisions].every((r) => r.brandColor !== '#000000'));
  });
  test('elementos del acceso se guardan privados, se publican y sobreviven al reinicio', async () => {
    const before = await studio();
    const page = accessPageOf();
    page.welcome.title = { es: 'Aprendemos juntos', en: 'Learning together' };
    page.welcome.description.es = 'Explora ideas.\nComparte lo aprendido.';
    page.login.title.es = 'Tu comunidad académica';
    page.welcome.heading = { font: 'humanist', size: 'large', color: '#155344', align: 'end' };
    page.login.heading.align = 'center';
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, { accessPage: page }))).status,
      200,
    );
    const saved = await studio();
    assert.deepEqual(saved.draft.settings.accessPage, page);
    assert.deepEqual((await (await request()).json()).appearance, before.appearance);
    await app.close();
    await start();
    assert.deepEqual(await studio(), saved);
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    const published = await studio();
    assert.deepEqual(published.appearance.accessPage, page);
    assert.equal(published.draft.settings, null);
    assert.equal(published.appearance.headingFont, before.appearance.headingFont);
    const publicValue = await (
      await request('appearance', 'GET', undefined, { Cookie: '' })
    ).json();
    assert.deepEqual(publicValue.appearance.accessPage, page);
    await app.close();
    await start();
    assert.deepEqual(await studio(), published);
  });
  test('no acepta componentes, CSS, estilos ejecutables, texto vacío o contraste insuficiente', async () => {
    const before = await studio();
    for (const mutate of [
      (p) => (p.schemaVersion = 2),
      (p) => (p.login.heading.css = 'body{display:none}'),
      (p) => (p.welcome.heading.font = 'url(https://font.test)'),
      (p) => (p.welcome.heading.color = '#ffffff'),
      (p) => (p.login.title.en = '   '),
      (p) => (p.login.title.es = 'x'.repeat(161)),
      (p) => (p.welcome.title.fr = 'Bonjour'),
      (p) => (p.course = {}),
      (p) => (p.login.heading.align = 'justify'),
      (p) => (p.welcome.heading.align = 'center;display:none'),
    ]) {
      const page = accessPageOf();
      mutate(page);
      const response = await request(
        'appearance/draft',
        'PATCH',
        draftInput(before, { accessPage: page }),
      );
      assert.equal(response.status, 400);
      assert.equal((await response.json()).errorCode, 'INVALID_ACCESS_PAGE');
    }
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, { accessPage: null }))).status,
      400,
    );
    assert.deepEqual(await studio(), before);
  });
  test('clientes anteriores preservan tanto contenido publicado como contenido del borrador', async () => {
    const before = await studio();
    const page = accessPageOf(before.appearance.accessPage);
    page.login.title.en = 'Your learning community';
    await request('appearance/draft', 'PATCH', draftInput(before, { accessPage: page }));
    const saved = await studio();
    const { accessPage, ...legacy } = draftInput(saved, { brandColor: '#245a49' });
    assert.equal((await request('appearance/draft', 'PATCH', legacy)).status, 200);
    const legacySaved = await studio();
    assert.deepEqual(legacySaved.draft.settings.accessPage, page);
    assert.equal(
      (
        await request(
          'appearance',
          'PATCH',
          input(legacySaved.appearance.version, { canvas: 'white' }),
        )
      ).status,
      200,
    );
    const after = await studio();
    assert.deepEqual(after.appearance.accessPage, before.appearance.accessPage);
    assert.deepEqual(after.draft.settings.accessPage, page);
    assert.equal((await request('appearance/draft/publish', 'POST', versions(after))).status, 409);
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(after, after.draft.settings))).status,
      200,
    );
    const reviewed = await studio();
    assert.equal(
      (await request('appearance/draft/publish', 'POST', versions(reviewed))).status,
      201,
    );
  });
  test('cambiar el fondo revalida el color de la bienvenida sin editar la publicación', async () => {
    const before = await studio();
    const page = accessPageOf(before.appearance.accessPage);
    page.welcome.heading.color = '#767676';
    assert.equal(
      (
        await request(
          'appearance/draft',
          'PATCH',
          draftInput(before, { accessPage: page, canvas: 'white' }),
        )
      ).status,
      200,
    );
    const saved = await studio();
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    const published = await studio();
    const response = await request(
      'appearance',
      'PATCH',
      input(published.appearance.version, { canvas: 'mist' }),
    );
    assert.equal(response.status, 400);
    assert.deepEqual(await studio(), published);
  });
  test('historial recupera texto literal y una revisión previa hereda textos originales', async () => {
    const before = await studio();
    const page = accessPageOf();
    page.login.title.es = '<script>alert("texto literal")</script>';
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, { accessPage: page }))).status,
      200,
    );
    const saved = await studio();
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    const current = await studio();
    const history = await (await request('appearance/revisions')).json();
    assert.equal(history.revisions[0].accessPage.login.title.es, page.login.title.es);
    const old = (
      await owner.query(
        'SELECT appearance FROM auluniva.appearance_revisions WHERE institution_id=$1 AND version=1',
        [institutionId],
      )
    ).rows[0].appearance;
    assert.equal(old.accessPage, undefined);
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(current, studioSettingsOf(old))))
        .status,
      200,
    );
    const inherited = await studio();
    assert.equal(
      (await request('appearance/draft/publish', 'POST', versions(inherited))).status,
      201,
    );
    const restored = await studio();
    assert.equal(restored.appearance.accessPage.login.title.es, null);
    assert.equal(restored.appearance.version, current.appearance.version + 1);
    assert.equal(
      (
        await owner.query(
          'SELECT appearance FROM auluniva.appearance_revisions WHERE institution_id=$1 AND version=$2',
          [institutionId, current.appearance.version],
        )
      ).rows[0].appearance.accessPage.login.title.es,
      page.login.title.es,
    );
  });
  test('composición se guarda privada, publica completa y se recupera sin alterar snapshots previos', async () => {
    const before = await studio();
    const page = accessPageOf(before.appearance.accessPage);
    page.composition.layout = 'stacked';
    page.composition.order = ['login', 'welcome'];
    page.composition.welcome.reverse();
    page.composition.welcome.find((piece) => piece.id === 'artwork').visible = false;
    page.composition.welcome.push({
      id: 'text-00000000-0000-4000-8000-000000000001',
      visible: true,
      text: { es: 'Una pregunta abre un camino.', en: null },
    });
    page.composition.loginDescription = false;
    page.composition.compactMobile = false;
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, { accessPage: page }))).status,
      200,
    );
    const saved = await studio();
    assert.deepEqual(saved.draft.settings.accessPage, page);
    assert.deepEqual(
      (await (await request('appearance', 'GET', undefined, { Cookie: '' })).json()).appearance,
      before.appearance,
    );
    await app.close();
    await start();
    assert.deepEqual(await studio(), saved);
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    const published = await studio();
    assert.deepEqual(published.appearance.accessPage, page);
    assert.deepEqual(
      (await (await request('appearance', 'GET', undefined, { Cookie: '' })).json()).appearance
        .accessPage,
      page,
    );
    const snapshot = (
      await owner.query(
        'SELECT appearance FROM auluniva.appearance_revisions WHERE institution_id=$1 AND version=$2',
        [institutionId, before.appearance.version],
      )
    ).rows[0].appearance;
    assert.deepEqual(snapshot, before.appearance);
    assert.equal(
      (
        await request(
          'appearance/draft',
          'PATCH',
          draftInput(published, studioSettingsOf(snapshot)),
        )
      ).status,
      200,
    );
    const restored = await studio();
    assert.equal(
      (await request('appearance/draft/publish', 'POST', versions(restored))).status,
      201,
    );
    assert.deepEqual(
      (await studio()).appearance.accessPage,
      accessPageOf(before.appearance.accessPage),
    );
  });
  test('composición inválida no puede esconder el acceso ni alterar publicación o borrador', async () => {
    const before = await studio();
    for (const mutate of [
      (c) => (c.order = ['welcome']),
      (c) => (c.welcome[0].visible = false),
      (c) => (c.order = ['login', 'login']),
      (c) => (c.css = 'display:none'),
      (c) => (c.compactMobile = 'off'),
      (c) => c.welcome.push({ id: 'html', visible: true, html: '<script>1</script>' }),
    ]) {
      const page = accessPageOf();
      mutate(page.composition);
      const response = await request(
        'appearance/draft',
        'PATCH',
        draftInput(before, { accessPage: page }),
      );
      assert.equal(response.status, 400);
      assert.equal((await response.json()).errorCode, 'INVALID_ACCESS_PAGE');
    }
    assert.deepEqual(await studio(), before);
  });
  test('material, forma y espacios se publican completos y se recuperan con la composición', async () => {
    const before = await studio();
    const page = accessPageOf(before.appearance.accessPage);
    page.surface = { material: 'glass', shape: 'square', padding: 'generous', gap: 'compact' };
    page.login.heading.color = '#155344';
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, { accessPage: page }))).status,
      200,
    );
    const saved = await studio();
    assert.deepEqual(saved.draft.settings.accessPage, page);
    assert.deepEqual(saved.appearance, before.appearance);
    await app.close();
    await start();
    assert.deepEqual(await studio(), saved);
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    const published = await studio();
    assert.deepEqual(
      (await (await request('appearance', 'GET', undefined, { Cookie: '' })).json()).appearance
        .accessPage,
      page,
    );
    assert.deepEqual(
      published.appearance.accessPage.composition,
      before.appearance.accessPage.composition,
    );
    assert.equal(
      (
        await request(
          'appearance/draft',
          'PATCH',
          draftInput(published, studioSettingsOf(before.appearance)),
        )
      ).status,
      200,
    );
    const restored = await studio();
    assert.equal(
      (await request('appearance/draft/publish', 'POST', versions(restored))).status,
      201,
    );
    assert.deepEqual(
      (await studio()).appearance.accessPage,
      accessPageOf(before.appearance.accessPage),
    );
  });
  test('estilos inválidos y contraste insuficiente en cristal no alteran ningún estado', async () => {
    const before = await studio();
    for (const mutate of [
      (p) => (p.surface.css = 'display:none'),
      (p) => (p.surface.shape = '100px'),
      (p) => (p.surface.gap = '100vw'),
      (p) => (p.surface = null),
      (p) => {
        p.surface.material = 'glass';
        p.login.heading.color = '#767676';
      },
    ]) {
      const page = accessPageOf();
      mutate(page);
      const response = await request(
        'appearance/draft',
        'PATCH',
        draftInput(before, { accessPage: page }),
      );
      assert.equal(response.status, 400);
      assert.equal((await response.json()).errorCode, 'INVALID_ACCESS_PAGE');
    }
    assert.deepEqual(await studio(), before);
  });
  test('un diseño transferido usa el borrador local y publica sin importar versiones o contexto', async () => {
    const before = await studio();
    const source = studioSettingsOf({ ...before.appearance, brandColor: '#155344' });
    source.accessPage.welcome.title = {
      es: 'Un diseño compartido · 世界',
      en: 'A shared design · مرحبا',
    };
    source.accessPage.surface = {
      material: 'glass',
      shape: 'rounded',
      padding: 'generous',
      gap: 'compact',
    };
    source.accessPage.login.heading.color = null;
    const imported = parseStudioDesign(serializeStudioDesign(source));
    assert.deepEqual(await studio(), before);
    assert.equal(
      (await request('appearance/draft', 'PATCH', draftInput(before, imported))).status,
      200,
    );
    const saved = await studio();
    assert.deepEqual(saved.appearance, before.appearance);
    assert.deepEqual(saved.draft.settings, imported);
    assert.equal((await request('appearance/draft/publish', 'POST', versions(saved))).status, 201);
    assert.deepEqual(studioSettingsOf((await studio()).appearance), imported);
    const publicSettings = (
      await (await request('appearance', 'GET', undefined, { Cookie: '' })).json()
    ).appearance;
    assert.deepEqual(studioSettingsOf(publicSettings), imported);
  });
  test('revocar sesión mientras una escritura espera no permite publicar después', async () => {
    const current = await studio();
    await request('appearance/draft', 'PATCH', draftInput(current, { brandColor: '#155344' }));
    const pending = await studio();
    const hash = createHash('sha256').update(cookie.split('=')[1]).digest('hex');
    await owner.query('BEGIN');
    let response;
    try {
      await owner.query('SELECT pg_advisory_xact_lock(1791662400, hashtext($1))', [institutionId]);
      response = request('appearance/draft/publish', 'POST', versions(pending));
      let waiting = false;
      for (let i = 0; i < 40; i++) {
        const count = await owner.query(
          "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = current_database() AND wait_event = 'advisory'",
        );
        if (count.rows[0].count) {
          waiting = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      assert.ok(waiting, 'la solicitud está esperando el bloqueo institucional');
      await owner.query('DELETE FROM auluniva.sessions WHERE token_hash=$1', [hash]);
    } finally {
      await owner.query('COMMIT');
    }
    assert.equal((await response).status, 401);
    const login = await request('identity/login', 'POST', {
      email: credentials.email,
      password: credentials.password,
    });
    assert.equal(login.status, 200);
    cookie = login.headers.get('set-cookie').split(';')[0];
    assert.deepEqual(await studio(), pending);
  });
  test('sesión caducada y revocada no modifica ni consulta gestión', async () => {
    const sessionHash = createHash('sha256').update(cookie.split('=')[1]).digest('hex');
    await owner.query(
      "UPDATE auluniva.sessions SET created_at = now() - interval '2 hours', expires_at = now() - interval '1 hour' WHERE token_hash = $1",
      [sessionHash],
    );
    assert.equal((await request(undefined, 'PATCH', input(3))).status, 401);
    assert.equal((await request('appearance/manage')).status, 401);
    for (const path of ['appearance/studio', 'appearance/revisions'])
      assert.equal((await request(path)).status, 401);
    for (const [path, method] of [
      ['appearance/draft', 'PATCH'],
      ['appearance/draft/publish', 'POST'],
      ['appearance/draft/discard', 'POST'],
    ])
      assert.equal((await request(path, method, {})).status, 401);
    await owner.query('DELETE FROM auluniva.sessions WHERE token_hash = $1', [sessionHash]);
    assert.equal((await request(undefined, 'PATCH', input(3))).status, 401);
    const response = await request();
    assert.equal(response.status, 200);
    assert.doesNotMatch(
      await response.clone().text(),
      /actor|institution_id|password|token|@example/,
    );
  });
  test('lectura fallida no se confunde con valores predeterminados confirmados', async () => {
    await owner.query('REVOKE SELECT ON auluniva.institution_appearance FROM auluniva_app');
    try {
      const response = await request();
      assert.equal(response.status, 503);
      assert.doesNotMatch(await response.text(), /permission denied|auluniva_app|SELECT/);
    } finally {
      await owner.query('GRANT SELECT ON auluniva.institution_appearance TO auluniva_app');
    }
  });
});
