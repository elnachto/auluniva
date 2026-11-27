import { BadRequestException } from '@nestjs/common';
import { parseCourseInput, parseCourseId } from '../courses/course.input.js';
export interface SubjectInput {
  name: string;
  code: string;
  description: string;
}
export interface SubjectUpdate extends SubjectInput {
  active: boolean;
  version: number;
}
export function parseSubjectInput(body: unknown): SubjectInput {
  return parseCourseInput(body);
}
export const parseSubjectId = parseCourseId;
export function parseSubjectUpdate(body: unknown): SubjectUpdate {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some(
      (key) => !['name', 'code', 'description', 'active', 'version'].includes(key),
    )
  )
    throw new BadRequestException();
  const { active, version, ...profile } = body as Record<string, unknown>;
  if (
    typeof active !== 'boolean' ||
    !Number.isSafeInteger(version) ||
    (version as number) < 1 ||
    (version as number) >= 2147483647
  )
    throw new BadRequestException();
  return { ...parseSubjectInput(profile), active, version: version as number };
}
export function parseSubjectCursor(query: Record<string, unknown>) {
  if (Object.keys(query).some((key) => key !== 'after')) throw new BadRequestException();
  return query.after === undefined ? null : parseSubjectId(query.after);
}
export function requireEmptySubjectQuery(query: Record<string, unknown>) {
  if (Object.keys(query).length) throw new BadRequestException();
}
export function parseSubjectBatch(body: unknown) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !['rows', 'dryRun'].includes(key))
  )
    throw new BadRequestException();
  const v = body as Record<string, unknown>;
  if (
    typeof v.dryRun !== 'boolean' ||
    !Array.isArray(v.rows) ||
    v.rows.length < 1 ||
    v.rows.length > 300
  )
    throw new BadRequestException();
  return { rows: v.rows.map(parseSubjectInput), dryRun: v.dryRun };
}
