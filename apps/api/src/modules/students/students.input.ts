import { BadRequestException } from '@nestjs/common';
import { fields, accountUpdate } from '../teaching/teaching.input.js';
import { parseCredentials } from '../identity/identity.input.js';
import { parseCourseId } from '../courses/course.input.js';
export { accountUpdate };
export function studentInvite(value: unknown) {
  const v = fields(value, ['name', 'email']);
  if (
    typeof v.name !== 'string' ||
    v.name.trim().length < 2 ||
    v.name.trim().length > 160 ||
    /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(v.name)
  )
    throw new BadRequestException();
  return {
    name: v.name.trim(),
    email: parseCredentials({ email: v.email, password: 'validation-only' }).email,
  };
}
export function studentQuery(value: unknown) {
  const v = fields(value, ['q', 'after']);
  const q = v.q ?? '';
  if (typeof q !== 'string' || q.length > 80 || /\p{Cc}/u.test(q)) throw new BadRequestException();
  return { q, after: v.after === undefined ? null : parseCourseId(v.after) };
}
export function enrollmentInput(value: unknown) {
  const v = fields(value, ['accountId', 'courseId']);
  return { accountId: parseCourseId(v.accountId), courseId: parseCourseId(v.courseId) };
}
export function enrollmentQuery(value: unknown) {
  const v = fields(value, ['courseId', 'after']);
  return {
    courseId: parseCourseId(v.courseId),
    after: v.after === undefined ? null : parseCourseId(v.after),
  };
}
export function batchEnrollmentInput(value: unknown) {
  const v = fields(value, ['courseId', 'accountIds', 'emails', 'dryRun']);
  const ids = v.accountIds ?? [];
  const emails = v.emails ?? [];
  if (
    typeof v.dryRun !== 'boolean' ||
    !Array.isArray(ids) ||
    !Array.isArray(emails) ||
    ids.length + emails.length < 1 ||
    ids.length + emails.length > 200 ||
    emails.some((e) => typeof e !== 'string' || e.length > 254)
  )
    throw new BadRequestException();
  return {
    courseId: parseCourseId(v.courseId),
    accountIds: [...new Set(ids.map((id) => parseCourseId(id)))],
    emails: [...new Set((emails as string[]).map((e) => e.trim().toLowerCase()))].filter(Boolean),
    dryRun: v.dryRun,
  };
}
