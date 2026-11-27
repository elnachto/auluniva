import { BadRequestException } from '@nestjs/common';
import { parseCourseId } from '../courses/course.input.js';
import { parseCredentials } from '../identity/identity.input.js';
import { parseVersion } from '../responsibilities/responsibilities.input.js';
export function fields(value: unknown, keys: string[]): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !keys.includes(k))
  )
    throw new BadRequestException();
  return value as Record<string, unknown>;
}
export function inviteInput(value: unknown) {
  const v = fields(value, ['teacherId', 'email']);
  return {
    teacherId: parseCourseId(v.teacherId),
    email: parseCredentials({ email: v.email, password: 'validation-only' }).email,
  };
}
export function accountUpdate(value: unknown) {
  const v = fields(value, ['active', 'version']);
  if (typeof v.active !== 'boolean') throw new BadRequestException();
  return { active: v.active, version: parseVersion({ version: v.version }) };
}
export function grantInput(
  value: unknown,
  update?: false,
): { accountId: string; courseId: string; capabilities: string[] };
export function grantInput(
  value: unknown,
  update: true,
): { active: boolean; version: number; capabilities: string[] };
export function grantInput(value: unknown, update = false) {
  const v = fields(
    value,
    update ? ['capabilities', 'active', 'version'] : ['accountId', 'courseId', 'capabilities'],
  );
  if (
    !Array.isArray(v.capabilities) ||
    !v.capabilities.includes('course:read') ||
    v.capabilities.length > 10 ||
    new Set(v.capabilities).size !== v.capabilities.length ||
    v.capabilities.some(
      (c) =>
        ![
          'course:read',
          'course:update',
          'announcement:manage',
          'assignment:manage',
          'course:structure',
          'submission:review',
          'submission:feedback',
          'submission:grade',
          'quiz:manage',
          'quiz:grade',
        ].includes(c),
    )
  )
    throw new BadRequestException();
  if (
    (v.capabilities.includes('submission:feedback') ||
      v.capabilities.includes('submission:grade')) &&
    !v.capabilities.includes('submission:review')
  )
    throw new BadRequestException();
  return {
    capabilities: [...v.capabilities].sort() as string[],
    ...(update
      ? accountUpdate({ active: v.active, version: v.version })
      : { accountId: parseCourseId(v.accountId), courseId: parseCourseId(v.courseId) }),
  };
}
export function accountQuery(value: unknown) {
  const v = fields(value, ['teacherId', 'after', 'q']);
  if (v.teacherId !== undefined) {
    if (v.after !== undefined || v.q !== undefined) throw new BadRequestException();
    return { teacherId: parseCourseId(v.teacherId), after: null, q: '' };
  }
  const q = v.q === undefined ? '' : v.q;
  if (typeof q !== 'string' || q.length > 80 || /\p{Cc}/u.test(q)) throw new BadRequestException();
  return { teacherId: null, after: v.after === undefined ? null : parseCourseId(v.after), q };
}
