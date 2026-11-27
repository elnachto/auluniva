import { contentFormat, richText, type ContentFormat } from '../../contracts/rich-text.js';
import { BadRequestException } from '@nestjs/common';
import { validCourseLayout, type CourseLayoutDocument } from '@auluniva/appearance/course-layout';
import { fields } from '../teaching/teaching.input.js';
import { parseVersion } from '../responsibilities/responsibilities.input.js';
export function layoutInput(value: unknown): CourseLayoutDocument & { version: number } {
  const v = fields(value, ['schemaVersion', 'blocks', 'unitView', 'version']);
  const { version, ...doc } = v;
  if (
    !Number.isSafeInteger(version) ||
    (version as number) < 0 ||
    (version as number) >= 2147483647 ||
    !validCourseLayout(doc)
  )
    throw new BadRequestException();
  return { ...doc, version: version as number };
}
export interface UnitInput {
  format?: ContentFormat;
  title: string;
  content: string;
  state: 'draft' | 'published' | 'archived';
}
export function unitInput(value: unknown, update = false): UnitInput & { version?: number } {
  const v = fields(
    value,
    update
      ? ['format', 'title', 'content', 'state', 'version']
      : ['format', 'title', 'content', 'state'],
  );
  if (
    typeof v.title !== 'string' ||
    typeof v.content !== 'string' ||
    !['draft', 'published', ...(update ? ['archived'] : [])].includes(v.state as string)
  )
    throw new BadRequestException();
  const title = v.title.trim(),
    content = richText(v.content, contentFormat(v.format));
  const bad = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
  if (
    title.length < 2 ||
    title.length > 160 ||
    !content.length ||
    content.length > 8000 ||
    bad.test(title) ||
    bad.test(content.replace(/[\n\r\t]/g, ''))
  )
    throw new BadRequestException();
  return {
    title,
    content,
    format: contentFormat(v.format),
    state: v.state as UnitInput['state'],
    ...(update ? { version: parseVersion({ version: v.version }) } : {}),
  };
}
export function moveInput(value: unknown): { version: number; direction: 'up' | 'down' } {
  const v = fields(value, ['version', 'direction']);
  if (v.direction !== 'up' && v.direction !== 'down') throw new BadRequestException();
  return { version: parseVersion({ version: v.version }), direction: v.direction };
}
