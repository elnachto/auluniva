import { BadRequestException } from '@nestjs/common';
import { parseCourseInput, parseCourseId } from '../courses/course.input.js';
export interface PeriodInput {
  name: string;
  code: string;
  startsOn: string | null;
  endsOn: string | null;
}
export interface PeriodUpdate extends PeriodInput {
  active: boolean;
  version: number;
}
export interface GroupInput {
  name: string;
  code: string;
  subjectId: string;
  periodId: string | null;
  courseId: string | null;
}
export interface GroupUpdate {
  name: string;
  code: string;
  courseId: string | null;
  active: boolean;
  version: number;
}
const invalid = () => {
  throw new BadRequestException();
};
function object(value: unknown, keys: string[]): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((key) => !keys.includes(key))
  )
    return invalid();
  return value as Record<string, unknown>;
}
function profile(row: Record<string, unknown>) {
  const { name, code } = parseCourseInput({ name: row.name, code: row.code, description: '' });
  return { name, code };
}
function date(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000'))
    return invalid();
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value)
    return invalid();
  return value;
}
function period(row: Record<string, unknown>): PeriodInput {
  const startsOn = date(row.startsOn),
    endsOn = date(row.endsOn);
  if (
    (startsOn === null) !== (endsOn === null) ||
    (startsOn !== null && endsOn !== null && startsOn > endsOn)
  )
    return invalid();
  return { ...profile(row), startsOn, endsOn };
}
function state(row: Record<string, unknown>) {
  if (
    typeof row.active !== 'boolean' ||
    !Number.isSafeInteger(row.version) ||
    (row.version as number) < 1 ||
    (row.version as number) >= 2147483647
  )
    return invalid();
  return { active: row.active, version: row.version as number };
}
export function parsePeriod(body: unknown) {
  return period(object(body, ['name', 'code', 'startsOn', 'endsOn']));
}
export function parsePeriodUpdate(body: unknown) {
  const row = object(body, ['name', 'code', 'startsOn', 'endsOn', 'active', 'version']);
  return { ...period(row), ...state(row) };
}
const optionalId = (value: unknown) => (value === null ? null : parseCourseId(value));
export function parseGroup(body: unknown): GroupInput {
  const r = object(body, ['name', 'code', 'subjectId', 'periodId', 'courseId']);
  return {
    ...profile(r),
    subjectId: parseCourseId(r.subjectId),
    periodId: optionalId(r.periodId),
    courseId: optionalId(r.courseId),
  };
}
export function parseGroupUpdate(body: unknown): GroupUpdate {
  const r = object(body, ['name', 'code', 'courseId', 'active', 'version']);
  return { ...profile(r), courseId: optionalId(r.courseId), ...state(r) };
}
export const parseAcademicId = parseCourseId;
export function parseAcademicCursor(query: Record<string, unknown>) {
  object(query, ['after']);
  return query.after === undefined ? null : parseCourseId(query.after);
}
export function requireEmptyAcademicQuery(query: Record<string, unknown>) {
  object(query, []);
}
export type ReferenceKind = 'subjects' | 'periods' | 'courses';
export function parseReferenceQuery(query: Record<string, unknown>): {
  kind: ReferenceKind;
  q: string;
  after: string | null;
} {
  object(query, ['kind', 'q', 'after']);
  if (
    !['subjects', 'periods', 'courses'].includes(query.kind as string) ||
    (query.q !== undefined &&
      (typeof query.q !== 'string' || query.q.length > 80 || /\p{Cc}/u.test(query.q)))
  )
    return invalid();
  return {
    kind: query.kind as ReferenceKind,
    q: (query.q as string | undefined)?.trim() ?? '',
    after: query.after === undefined ? null : parseCourseId(query.after),
  };
}
