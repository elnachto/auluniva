import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ForumsService } from '../dist/modules/forums/forums.service.js';

const FORUM_ID = '11111111-1111-4111-8111-111111111111';
const TOPIC_ID = '22222222-2222-4222-8222-222222222222';
const POST_ID = '33333333-3333-4333-8333-333333333333';

test('student cannot create forums or moderate topics/posts', async () => {
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn({ query: async () => ({ rowCount: 0, rows: [] }) }, 'inst-1', 'student-1', {
        permissions: ['course:read'],
      }),
  };
  const service = new ForumsService(mockCourses);

  await assert.rejects(
    () => service.createForum('tok', 'c1', { title: 'Consultas', kind: 'discussion' }),
    (err) => err?.getStatus?.() === 403,
  );
  await assert.rejects(
    () => service.moderateTopic('tok', 'c1', FORUM_ID, TOPIC_ID, { pinned: true }),
    (err) => err?.getStatus?.() === 403,
  );
  await assert.rejects(
    () => service.moderatePost('tok', 'c1', FORUM_ID, TOPIC_ID, POST_ID, { hidden: true }),
    (err) => err?.getStatus?.() === 403,
  );
});

test('student cannot create topics or reply in announcements forum', async () => {
  const mockClient = {
    query: async (sql) => {
      if (sql.includes('FROM auluniva.course_forums')) {
        return { rowCount: 1, rows: [{ id: FORUM_ID, kind: 'announcements' }] };
      }
      if (sql.includes('FROM auluniva.forum_topics')) {
        return {
          rowCount: 1,
          rows: [
            {
              id: TOPIC_ID,
              title: 'Aviso',
              author_user_id: 'teacher-1',
              locked: false,
              hidden: false,
              kind: 'announcements',
            },
          ],
        };
      }
      return { rowCount: 0, rows: [] };
    },
  };
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'student-1', { permissions: ['course:read'] }),
  };
  const service = new ForumsService(mockCourses);

  await assert.rejects(
    () => service.createTopic('tok', 'c1', FORUM_ID, { title: 'Hola', body: 'Consulta' }),
    (err) => err?.getStatus?.() === 403,
  );
  await assert.rejects(
    () => service.createPost('tok', 'c1', FORUM_ID, TOPIC_ID, { body: 'Respuesta' }),
    (err) => err?.getStatus?.() === 403,
  );
});

test('nobody can reply to a locked topic', async () => {
  const mockClient = {
    query: async () => ({
      rowCount: 1,
      rows: [
        {
          id: TOPIC_ID,
          title: 'Cerrado',
          author_user_id: 'teacher-1',
          locked: true,
          hidden: false,
          kind: 'discussion',
        },
      ],
    }),
  };
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'teacher-1', { permissions: ['course:read', 'course:structure'] }),
  };
  const service = new ForumsService(mockCourses);

  await assert.rejects(
    () => service.createPost('tok', 'c1', FORUM_ID, TOPIC_ID, { body: 'Intento' }),
    (err) => err?.getStatus?.() === 403,
  );
});

test('teacher can pin, lock, and hide a topic', async () => {
  const mockClient = {
    query: async () => ({
      rowCount: 1,
      rows: [{ pinned: true, locked: true, hidden: false }],
    }),
  };
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'teacher-1', { permissions: ['course:read', 'course:structure'] }),
  };
  const service = new ForumsService(mockCourses);
  const updated = await service.moderateTopic('tok', 'c1', FORUM_ID, TOPIC_ID, {
    pinned: true,
    locked: true,
  });
  assert.deepEqual(updated, { id: TOPIC_ID, pinned: true, locked: true, hidden: false });
});
