import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  detectAndValidateMagicBytes,
  MAX_FILE_BYTES,
  sanitizeFileName,
  validateExternalUrl,
} from '../dist/modules/files/magic-bytes.js';
import { FilesService } from '../dist/modules/files/files.service.js';

test('validates real magic bytes for PDF, PNG, JPEG, ZIP/DOCX, and UTF-8 text', () => {
  assert.deepEqual(
    detectAndValidateMagicBytes(Buffer.from('%PDF-1.7\n1 0 obj'), 'guia.pdf'),
    { mimeType: 'application/pdf', extension: '.pdf' },
  );
  assert.deepEqual(
    detectAndValidateMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]), 'diagrama.png'),
    { mimeType: 'image/png', extension: '.png' },
  );
  assert.deepEqual(
    detectAndValidateMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'foto.jpg'),
    { mimeType: 'image/jpeg', extension: '.jpg' },
  );
  assert.deepEqual(
    detectAndValidateMagicBytes(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14]), 'apuntes.docx'),
    {
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      extension: '.docx',
    },
  );
  assert.deepEqual(
    detectAndValidateMagicBytes(Buffer.from('function f(x) { return x + 1; }\n', 'utf8'), 'solucion.ts'),
    { mimeType: 'text/plain; charset=utf-8', extension: '.ts' },
  );
});

test('rejects executables, spoofed extensions, empty buffers, and files over 25 MB', () => {
  assert.equal(detectAndValidateMagicBytes(Buffer.from('MZ\x90\x00fake'), 'guia.pdf'), null);
  assert.equal(detectAndValidateMagicBytes(Buffer.from([0x7f, 0x45, 0x4c, 0x46]), 'readme.txt'), null);
  assert.equal(detectAndValidateMagicBytes(Buffer.alloc(0), 'empty.pdf'), null);
  assert.equal(detectAndValidateMagicBytes(Buffer.from('hello'), 'unknown.bin'), null);
  assert.equal(MAX_FILE_BYTES, 25 * 1024 * 1024);
});

test('validates external material URLs and sanitizes file names', () => {
  assert.equal(validateExternalUrl('https://developer.mozilla.org/es/'), 'https://developer.mozilla.org/es/');
  assert.equal(validateExternalUrl('javascript:alert(1)'), null);
  assert.equal(validateExternalUrl('file:///etc/passwd'), null);
  assert.equal(sanitizeFileName('../../secret\\plan.pdf'), '.._.._secret_plan.pdf');
});

test('blocks unauthorized students from uploading materials or creating materials', async () => {
  const forbidden = new Error('FORBIDDEN');
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, cap) => {
      if (cap === 'course:structure') throw forbidden;
      return {};
    },
  };
  const service = new FilesService(mockCourses, { put: async () => {}, getStream: async () => null, remove: async () => {} });
  await assert.rejects(
    () => service.uploadFile('tok', 'c1', 'guia.pdf', 'material', Buffer.from('%PDF-1.7\n')),
    forbidden,
  );
  await assert.rejects(
    () => service.createMaterial('tok', 'c1', { title: 'Link', kind: 'link', externalUrl: 'https://example.org' }),
    forbidden,
  );
});

const FILE_ID = '11111111-1111-4111-8111-111111111111';
const ASSIGN_ID = '22222222-2222-4222-8222-222222222222';
const SUB_ID = '33333333-3333-4333-8333-333333333333';

function makeSubmissionFileRow(ownerUserId) {
  return {
    id: FILE_ID,
    owner_user_id: ownerUserId,
    purpose: 'submission',
    original_name: 'tarea.pdf',
    mime_type: 'application/pdf',
    byte_size: 120,
    sha256: 'a'.repeat(64),
    storage_key: 'inst/course/file.pdf',
    created_at: new Date('2026-11-27T00:00:00Z'),
  };
}

test('reviewer with submission:review cannot download draft or unlinked submission files', async () => {
  const mockClient = {
    query: async (sql) => {
      if (sql.includes('FROM auluniva.stored_files')) {
        return { rowCount: 1, rows: [makeSubmissionFileRow('student-1')] };
      }
      if (sql.includes('FROM auluniva.submission_attachments')) {
        return { rowCount: 0, rows: [] };
      }
      return { rowCount: 0, rows: [] };
    },
  };
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'teacher-1', { permissions: ['course:read', 'submission:review'] }),
  };
  const service = new FilesService(mockCourses, {
    put: async () => {},
    getStream: async () => 'stream',
    remove: async () => {},
  });

  await assert.rejects(
    () => service.downloadFile('tok', 'c1', FILE_ID),
    (err) => err?.getStatus?.() === 403,
  );
});

test('reviewer with submission:review can download attachment linked to a submitted submission', async () => {
  const mockClient = {
    query: async (sql) => {
      if (sql.includes('FROM auluniva.stored_files')) {
        return { rowCount: 1, rows: [makeSubmissionFileRow('student-1')] };
      }
      if (sql.includes('FROM auluniva.submission_attachments') && sql.includes("s.state='submitted'")) {
        return { rowCount: 1, rows: [{ '?column?': 1 }] };
      }
      return { rowCount: 0, rows: [] };
    },
  };
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(mockClient, 'inst-1', 'teacher-1', { permissions: ['course:read', 'submission:review'] }),
  };
  const service = new FilesService(mockCourses, {
    put: async () => {},
    getStream: async () => 'stream-ok',
    remove: async () => {},
  });

  const result = await service.downloadFile('tok', 'c1', FILE_ID);
  assert.equal(result.fileName, 'tarea.pdf');
  assert.equal(result.stream, 'stream-ok');
});

test('owner can always download own draft submission file, other students cannot', async () => {
  const mockClient = {
    query: async (sql) => {
      if (sql.includes('FROM auluniva.stored_files')) {
        return { rowCount: 1, rows: [makeSubmissionFileRow('student-1')] };
      }
      return { rowCount: 0, rows: [] };
    },
  };
  const storage = { put: async () => {}, getStream: async () => 'owner-stream', remove: async () => {} };

  const ownerService = new FilesService(
    {
      withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
        fn(mockClient, 'inst-1', 'student-1', { permissions: ['course:read'] }),
    },
    storage,
  );
  const owned = await ownerService.downloadFile('tok', 'c1', FILE_ID);
  assert.equal(owned.stream, 'owner-stream');

  const peerService = new FilesService(
    {
      withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
        fn(mockClient, 'inst-1', 'student-2', { permissions: ['course:read'] }),
    },
    storage,
  );
  await assert.rejects(
    () => peerService.downloadFile('tok', 'c1', FILE_ID),
    (err) => err?.getStatus?.() === 403,
  );
});

test('setSubmissionAttachments enforces 5-file cap and freezes once submitted', async () => {
  const mockCourses = {
    withCourseAccess: async (_token, _courseId, _cap, _write, fn) =>
      fn(
        {
          query: async () => ({
            rowCount: 1,
            rows: [{ id: SUB_ID, user_id: 'student-1', state: 'submitted' }],
          }),
        },
        'inst-1',
        'student-1',
        { permissions: ['course:read'] },
      ),
  };
  const service = new FilesService(mockCourses, {
    put: async () => {},
    getStream: async () => null,
    remove: async () => {},
  });

  const sixIds = Array.from({ length: 6 }, (_, i) => `11111111-1111-4111-8111-11111111111${i}`);
  assert.throws(
    () => service.setSubmissionAttachments('tok', 'c1', ASSIGN_ID, SUB_ID, sixIds),
    (err) => err?.getStatus?.() === 400,
  );

  await assert.rejects(
    () => service.setSubmissionAttachments('tok', 'c1', ASSIGN_ID, SUB_ID, [FILE_ID]),
    (err) => err?.getStatus?.() === 409,
  );
});
