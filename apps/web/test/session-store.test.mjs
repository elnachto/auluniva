import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionStore } from '../src/lib/session-store.ts';

const account = () => ({ user: { id: 'student' }, expiresAt: '2026-12-31T23:59:59Z' });

test('todos los consumidores y el montaje doble comparten una sola consulta inicial', async () => {
  let calls = 0;
  let resolve;
  const store = createSessionStore(() => {
    calls++;
    return new Promise((done) => {
      resolve = done;
    });
  });
  const reads = Array.from({ length: 12 }, () => store.read());
  await Promise.resolve();
  assert.equal(calls, 1);
  resolve(account());
  const sessions = await Promise.all(reads);
  assert.ok(sessions.every((session) => session === sessions[0]));
  assert.equal(store.getSnapshot().loading, false);
  await store.read();
  assert.equal(calls, 1);
});

test('focus y visibilitychange se limitan a 60 segundos sin volver a loading', async () => {
  let now = 0;
  let calls = 0;
  let release;
  const store = createSessionStore(
    () => {
      calls++;
      return calls === 1
        ? Promise.resolve(account())
        : new Promise((done) => {
            release = done;
          });
    },
    () => now,
  );
  await store.read();
  const original = store.getSnapshot().session;
  now = 59_999;
  await store.refresh();
  assert.equal(calls, 1);
  now = 60_000;
  const focus = store.refresh();
  const visibility = store.refresh();
  await Promise.resolve();
  assert.equal(calls, 2);
  assert.equal(store.getSnapshot().loading, false);
  assert.equal(store.getSnapshot().session, original);
  release(account());
  await Promise.all([focus, visibility]);
  assert.equal(store.getSnapshot().session, original);
});

test('una caída temporal conserva contenido y no dispara reintentos por cada foco', async () => {
  let now = 0;
  let calls = 0;
  const failure = new Error('offline');
  const store = createSessionStore(
    async () => {
      if (++calls > 1) throw failure;
      return account();
    },
    () => now,
  );
  await store.read();
  const original = store.getSnapshot().session;
  now = 60_000;
  await assert.rejects(store.refresh(), failure);
  assert.equal(store.getSnapshot().loading, false);
  assert.equal(store.getSnapshot().session, original);
  await store.refresh();
  assert.equal(calls, 2);
  assert.equal(await store.read(), original);
});

test('una sesión rechazada retira los datos privados para todos los suscriptores', async () => {
  let calls = 0;
  const store = createSessionStore(async () => (++calls === 1 ? account() : null));
  let notifications = 0;
  const unsubscribe = store.subscribe(() => notifications++);
  await store.read();
  await store.refresh(true);
  assert.deepEqual(store.getSnapshot(), { session: null, loading: false, error: null });
  assert.equal(notifications, 2);
  unsubscribe();
  store.clear();
  assert.equal(notifications, 2);
});

test('cerrar sesión impide que una consulta anterior restaure autoridad', async () => {
  let release;
  const store = createSessionStore(
    () =>
      new Promise((done) => {
        release = done;
      }),
  );
  const pending = store.read();
  await Promise.resolve();
  store.clear();
  release(account());
  assert.equal(await pending, null);
  assert.equal(store.getSnapshot().session, null);
  assert.equal(await store.read(), null);
});

test('entrar con otra cuenta invalida la sesión anterior y consulta una sola vez', async () => {
  let calls = 0;
  const store = createSessionStore(async () => ({ user: { id: String(++calls) } }));
  await store.read();
  store.reset();
  const result = await Promise.all([store.refresh(true), store.read(), store.refresh(true)]);
  assert.ok(result.every((session) => session.user.id === '2'));
  assert.equal(calls, 2);
  assert.equal(store.getServerSnapshot().session, null);
});
