import { contentFormat, richText, type ContentFormat } from '../../contracts/rich-text.js';
import { BadRequestException } from '@nestjs/common';
import { parseSchedule, type AssignmentSchedule } from '@auluniva/scheduling';
import { parseCourseId } from '../courses/course.input.js';
export type AssignmentState = 'draft' | 'published' | 'archived';
export interface AssignmentInput {
  format?: ContentFormat;
  title: string;
  instructions: string;
  dueDate: string | null;
  state: AssignmentState;
  unitId?: string | null;
  acceptingResponses?: boolean;
  schedule?: AssignmentSchedule | null;
}
export interface AssignmentUpdate extends AssignmentInput {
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
function input(v: Record<string, unknown>, creating: boolean): AssignmentInput {
  if (
    typeof v.title !== 'string' ||
    typeof v.instructions !== 'string' ||
    !['draft', 'published', ...(creating ? [] : ['archived'])].includes(v.state as string)
  )
    throw new BadRequestException();
  const title = v.title.trim(),
    instructions = richText(v.instructions, contentFormat(v.format)),
    dueDate = v.dueDate;
  const controls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
  if (
    title.length < 2 ||
    title.length > 160 ||
    !instructions.length ||
    instructions.length > 8000 ||
    controls.test(title) ||
    controls.test(instructions.replace(/[\n\r\t]/g, ''))
  )
    throw new BadRequestException();
  if (dueDate !== null) {
    if (
      typeof dueDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      dueDate.startsWith('0000-')
    )
      throw new BadRequestException();
    const date = new Date(dueDate + 'T00:00:00.000Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dueDate)
      throw new BadRequestException();
  }
  if (v.acceptingResponses !== undefined && typeof v.acceptingResponses !== 'boolean')
    throw new BadRequestException();
  let schedule: AssignmentSchedule | null | undefined;
  try {
    schedule =
      v.schedule === undefined ? undefined : v.schedule === null ? null : parseSchedule(v.schedule);
  } catch {
    throw new BadRequestException({
      errorCode: 'ASSIGNMENT_SCHEDULE_INVALID',
      message: 'Revisa los plazos y su zona.',
    });
  }
  const unitId =
    v.unitId === undefined ? undefined : v.unitId === null ? null : parseCourseId(v.unitId);
  return {
    title,
    instructions,
    format: contentFormat(v.format),
    dueDate: dueDate as string | null,
    state: v.state as AssignmentState,
    unitId,
    acceptingResponses: v.acceptingResponses as boolean | undefined,
    schedule,
  };
}
export function assignmentInput(value: unknown) {
  return input(
    fields(value, [
      'title',
      'instructions',
      'dueDate',
      'state',
      'unitId',
      'acceptingResponses',
      'schedule',
      'format',
    ]),
    true,
  );
}
export function assignmentUpdate(value: unknown): AssignmentUpdate {
  const v = fields(value, [
    'title',
    'instructions',
    'dueDate',
    'state',
    'unitId',
    'acceptingResponses',
    'schedule',
    'format',
    'version',
  ]);
  if (
    !Number.isSafeInteger(v.version) ||
    (v.version as number) < 1 ||
    (v.version as number) >= 2147483647
  )
    throw new BadRequestException();
  return { ...input(v, false), version: v.version as number };
}
export function assignmentQuery(q: Record<string, unknown>) {
  const v = fields(q, ['after', 'publishedOnly', 'unitId']);
  if (v.publishedOnly !== undefined && v.publishedOnly !== 'true') throw new BadRequestException();
  return {
    after: v.after === undefined ? null : parseCourseId(v.after),
    publishedOnly: v.publishedOnly === 'true',
    unitId:
      v.unitId === undefined ? undefined : v.unitId === 'none' ? null : parseCourseId(v.unitId),
  };
}
export function assignmentUnitQuery(q: Record<string, unknown>) {
  const v = fields(q, ['after']);
  return { after: v.after === undefined ? null : parseCourseId(v.after) };
}
