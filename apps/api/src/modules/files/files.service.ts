import { createHash, randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { CoursesService } from '../courses/courses.service.js';
import {
  detectAndValidateMagicBytes,
  MAX_FILE_BYTES,
  sanitizeFileName,
  validateExternalUrl,
} from './magic-bytes.js';
import { FILE_STORAGE_DRIVER, type FileStorageDriver } from './storage.driver.js';

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export type FilePurpose = 'material' | 'submission' | 'general';

interface StoredFileRow {
  id: string;
  owner_user_id: string;
  purpose: FilePurpose;
  original_name: string;
  mime_type: string;
  byte_size: number;
  sha256: string;
  storage_key: string;
  created_at: Date;
}

interface MaterialRow {
  id: string;
  unit_id: string | null;
  unit_title: string | null;
  unit_state: string | null;
  title: string;
  description: string;
  kind: 'file' | 'link';
  file_id: string | null;
  file_name: string | null;
  file_mime: string | null;
  file_bytes: number | null;
  external_url: string | null;
  state: 'draft' | 'published';
  position: number;
  created_at: Date;
  updated_at: Date;
}

function projectMaterial(row: MaterialRow) {
  return {
    id: row.id,
    unit: row.unit_id
      ? { id: row.unit_id, title: row.unit_title ?? '', state: row.unit_state ?? 'draft' }
      : null,
    title: row.title,
    description: row.description,
    kind: row.kind,
    file: row.file_id
      ? {
          id: row.file_id,
          name: row.file_name ?? '',
          mimeType: row.file_mime ?? 'application/octet-stream',
          byteSize: Number(row.file_bytes ?? 0),
        }
      : null,
    externalUrl: row.external_url,
    state: row.state,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

@Injectable()
export class FilesService {
  constructor(
    private readonly courses: CoursesService,
    @Inject(FILE_STORAGE_DRIVER) private readonly storage: FileStorageDriver,
  ) {}

  uploadFile(
    token: string,
    courseId: string,
    rawName: string,
    purpose: FilePurpose,
    buffer: Buffer,
  ) {
    if (buffer.length > MAX_FILE_BYTES) {
      throw new PayloadTooLargeException({
        errorCode: 'FILE_TOO_LARGE',
        message: 'El archivo supera el límite máximo de 25 MB.',
      });
    }
    const cleanName = sanitizeFileName(rawName);
    const verified = detectAndValidateMagicBytes(buffer, cleanName);
    if (!verified) {
      throw new BadRequestException({
        errorCode: 'UNSUPPORTED_FILE_TYPE',
        message: 'El tipo de archivo no está permitido o no coincide con su contenido real.',
      });
    }

    const requiredCap = purpose === 'material' ? 'course:structure' : 'course:read';
    return this.courses.withCourseAccess(token, courseId, requiredCap, true, async (client, institution, user) => {
      const sha256 = createHash('sha256').update(buffer).digest('hex');
      const fileId = randomUUID();
      const storageKey = `${institution}/${courseId}/${fileId}${verified.extension}`;

      await this.storage.put(storageKey, buffer);

      const inserted = await client.query<StoredFileRow>(
        `INSERT INTO auluniva.stored_files (
           id, institution_id, course_id, owner_user_id, purpose,
           original_name, mime_type, byte_size, sha256, storage_key
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id, owner_user_id, purpose, original_name, mime_type, byte_size, sha256, storage_key, created_at`,
        [fileId, institution, courseId, user, purpose, cleanName, verified.mimeType, buffer.length, sha256, storageKey],
      );
      const row = inserted.rows[0];
      return {
        id: row.id,
        name: row.original_name,
        mimeType: row.mime_type,
        byteSize: row.byte_size,
        purpose: row.purpose,
        createdAt: row.created_at.toISOString(),
      };
    });
  }

  downloadFile(
    token: string,
    courseId: string,
    fileId: string,
  ): Promise<{ stream: Readable; fileName: string; mimeType: string; byteSize: number }> {
    if (!UUID_RE.test(fileId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador de archivo inválido.' });
    }
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, user, course) => {
      const res = await client.query<StoredFileRow>(
        `SELECT id, owner_user_id, purpose, original_name, mime_type, byte_size, sha256, storage_key, created_at
         FROM auluniva.stored_files
         WHERE institution_id=$1 AND course_id=$2 AND id=$3`,
        [institution, courseId, fileId],
      );
      if (!res.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Archivo no disponible.' });
      }
      const row = res.rows[0];
      const canManage = course.permissions.includes('course:structure');
      const canReview = course.permissions.includes('submission:review');

      if (row.purpose === 'submission' && row.owner_user_id !== user) {
        if (!canReview) {
          throw new ForbiddenException({
            errorCode: 'FORBIDDEN',
            message: 'Sin permiso para descargar esta entrega.',
          });
        }
        const linked = await client.query(
          `SELECT 1
           FROM auluniva.submission_attachments a
           JOIN auluniva.assignment_submissions s
             ON (s.institution_id, s.course_id, s.assignment_id, s.id)
              = (a.institution_id, a.course_id, a.assignment_id, a.submission_id)
           WHERE a.institution_id=$1 AND a.course_id=$2 AND a.file_id=$3
             AND s.state='submitted'
           LIMIT 1`,
          [institution, courseId, fileId],
        );
        if (!linked.rowCount) {
          throw new ForbiddenException({
            errorCode: 'FORBIDDEN',
            message: 'Solo se pueden descargar adjuntos de entregas enviadas.',
          });
        }
      }
      if (row.purpose === 'material' && !canManage) {
        const visible = await client.query(
          `SELECT 1 FROM auluniva.course_materials m
           LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (m.institution_id, m.course_id, m.unit_id)
           WHERE m.institution_id=$1 AND m.course_id=$2 AND m.file_id=$3
             AND m.state='published' AND (m.unit_id IS NULL OR u.state='published')
           LIMIT 1`,
          [institution, courseId, fileId],
        );
        if (!visible.rowCount) {
          throw new ForbiddenException({ errorCode: 'FORBIDDEN', message: 'Este material no está publicado.' });
        }
      }

      const stream = await this.storage.getStream(row.storage_key);
      return {
        stream,
        fileName: row.original_name,
        mimeType: row.mime_type,
        byteSize: row.byte_size,
      };
    });
  }

  listMaterials(token: string, courseId: string, publishedOnly = false) {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, _user, course) => {
      const canManage = course.permissions.includes('course:structure');
      const visibleOnly = publishedOnly || !canManage;
      const rows = (
        await client.query<MaterialRow>(
          `SELECT m.id, m.unit_id, u.title AS unit_title, u.state AS unit_state,
             m.title, m.description, m.kind, m.file_id,
             f.original_name AS file_name, f.mime_type AS file_mime, f.byte_size AS file_bytes,
             m.external_url, m.state, m.position, m.created_at, m.updated_at
           FROM auluniva.course_materials m
           LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (m.institution_id, m.course_id, m.unit_id)
           LEFT JOIN auluniva.stored_files f ON (f.institution_id, f.course_id, f.id) = (m.institution_id, m.course_id, m.file_id)
           WHERE m.institution_id=$1 AND m.course_id=$2
             AND (NOT $3::boolean OR (m.state='published' AND (m.unit_id IS NULL OR u.state='published')))
           ORDER BY m.position ASC, m.created_at ASC`,
          [institution, courseId, visibleOnly],
        )
      ).rows;
      return { materials: rows.map(projectMaterial) };
    });
  }

  createMaterial(token: string, courseId: string, raw: unknown) {
    if (!raw || typeof raw !== 'object') {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Datos de material inválidos.' });
    }
    const body = raw as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 200) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Título inválido.' });
    }
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '';
    const kind = body.kind === 'link' ? 'link' : body.kind === 'file' ? 'file' : null;
    if (!kind) throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Tipo de material inválido.' });
    const unitId =
      typeof body.unitId === 'string' && UUID_RE.test(body.unitId) ? body.unitId.toLowerCase() : null;
    const state = body.state === 'published' ? 'published' : 'draft';
    const fileId =
      kind === 'file' && typeof body.fileId === 'string' && UUID_RE.test(body.fileId)
        ? body.fileId.toLowerCase()
        : null;
    const externalUrl =
      kind === 'link' && typeof body.externalUrl === 'string'
        ? validateExternalUrl(body.externalUrl)
        : null;
    if (kind === 'file' && !fileId) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Falta el archivo adjunto.' });
    }
    if (kind === 'link' && !externalUrl) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'El enlace debe comenzar por http:// o https://.' });
    }

    return this.courses.withCourseAccess(token, courseId, 'course:structure', true, async (client, institution, user) => {
      const nextPos = (
        await client.query<{ pos: number }>(
          'SELECT COALESCE(max(position), 0)::int + 1 AS pos FROM auluniva.course_materials WHERE institution_id=$1 AND course_id=$2',
          [institution, courseId],
        )
      ).rows[0].pos;
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO auluniva.course_materials (
           institution_id, course_id, unit_id, title, description, kind, file_id, external_url, state, position, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING id`,
        [institution, courseId, unitId, title, description, kind, fileId, externalUrl, state, nextPos, user],
      );
      const row = (
        await client.query<MaterialRow>(
          `SELECT m.id, m.unit_id, u.title AS unit_title, u.state AS unit_state,
             m.title, m.description, m.kind, m.file_id,
             f.original_name AS file_name, f.mime_type AS file_mime, f.byte_size AS file_bytes,
             m.external_url, m.state, m.position, m.created_at, m.updated_at
           FROM auluniva.course_materials m
           LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (m.institution_id, m.course_id, m.unit_id)
           LEFT JOIN auluniva.stored_files f ON (f.institution_id, f.course_id, f.id) = (m.institution_id, m.course_id, m.file_id)
           WHERE m.id=$1`,
          [inserted.rows[0].id],
        )
      ).rows[0];
      return projectMaterial(row);
    });
  }

  updateMaterialState(token: string, courseId: string, materialId: string, state: 'draft' | 'published') {
    if (!UUID_RE.test(materialId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    return this.courses.withCourseAccess(token, courseId, 'course:structure', true, async (client, institution) => {
      const res = await client.query(
        `UPDATE auluniva.course_materials SET state=$4, updated_at=clock_timestamp()
         WHERE institution_id=$1 AND course_id=$2 AND id=$3`,
        [institution, courseId, materialId, state],
      );
      if (!res.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Material no encontrado.' });
      return { id: materialId, state };
    });
  }

  deleteMaterial(token: string, courseId: string, materialId: string) {
    if (!UUID_RE.test(materialId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    return this.courses.withCourseAccess(token, courseId, 'course:structure', true, async (client, institution) => {
      const res = await client.query(
        'DELETE FROM auluniva.course_materials WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [institution, courseId, materialId],
      );
      if (!res.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Material no encontrado.' });
      return { deleted: true };
    });
  }

  listSubmissionAttachments(
    token: string,
    courseId: string,
    assignmentId: string,
    submissionId: string,
  ) {
    if (!UUID_RE.test(assignmentId) || !UUID_RE.test(submissionId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, user, course) => {
      const subRes = await client.query<{ id: string; user_id: string; state: 'draft' | 'submitted' }>(
        `SELECT id, user_id, state
         FROM auluniva.assignment_submissions
         WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND id=$4`,
        [institution, courseId, assignmentId, submissionId],
      );
      if (!subRes.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Entrega no encontrada.' });
      }
      const sub = subRes.rows[0];
      const canReview = course.permissions.includes('submission:review');
      if (sub.user_id !== user && !(canReview && sub.state === 'submitted')) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'Sin permiso para consultar los adjuntos de esta entrega.',
        });
      }

      const rows = (
        await client.query<StoredFileRow>(
          `SELECT f.id, f.owner_user_id, f.purpose, f.original_name, f.mime_type, f.byte_size, f.sha256, f.storage_key, f.created_at
           FROM auluniva.submission_attachments a
           JOIN auluniva.stored_files f
             ON (f.institution_id, f.course_id, f.id) = (a.institution_id, a.course_id, a.file_id)
           WHERE a.institution_id=$1 AND a.course_id=$2 AND a.assignment_id=$3 AND a.submission_id=$4
           ORDER BY a.position ASC`,
          [institution, courseId, assignmentId, submissionId],
        )
      ).rows;

      return {
        frozen: sub.state === 'submitted',
        attachments: rows.map((row) => ({
          id: row.id,
          name: row.original_name,
          mimeType: row.mime_type,
          byteSize: row.byte_size,
          purpose: row.purpose,
          createdAt: row.created_at.toISOString(),
        })),
      };
    });
  }

  setSubmissionAttachments(
    token: string,
    courseId: string,
    assignmentId: string,
    submissionId: string,
    rawFileIds: unknown,
  ) {
    if (!UUID_RE.test(assignmentId) || !UUID_RE.test(submissionId)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador inválido.' });
    }
    if (!Array.isArray(rawFileIds)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Lista de adjuntos inválida.' });
    }
    const uniqueIds: string[] = [];
    for (const item of rawFileIds) {
      if (typeof item !== 'string' || !UUID_RE.test(item)) {
        throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Identificador de archivo inválido.' });
      }
      const normalized = item.toLowerCase();
      if (!uniqueIds.includes(normalized)) uniqueIds.push(normalized);
    }
    if (uniqueIds.length > 5) {
      throw new BadRequestException({
        errorCode: 'ATTACHMENT_LIMIT',
        message: 'Solo se permiten hasta 5 archivos adjuntos por entrega.',
      });
    }

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user) => {
      const subRes = await client.query<{ id: string; user_id: string; state: 'draft' | 'submitted' }>(
        `SELECT id, user_id, state
         FROM auluniva.assignment_submissions
         WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND id=$4
         FOR UPDATE`,
        [institution, courseId, assignmentId, submissionId],
      );
      if (!subRes.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Entrega no encontrada.' });
      }
      const sub = subRes.rows[0];
      if (sub.user_id !== user) {
        throw new ForbiddenException({
          errorCode: 'FORBIDDEN',
          message: 'Solo puedes modificar los adjuntos de tu propia entrega.',
        });
      }
      if (sub.state === 'submitted') {
        throw new ConflictException({
          errorCode: 'SUBMISSION_FROZEN',
          message: 'La entrega ya fue enviada y sus adjuntos quedaron congelados.',
        });
      }

      if (uniqueIds.length > 0) {
        const owned = await client.query<{ id: string }>(
          `SELECT id
           FROM auluniva.stored_files
           WHERE institution_id=$1 AND course_id=$2 AND owner_user_id=$3
             AND purpose='submission' AND id = ANY($4::uuid[])`,
          [institution, courseId, user, uniqueIds],
        );
        if (owned.rowCount !== uniqueIds.length) {
          throw new BadRequestException({
            errorCode: 'INVALID_ATTACHMENT',
            message: 'Alguno de los archivos no pertenece a tu entrega en este curso.',
          });
        }
      }

      await client.query(
        `DELETE FROM auluniva.submission_attachments
         WHERE institution_id=$1 AND course_id=$2 AND assignment_id=$3 AND submission_id=$4`,
        [institution, courseId, assignmentId, submissionId],
      );

      for (let idx = 0; idx < uniqueIds.length; idx += 1) {
        await client.query(
          `INSERT INTO auluniva.submission_attachments (
             institution_id, course_id, assignment_id, submission_id, file_id, position
           ) VALUES ($1,$2,$3,$4,$5,$6)`,
          [institution, courseId, assignmentId, submissionId, uniqueIds[idx], idx + 1],
        );
      }

      const rows = (
        await client.query<StoredFileRow>(
          `SELECT f.id, f.owner_user_id, f.purpose, f.original_name, f.mime_type, f.byte_size, f.sha256, f.storage_key, f.created_at
           FROM auluniva.submission_attachments a
           JOIN auluniva.stored_files f
             ON (f.institution_id, f.course_id, f.id) = (a.institution_id, a.course_id, a.file_id)
           WHERE a.institution_id=$1 AND a.course_id=$2 AND a.assignment_id=$3 AND a.submission_id=$4
           ORDER BY a.position ASC`,
          [institution, courseId, assignmentId, submissionId],
        )
      ).rows;

      return {
        frozen: false,
        attachments: rows.map((row) => ({
          id: row.id,
          name: row.original_name,
          mimeType: row.mime_type,
          byteSize: row.byte_size,
          purpose: row.purpose,
          createdAt: row.created_at.toISOString(),
        })),
      };
    });
  }
}
