import { BadRequestException } from '@nestjs/common';
import { parseCourseId } from '../courses/course.input.js';
export interface AnnouncementInput {
  title: string;
  body: string;
}
export interface AnnouncementUpdate extends AnnouncementInput {
  active: boolean;
  version: number;
}
function fields(value: unknown, allowed: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !allowed.includes(k))
  )
    throw new BadRequestException();
  return value as Record<string, unknown>;
}
function text(value: Record<string, unknown>): AnnouncementInput {
  if (typeof value.title !== 'string' || typeof value.body !== 'string')
    throw new BadRequestException();
  const title = value.title.trim(),
    body = value.body.trim();
  const controls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
  if (
    title.length < 2 ||
    title.length > 160 ||
    !body.length ||
    body.length > 8000 ||
    controls.test(title) ||
    controls.test(body.replace(/[\n\r\t]/g, ''))
  )
    throw new BadRequestException();
  return { title, body };
}
export function announcementInput(value: unknown) {
  return text(fields(value, ['title', 'body']));
}
export function announcementUpdate(value: unknown): AnnouncementUpdate {
  const v = fields(value, ['title', 'body', 'active', 'version']);
  if (
    typeof v.active !== 'boolean' ||
    !Number.isSafeInteger(v.version) ||
    (v.version as number) < 1 ||
    (v.version as number) >= 2147483647
  )
    throw new BadRequestException();
  return { ...text(v), active: v.active, version: v.version as number };
}
export function announcementQuery(value: Record<string, unknown>) {
  const v = fields(value, ['after', 'publishedOnly']);
  if (v.publishedOnly !== undefined && v.publishedOnly !== 'true') throw new BadRequestException();
  return {
    after: v.after === undefined ? null : parseCourseId(v.after),
    publishedOnly: v.publishedOnly === 'true',
  };
}
