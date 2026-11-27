import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { createHarness, web } from './support/harness.mjs';
import { createCast } from './support/course-cast.mjs';

const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
const questions = [
  {
    kind: 'single_choice',
    prompt: '¿Qué estructura es LIFO?',
    options: [
      { id: 'a', label: 'Pila' },
      { id: 'b', label: 'Cola' },
    ],
    answerKey: { optionIds: ['a'] },
    answer: { optionId: 'a' },
  },
  {
    kind: 'multiple_choice',
    prompt: 'Elige los números pares',
    options: [
      { id: 'a', label: '2' },
      { id: 'b', label: '3' },
      { id: 'c', label: '4' },
    ],
    answerKey: { optionIds: ['a', 'c'] },
    answer: { optionIds: ['a', 'c'] },
  },
  {
    kind: 'true_false',
    prompt: 'Un arreglo tiene acceso secuencial obligatorio',
    answerKey: { booleanValue: false },
    answer: { booleanValue: true },
  },
  {
    kind: 'short_answer',
    prompt: 'Nombre de la estructura FIFO',
    answerKey: { acceptedTexts: ['cola'] },
    answer: { text: '  COLA ' },
  },
  {
    kind: 'numeric',
    prompt: 'Aproxima pi',
    answerKey: { numericValue: 3.14, tolerance: 0.01 },
    answer: { numericValue: 3.141 },
  },
  {
    kind: 'essay',
    prompt: 'Explica la recursión',
    answerKey: {},
    answer: { text: 'Una función que se llama a sí misma con un caso base.' },
  },
];

describe('Integración con PostgreSQL real por HTTP', { concurrency: false }, () => {
  let h, cast, storage, base;
  const state = {};

  before(async () => {
    storage = await mkdtemp(join(tmpdir(), 'auluniva-integration-'));
    h = await createHarness('Integración', { FILE_STORAGE_DIR: storage });
    cast = await createCast(h);
    base = 'courses/' + cast.course.id;
  });
  after(async () => {
    await h?.close();
    if (storage) await rm(storage, { recursive: true, force: true });
  });

  const get = async (path, cookie, status = 200) =>
    h.json(await h.req(path, 'GET', undefined, cookie), status);
  const post = async (path, body, cookie, status = 201) =>
    h.json(await h.req(path, 'POST', body, cookie), status);
  const upload = (cookie, name, courseId = cast.course.id) =>
    h.req('courses/' + courseId + '/files', 'POST', pdf, cookie, {
      'Content-Type': 'application/octet-stream',
      'X-File-Name': encodeURIComponent(name),
      'X-File-Purpose': 'submission',
    });

  test('la base es temporal y tiene todas las migraciones en orden', async () => {
    assert.match(h.database, /^auluniva_test_[a-f0-9]{12}$/);
    const current = (await h.owner.query('SELECT current_database() AS name')).rows[0].name;
    assert.equal(current, h.database);
    const applied = (
      await h.owner.query('SELECT name FROM schema_migrations ORDER BY id')
    ).rows.map((r) => r.name);
    const files = readdirSync('migrations')
      .filter((f) => f.endsWith('.js'))
      .sort()
      .map((f) => f.slice(0, -3));
    assert.deepEqual(applied, files);
  });

  test('el estudiante entrega con adjunto y el docente titular la descarga y califica', async () => {
    const { assignment } = await post(
      base + '/assignments',
      {
        title: 'Informe de pilas',
        instructions: 'Adjunta tu informe.',
        dueDate: null,
        state: 'published',
      },
      cast.teacher,
    );
    state.assignment = assignment;
    state.responses = base + '/assignments/' + assignment.id;

    const draft = await post(
      state.responses + '/my-response/draft',
      { version: 0, assignmentVersion: assignment.version, body: 'Adjunto el informe.' },
      cast.ana,
    );
    state.submission = draft.submission.id;
    state.attachments = state.responses + '/submissions/' + state.submission + '/attachments';

    const file = await h.json(await upload(cast.ana, 'informe final.pdf'), 201);
    state.file = file.id;
    assert.equal(file.mimeType, 'application/pdf');
    assert.equal(file.byteSize, pdf.length);
    const stored = (
      await h.owner.query('SELECT storage_key FROM auluniva.stored_files WHERE id=$1', [file.id])
    ).rows[0].storage_key;
    assert.ok(existsSync(join(storage, stored)), 'el archivo queda en la carpeta temporal');

    const attached = await h.json(
      await h.req(state.attachments, 'PUT', { fileIds: [file.id] }, cast.ana),
      200,
    );
    assert.deepEqual(
      attached.attachments.map((a) => a.name),
      ['informe final.pdf'],
    );
    await get(state.attachments, cast.teacher, 403);

    const sent = await post(
      state.responses + '/my-response/send',
      { version: draft.submission.version, assignmentVersion: assignment.version },
      cast.ana,
    );
    assert.equal(sent.submission.state, 'submitted');
    const frozen = await h.req(state.attachments, 'PUT', { fileIds: [] }, cast.ana);
    assert.equal((await h.json(frozen, 409)).errorCode, 'SUBMISSION_FROZEN');

    const received = await get(state.responses + '/received-responses', cast.teacher);
    assert.ok(JSON.stringify(received).includes(state.submission));
    const seen = await get(state.attachments, cast.teacher);
    assert.equal(seen.frozen, true);
    assert.equal(seen.attachments[0].id, file.id);

    const download = await h.req(
      base + '/files/' + file.id + '/download',
      'GET',
      undefined,
      cast.teacher,
    );
    assert.equal(download.status, 200);
    assert.equal(download.headers.get('x-content-type-options'), 'nosniff');
    assert.match(download.headers.get('content-disposition'), /^attachment;/);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), pdf);

    await post(
      state.responses + '/received-responses/' + state.submission + '/grade',
      { version: 0, scoreUnits: 8500, reason: null },
      cast.teacher,
    );
    const mine = await get(state.responses + '/my-response', cast.ana);
    assert.equal(mine.submission.grade.scoreUnits, 8500);
  });

  test('el estudiante rinde un cuestionario completo y el ensayo queda en la cola', async () => {
    state.questions = [];
    for (const { answer, ...input } of questions) {
      const created = await post(
        base + '/quiz-bank',
        { ...input, pointsUnits: 1000 },
        cast.teacher,
      );
      state.questions.push({ id: created.id, kind: input.kind, answer });
    }
    const quiz = await post(
      base + '/quizzes',
      { title: 'Control integral', state: 'published', maxAttempts: 1, resultsPolicy: 'immediate' },
      cast.teacher,
    );
    state.quiz = base + '/quizzes/' + quiz.id;
    state.quizId = quiz.id;
    const items = await h.json(
      await h.req(
        state.quiz + '/items',
        'PUT',
        { items: state.questions.map((q) => ({ questionId: q.id })) },
        cast.teacher,
      ),
      200,
    );
    assert.equal(items.count, 6);

    const listed = await get(base + '/quizzes?publishedOnly=true', cast.ana);
    assert.deepEqual(
      listed.quizzes.map((q) => q.id),
      [quiz.id],
    );
    const started = await post(state.quiz + '/attempts', {}, cast.ana);
    state.attempt = started.attempt.id;
    assert.equal(started.questions.length, 6);
    assert.doesNotMatch(JSON.stringify(started), /answerKey|acceptedTexts|booleanValue/);

    for (const q of state.questions)
      await h.json(
        await h.req(
          `${state.quiz}/attempts/${state.attempt}/answers/${q.id}`,
          'PATCH',
          q.answer,
          cast.ana,
        ),
        200,
      );
    const resumed = await post(state.quiz + '/attempts', {}, cast.ana);
    assert.equal(resumed.attempt.id, state.attempt);
    assert.ok(resumed.questions.every((q) => q.savedResponse));

    const result = await post(`${state.quiz}/attempts/${state.attempt}/submit`, {}, cast.ana);
    assert.equal(result.needsManualGrading, true);
    assert.deepEqual(result.score, { totalScoreUnits: 4000, maxScoreUnits: 6000 });
    const again = await h.req(state.quiz + '/attempts', 'POST', {}, cast.ana);
    assert.equal((await h.json(again, 409)).errorCode, 'ATTEMPTS_EXHAUSTED');

    const queue = await get(state.quiz + '/essays', cast.teacher);
    assert.equal(queue.essays.length, 1);
    assert.equal(queue.essays[0].studentName, 'Ana Integración');
    state.essay = queue.essays[0].questionId;
    const statistics = await get(state.quiz + '/statistics', cast.teacher);
    assert.equal(statistics.submittedCount, 1);
    assert.equal(statistics.averagePercent, 66.7);
  });

  test('las notas aparecen en el libro, en el CSV y en Mis notas con la ponderación', async () => {
    const book = await get(base + '/gradebook', cast.teacher);
    assert.deepEqual(
      book.items.map((i) => i.title),
      ['Informe de pilas', 'Control integral'],
    );
    const ana = book.rows.find((r) => r.studentName === 'Ana Integración');
    assert.equal(ana.cells[state.assignment.id].percent, 85);
    assert.equal(ana.cells[state.quizId].percent, 66.7);
    assert.equal(ana.finalPercent, 75.9);
    const beto = book.rows.find((r) => r.studentName === 'Beto Integración');
    assert.equal(beto.finalPercent, null);

    await h.json(
      await h.req(
        base + '/gradebook/categories',
        'PUT',
        {
          categories: [
            { name: 'Tareas', source: 'assignment', weightPercent: 60 },
            { name: 'Controles', source: 'quiz', weightPercent: 40 },
          ],
        },
        cast.teacher,
      ),
      200,
    );
    const mine = await get(base + '/gradebook/me', cast.ana);
    assert.equal(mine.finalPercent, 77.7);
    assert.deepEqual(
      mine.items.map((i) => [i.title, i.cell.scoreUnits]),
      [
        ['Informe de pilas', 8500],
        ['Control integral', 4000],
      ],
    );
    assert.doesNotMatch(JSON.stringify(mine), /Beto|Carla/);

    const theirs = await get(base + '/gradebook/me', cast.beto);
    assert.equal(theirs.finalPercent, null);
    assert.ok(theirs.items.every((i) => i.cell.scoreUnits === null));
    assert.doesNotMatch(JSON.stringify(theirs), /Ana|8500|4000/);

    const csv = await h.req(base + '/gradebook/csv', 'GET', undefined, cast.teacher);
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get('content-type'), /^text\/csv/);
    assert.match(await csv.text(), /Ana Integración;.*77,7/);
  });

  test('una respuesta en un foro notifica a quien abrió el tema y a nadie más', async () => {
    const forum = await post(
      base + '/forums',
      { title: 'Consultas', kind: 'discussion' },
      cast.teacher,
    );
    const topics = base + '/forums/' + forum.id + '/topics';
    const topic = await post(topics, { title: 'Duda de pilas', body: '¿Es LIFO?' }, cast.ana);
    state.forum = forum.id;
    state.topic = topic.id;
    const unread = async (cookie) =>
      (await get('notifications', cookie)).notifications.filter((n) => n.kind === 'forum_reply');

    await post(topics + '/' + topic.id + '/posts', { body: 'Añado un dato.' }, cast.ana);
    assert.equal((await unread(cast.ana)).length, 0);
    await post(topics + '/' + topic.id + '/posts', { body: 'Sí, es LIFO.' }, cast.teacher);

    const [notice, ...rest] = await unread(cast.ana);
    assert.equal(rest.length, 0);
    assert.equal(notice.title, 'Nueva respuesta en: Duda de pilas');
    assert.equal(notice.body, 'Sí, es LIFO.');
    assert.equal(notice.readAt, null);
    state.notification = notice.id;
    assert.equal((await unread(cast.beto)).length, 0);
    assert.equal((await unread(cast.teacher)).length, 0);
    const read = await get(topics + '/' + topic.id, cast.ana);
    assert.equal(read.posts.length, 2);

    await post('notifications/' + notice.id + '/read', {}, cast.beto, 404);
    assert.equal((await unread(cast.ana))[0].readAt, null);
    await post('notifications/' + notice.id + '/read', {}, cast.ana);
    assert.ok((await unread(cast.ana))[0].readAt);
    assert.equal((await get('notifications', cast.ana)).unreadCount, 0);

    const announcements = await post(
      base + '/forums',
      { title: 'Avisos', kind: 'announcements' },
      cast.teacher,
    );
    await post(
      base + '/forums/' + announcements.id + '/topics',
      { title: 'Intento', body: 'No debería.' },
      cast.ana,
      403,
    );
  });

  const denied = () => {
    const submission = state.responses + '/received-responses/' + state.submission;
    const attempt = `${state.quiz}/attempts/${state.attempt}`;
    const topic = `${base}/forums/${state.forum}/topics/${state.topic}`;
    return {
      attachments: ['GET', state.attachments],
      download: ['GET', base + '/files/' + state.file + '/download'],
      replaceAttachments: ['PUT', state.attachments, { fileIds: [] }],
      grade: ['POST', submission + '/grade', { version: 1, scoreUnits: 0, reason: 'intruso' }],
      received: ['GET', state.responses + '/received-responses'],
      gradebook: ['GET', base + '/gradebook'],
      csv: ['GET', base + '/gradebook/csv'],
      ownGrades: ['GET', base + '/gradebook/me'],
      categories: ['PUT', base + '/gradebook/categories', { categories: [] }],
      essays: ['GET', state.quiz + '/essays'],
      statistics: ['GET', state.quiz + '/statistics'],
      gradeEssay: ['POST', `${attempt}/essays/${state.essay}/grade`, { awardedUnits: 0 }],
      answer: ['PATCH', `${attempt}/answers/${state.questions[0].id}`, { optionId: 'b' }],
      submitAttempt: ['POST', attempt + '/submit', {}],
      forums: ['GET', base + '/forums'],
      createForum: ['POST', base + '/forums', { title: 'Intruso', kind: 'discussion' }],
      moderate: ['PATCH', topic, { hidden: true }],
      notifications: ['GET', 'notifications'],
      materials: ['GET', base + '/materials'],
      startAttempt: ['POST', state.quiz + '/attempts', {}],
    };
  };
  const expectStatuses = async (cookie, expected) => {
    const calls = denied();
    for (const [name, status] of Object.entries(expected)) {
      const [method, path, body] = calls[name];
      const response = await h.req(path, method, body, cookie);
      assert.equal(response.status, status, `${name}: ${await response.text()}`);
    }
  };
  const snapshot = async () => ({
    book: await get(base + '/gradebook', cast.teacher),
    attachments: await get(state.attachments, cast.ana),
    topic: await get(`${base}/forums/${state.forum}/topics/${state.topic}`, cast.teacher),
    forums: await get(base + '/forums', cast.teacher),
  });

  test('sin sesión no se lee ni se escribe nada', async () => {
    const calls = Object.keys(denied());
    await expectStatuses('', Object.fromEntries(calls.map((name) => [name, 401])));
    assert.equal((await upload('', 'intruso.pdf')).status, 401);
    const foreignOrigin = await h.req(
      base + '/forums',
      'POST',
      { title: 'CSRF', kind: 'discussion' },
      cast.teacher,
      { Origin: web.replace('3000', '4999') },
    );
    assert.equal(foreignOrigin.status, 403);
  });

  test('otro estudiante del curso no accede a la entrega, intento ni libro ajenos', async () => {
    const before = await snapshot();
    await expectStatuses(cast.beto, {
      attachments: 403,
      download: 403,
      replaceAttachments: 403,
      grade: 403,
      received: 403,
      gradebook: 403,
      csv: 403,
      categories: 403,
      essays: 403,
      statistics: 403,
      gradeEssay: 403,
      answer: 404,
      submitAttempt: 404,
      createForum: 403,
      moderate: 403,
    });
    const stolen = await h.json(await upload(cast.beto, 'beto.pdf'), 201);
    const draft = await post(
      state.responses + '/my-response/draft',
      { version: 0, assignmentVersion: state.assignment.version, body: 'Borrador de Beto' },
      cast.beto,
    );
    const own = state.responses + '/submissions/' + draft.submission.id + '/attachments';
    const foreign = await h.req(own, 'PUT', { fileIds: [state.file] }, cast.beto);
    assert.equal((await h.json(foreign, 400)).errorCode, 'INVALID_ATTACHMENT');
    await h.json(await h.req(own, 'PUT', { fileIds: [stolen.id] }, cast.beto), 200);
    await get(own, cast.teacher, 403);
    await get(base + '/files/' + stolen.id + '/download', cast.teacher, 403);
    await get(base + '/files/' + stolen.id + '/download', cast.ana, 403);
    assert.deepEqual(await snapshot(), before);
  });

  test('un estudiante sin matrícula no ve el curso', async () => {
    await expectStatuses(cast.carla, {
      attachments: 404,
      download: 404,
      ownGrades: 404,
      gradebook: 404,
      forums: 404,
      materials: 404,
      startAttempt: 404,
      answer: 404,
    });
    assert.equal((await upload(cast.carla, 'carla.pdf')).status, 404);
  });

  test('el docente con solo lectura y el de otro curso no califican ni ven entregas', async () => {
    const before = await snapshot();
    await expectStatuses(cast.reader, {
      attachments: 403,
      download: 403,
      replaceAttachments: 403,
      grade: 403,
      received: 403,
      gradebook: 403,
      csv: 403,
      categories: 403,
      essays: 403,
      statistics: 403,
      gradeEssay: 403,
      createForum: 403,
      moderate: 403,
      forums: 200,
    });
    await expectStatuses(cast.outsider, {
      attachments: 404,
      download: 404,
      grade: 404,
      received: 404,
      gradebook: 404,
      csv: 404,
      categories: 404,
      essays: 404,
      statistics: 404,
      gradeEssay: 404,
      forums: 404,
      createForum: 404,
      moderate: 404,
    });
    assert.deepEqual(await snapshot(), before);
  });

  test('el docente califica el ensayo y la nota se actualiza en el libro', async () => {
    const graded = await post(
      `${state.quiz}/attempts/${state.attempt}/essays/${state.essay}/grade`,
      { awardedUnits: 500, feedback: 'Falta un ejemplo.' },
      cast.teacher,
    );
    assert.deepEqual(graded, { graded: true, manualScoreUnits: 500, pendingEssays: 0 });
    const mine = await get(base + '/gradebook/me', cast.ana);
    assert.equal(mine.items.find((i) => i.id === state.quizId).cell.scoreUnits, 4500);
    assert.equal(mine.finalPercent, 81);
  });

  test(
    'Mis notas respeta la política de resultados que oculta el puntaje',
    { todo: 'gradebook/me devuelve el puntaje aunque el cuestionario use resultsPolicy never' },
    async () => {
      const quiz = await post(
        base + '/quizzes',
        { title: 'Resultados ocultos', state: 'published', resultsPolicy: 'never' },
        cast.teacher,
      );
      const path = base + '/quizzes/' + quiz.id;
      await h.json(
        await h.req(
          path + '/items',
          'PUT',
          { items: [{ questionId: state.questions[0].id }] },
          cast.teacher,
        ),
        200,
      );
      const started = await post(path + '/attempts', {}, cast.ana);
      const answerPath = `${path}/attempts/${started.attempt.id}/answers/${state.questions[0].id}`;
      await h.json(await h.req(answerPath, 'PATCH', { optionId: 'a' }, cast.ana), 200);
      const result = await post(`${path}/attempts/${started.attempt.id}/submit`, {}, cast.ana);
      assert.equal(result.score, null);
      const mine = await get(base + '/gradebook/me', cast.ana);
      const cell = mine.items.find((i) => i.id === quiz.id).cell;
      assert.equal(cell.scoreUnits, null);
    },
  );
});
