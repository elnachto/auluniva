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
