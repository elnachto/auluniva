import {
  validCourseLayout,
  type CourseLayoutDocument,
  type CourseSectionKey,
} from '@auluniva/appearance/course-layout';
import type { MessageKey } from '../i18n/catalog';
import { isContentFormat, type ContentFormat } from './rich-text';
import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export type { CourseLayoutDocument, CourseSectionKey };
export interface CourseLayout extends CourseLayoutDocument {
  version: number;
  updatedAt: string | null;
}
export interface CourseUnit {
  id: string;
  title: string;
  content: string;
  format?: ContentFormat;
  state: 'draft' | 'published' | 'archived';
  version: number;
  createdAt: string;
  updatedAt: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
}
export interface UnitPage {
  units: CourseUnit[];
  nextCursor: string | null;
}
export const sectionMessageKeys: Record<CourseSectionKey, MessageKey> = {
  overview: 'course.about',
  announcements: 'announcement.title',
  units: 'learningUnit.title',
  assignments: 'assignment.title',
};
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function layout(v: unknown): v is CourseLayout {
  if (!v || typeof v !== 'object') return false;
  const { version, updatedAt, ...doc } = v as CourseLayout;
  return (
    validCourseLayout(doc) &&
    Number.isSafeInteger(version) &&
    version >= 0 &&
    (updatedAt === null
      ? version === 0
      : typeof updatedAt === 'string' && Number.isFinite(Date.parse(updatedAt)))
  );
}
function unit(v: unknown): v is CourseUnit {
  if (!v || typeof v !== 'object') return false;
  const u = v as CourseUnit;
  return (
    uuid(u.id) &&
    typeof u.title === 'string' &&
    u.title.length >= 2 &&
    u.title.length <= 160 &&
    isContentFormat(u.format) &&
    typeof u.content === 'string' &&
    u.content.length > 0 &&
    u.content.length <= 8000 &&
    ['draft', 'published', 'archived'].includes(u.state) &&
    Number.isSafeInteger(u.version) &&
    u.version > 0 &&
    [u.canMoveUp, u.canMoveDown].every((b) => typeof b === 'boolean') &&
    [u.createdAt, u.updatedAt].every((d) => typeof d === 'string' && Number.isFinite(Date.parse(d)))
  );
}
async function request(
  courseId: string,
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch('/api/v1/courses/' + encodeURIComponent(courseId) + path, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
      headers: body ? { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' } : {},
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new UiError('error.unconfirmed');
  }
  reportSessionResponse(r.status, signal);
  const data: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'STRUCTURE_CONFLICT'
        ? 'structure.conflict'
        : [401, 403].includes(r.status)
          ? 'error.access'
          : r.status === 404
            ? 'structure.unavailable'
            : r.status === 400
              ? 'error.invalidInput'
              : 'error.unconfirmed',
    );
  }
  return data;
}
export async function readCourseLayout(id: string, signal?: AbortSignal) {
  const r = (await request(id, '/structure', 'GET', undefined, signal)) as {
    layout: unknown;
  } | null;
  if (!r || !layout(r.layout)) throw new UiError('error.unexpected');
  return r.layout;
}
export async function saveCourseLayout(id: string, row: CourseLayout, doc: CourseLayoutDocument) {
  const r = (await request(id, '/structure', 'PATCH', { ...doc, version: row.version })) as {
    layout: unknown;
  } | null;
  if (!r || !layout(r.layout)) throw new UiError('error.unconfirmed');
  return r.layout;
}
export async function readUnits(
  id: string,
  after: string | null,
  publishedOnly: boolean,
  signal?: AbortSignal,
): Promise<UnitPage> {
  const q = new URLSearchParams();
  if (after) q.set('after', after);
  if (publishedOnly) q.set('publishedOnly', 'true');
  const r = (await request(
    id,
    '/units' + (q.size ? '?' + q : ''),
    'GET',
    undefined,
    signal,
  )) as UnitPage | null;
  if (
    !r ||
    !Array.isArray(r.units) ||
    r.units.length > 20 ||
    !r.units.every(unit) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r;
}
export async function saveUnit(
  id: string,
  row: CourseUnit | null,
  input: { title: string; content: string; state: CourseUnit['state']; format?: ContentFormat },
) {
  const r = (await request(
    id,
    row ? '/units/' + encodeURIComponent(row.id) : '/units',
    row ? 'PATCH' : 'POST',
    { ...input, ...(row ? { version: row.version } : {}) },
  )) as { unit: unknown } | null;
  if (!r || !unit(r.unit)) throw new UiError('error.unconfirmed');
  return r.unit;
}
export async function moveUnit(id: string, row: CourseUnit, direction: 'up' | 'down') {
  const r = (await request(id, '/units/' + encodeURIComponent(row.id) + '/move', 'POST', {
    direction,
    version: row.version,
  })) as { unit: unknown } | null;
  if (!r || !unit(r.unit)) throw new UiError('error.unconfirmed');
  return r.unit;
}
