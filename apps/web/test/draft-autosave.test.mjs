import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDraftAutosave } from '../src/lib/draft-autosave.ts';

function fixture(save, initial = null) {
  const states = [],
    saved = [];
  const queue = createDraftAutosave({
    initial,
    assignmentVersion: 7,
    save,
    onSaved: (row) => saved.push(row),
    onState: (state) => states.push(state),
  });
  return { queue, states, saved };
}

test('guarda automáticamente tras la pausa y consolida pulsaciones consecutivas', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  const { queue, saved } = fixture(async (version, assignmentVersion, body) => {
    calls.push({ version, assignmentVersion, body });
    return { version: version + 1, body };
  });
  queue.edit('primera');
  context.mock.timers.tick(600);
  queue.edit('respuesta completa');
  context.mock.timers.tick(999);
  await Promise.resolve();
  assert.equal(calls.length, 0);
  context.mock.timers.tick(1);
  await queue.flush();
  assert.deepEqual(calls, [{ version: 0, assignmentVersion: 7, body: 'respuesta completa' }]);
  assert.equal(saved[0].body, 'respuesta completa');
  queue.dispose();
});

test('escribir durante una petición conserva el texto nuevo y encadena la versión confirmada', async () => {
  let release;
  const calls = [];
  const { queue, saved, states } = fixture(
    (version, assignmentVersion, body) => {
      calls.push({ version, assignmentVersion, body });
      if (calls.length === 1)
        return new Promise((done) => {
          release = done;
        });
      return Promise.resolve({ version: version + 1, body });
    },
    { version: 3, body: 'guardado' },
  );
  queue.edit('cambio uno');
  const pending = queue.flush();
  await Promise.resolve();
  queue.edit('cambio dos');
  release({ version: 4, body: 'cambio uno' });
  await pending;
  assert.deepEqual(
    calls.map((row) => [row.version, row.body]),
    [
      [3, 'cambio uno'],
      [4, 'cambio dos'],
    ],
  );
  assert.equal(saved.at(-1).body, 'cambio dos');
  assert.deepEqual(states.at(-1), { saving: false, dirty: false, blocked: false, error: null });
  queue.dispose();
});

test('conflicto, revocación o respuesta incierta bloquean reintentos automáticos y conservan cambios', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  for (const code of ['409', '403', 'unconfirmed']) {
    const error = new Error(code);
    let calls = 0;
    const { queue, states } = fixture(async () => {
      calls++;
      throw error;
    });
    queue.edit('conservar esta respuesta');
    await assert.rejects(queue.flush(), error);
    queue.edit('también este cambio');
    context.mock.timers.tick(60_000);
    await assert.rejects(queue.flush(), error);
    assert.equal(calls, 1);
    assert.equal(states.at(-1).dirty, true);
    assert.equal(states.at(-1).blocked, true);
    queue.dispose();
  }
});

test('no repite guardados sin cambios y conserva el borrado completo de un borrador', async () => {
  const calls = [];
  const { queue } = fixture(
    async (version, _assignment, body) => {
      calls.push(body);
      return { version: version + 1, body };
    },
    { version: 2, body: 'anterior' },
  );
  queue.edit('anterior');
  await queue.flush();
  assert.equal(calls.length, 0);
  queue.edit('');
  await queue.flush();
  assert.deepEqual(calls, ['']);
  queue.dispose();
});

test('revisar instrucciones nuevas permite renovar el snapshot sin alterar el texto', async () => {
  const calls = [];
  const { queue } = fixture(
    async (version, assignmentVersion, body) => {
      calls.push({ version, assignmentVersion, body });
      return { version: version + 1, body };
    },
    { version: 3, body: 'Respuesta conservada' },
  );
  queue.pause(true);
  await queue.flush(true);
  assert.deepEqual(calls, [{ version: 3, assignmentVersion: 7, body: 'Respuesta conservada' }]);
  queue.dispose();
});

test('el cierre de recepción pausa el temporizador y desmontar impide actualizaciones tardías', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let release,
    calls = 0;
  const { queue, saved } = fixture(() => {
    calls++;
    return new Promise((done) => {
      release = done;
    });
  });
  queue.edit('pendiente');
  queue.pause(true);
  context.mock.timers.tick(2000);
  await Promise.resolve();
  assert.equal(calls, 0);
  queue.pause(false);
  const pending = queue.flush();
  await Promise.resolve();
  queue.dispose();
  release({ version: 1, body: 'pendiente' });
  await pending;
  assert.deepEqual(saved, []);
  await assert.rejects(queue.flush());
});
