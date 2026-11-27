import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NotificationsService } from '../dist/modules/notifications/notifications.service.js';

const NOTIF_ID = '11111111-1111-4111-8111-111111111111';
const USER_A = '22222222-2222-4222-8222-222222222222';
const USER_B = '33333333-3333-4333-8333-333333333333';

test('listMine scopes notifications to the authenticated user and computes unreadCount', async () => {
  const queries = [];
  const mockClient = {
    query: async (sql, params) => {
      queries.push({ sql, params });
      if (sql.includes('SELECT count(*)::int AS unread')) {
        return { rowCount: 1, rows: [{ unread: 2 }] };
      }
      if (sql.includes('FROM auluniva.notifications')) {
        return {
          rowCount: 1,
          rows: [
            {
              id: NOTIF_ID,
              kind: 'grade_published',
              title: 'Nueva calificación publicada',
              body: 'Programación 1',
              href: '/aula/cursos/c1',
              read_at: null,
              created_at: new Date('2026-11-27T01:00:00Z'),
            },
          ],
        };
      }
      return { rowCount: 0, rows: [] };
    },
  };
  const service = new NotificationsService(
    { transaction: async (fn) => fn(mockClient) },
    { readSession: async () => ({ institution: { id: 'inst-1' }, user: { id: USER_A }, role: 'staff' }) },
  );

  const res = await service.listMine('tok');
  assert.equal(res.unreadCount, 2);
  assert.equal(res.notifications.length, 1);
  assert.equal(res.notifications[0].kind, 'grade_published');
  assert.ok(queries.some((q) => q.params?.[1] === USER_A));
});

test('markRead rejects marking another user notification as read (404)', async () => {
  const mockClient = {
    query: async () => ({ rowCount: 0, rows: [] }),
  };
  const service = new NotificationsService(
    { transaction: async (fn) => fn(mockClient) },
    { readSession: async () => ({ institution: { id: 'inst-1' }, user: { id: USER_B }, role: 'student' }) },
  );

  await assert.rejects(
    () => service.markRead('tok', NOTIF_ID),
    (err) => err?.getStatus?.() === 404,
  );
});

test('notifyInTx deduplicates recipients and ignores invalid UUIDs', async () => {
  const inserted = [];
  const mockClient = {
    query: async (_sql, params) => {
      inserted.push(params[1]);
      return { rowCount: 1, rows: [] };
    },
  };
  const service = new NotificationsService({}, {});

  await service.notifyInTx(mockClient, {
    institutionId: 'inst-1',
    userIds: [USER_A, USER_A, 'not-a-uuid', USER_B],
    kind: 'forum_reply',
    title: 'Nueva respuesta en el foro',
    body: 'Consulta sobre punteros',
    href: '/aula/cursos/c1',
  });

  assert.deepEqual(inserted, [USER_A, USER_B]);
});
