import { isContentFormat, type ContentFormat } from './rich-text';
import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export interface CourseAnnouncement {
  id: string;
  title: string;
  body: string;
  format?: ContentFormat;
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface AnnouncementPage {
  announcements: CourseAnnouncement[];
  nextCursor: string | null;
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function announcement(v: unknown): v is CourseAnnouncement {
  if (!v || typeof v !== 'object') return false;
  const a = v as CourseAnnouncement;
  return (
    uuid(a.id) &&
    typeof a.title === 'string' &&
    a.title.length >= 2 &&
    a.title.length <= 160 &&
    isContentFormat(a.format) &&
    typeof a.body === 'string' &&
    a.body.length > 0 &&
    a.body.length <= 8000 &&
    typeof a.active === 'boolean' &&
    Number.isSafeInteger(a.version) &&
    a.version > 0 &&
    [a.createdAt, a.updatedAt].every((x) => typeof x === 'string' && Number.isFinite(Date.parse(x)))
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
    r = await fetch('/api/v1/courses/' + encodeURIComponent(courseId) + '/announcements' + path, {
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
      code === 'ANNOUNCEMENT_CONFLICT'
        ? 'announcement.conflict'
        : [401, 403].includes(r.status)
          ? 'error.access'
          : r.status === 404
            ? 'announcement.unavailable'
            : r.status === 400
              ? 'error.invalidInput'
              : 'error.unconfirmed',
    );
  }
  return data;
}
export async function readAnnouncements(
  courseId: string,
  after: string | null,
  publishedOnly: boolean,
  signal?: AbortSignal,
): Promise<AnnouncementPage> {
  const params = new URLSearchParams();
  if (after) params.set('after', after);
  if (publishedOnly) params.set('publishedOnly', 'true');
  const r = (await request(
    courseId,
    params.size ? '?' + params : '',
    'GET',
    undefined,
    signal,
  )) as AnnouncementPage | null;
  if (
    !r ||
    !Array.isArray(r.announcements) ||
    r.announcements.length > 20 ||
    !r.announcements.every(announcement) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r;
}
export async function saveAnnouncement(
  courseId: string,
  row: CourseAnnouncement | null,
  draft: { title: string; body: string; active: boolean; format?: ContentFormat },
) {
  const r = (await request(
    courseId,
    row ? '/' + encodeURIComponent(row.id) : '',
    row ? 'PATCH' : 'POST',
    row
      ? { ...draft, version: row.version }
      : { title: draft.title, body: draft.body, format: draft.format },
  )) as { announcement: unknown } | null;
  if (!r || !announcement(r.announcement)) throw new UiError('error.unconfirmed');
  return r.announcement;
}
