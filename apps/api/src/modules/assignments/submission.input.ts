import { BadRequestException } from '@nestjs/common';
export interface SubmissionVersion {
  version: number;
  assignmentVersion: number;
}
function input(value: unknown, keys: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !keys.includes(k))
  )
    throw new BadRequestException();
  const v = value as Record<string, unknown>;
  if (
    !Number.isSafeInteger(v.version) ||
    (v.version as number) < 0 ||
    (v.version as number) >= 2147483647 ||
    !Number.isSafeInteger(v.assignmentVersion) ||
    (v.assignmentVersion as number) < 1 ||
    (v.assignmentVersion as number) >= 2147483647
  )
    throw new BadRequestException();
  return v;
}
export function draftInput(value: unknown): SubmissionVersion & { body: string } {
  const v = input(value, ['version', 'assignmentVersion', 'body']);
  if (
    typeof v.body !== 'string' ||
    v.body.length > 8000 ||
    /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v.body.replace(/[\n\r\t]/g, ''))
  )
    throw new BadRequestException();
  return {
    version: v.version as number,
    assignmentVersion: v.assignmentVersion as number,
    body: v.body,
  };
}
export function sendInput(value: unknown): SubmissionVersion {
  const v = input(value, ['version', 'assignmentVersion']);
  return { version: v.version as number, assignmentVersion: v.assignmentVersion as number };
}

export function feedbackInput(value: unknown): { body: string } {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => k !== 'body')
  )
    throw new BadRequestException();
  const body = (value as Record<string, unknown>).body;
  if (
    typeof body !== 'string' ||
    !body.trim() ||
    body.length > 4000 ||
    /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(body.replace(/[\n\r\t]/g, ''))
  )
    throw new BadRequestException();
  return { body };
}

export interface GradeInput {
  version: number;
  scoreUnits: number;
  reason: string | null;
}

export function gradeInput(value: unknown): GradeInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BadRequestException();
  const { version, scoreUnits, reason } = value as Record<string, unknown>;
  if (
    Object.keys(value).some((key) => !['version', 'scoreUnits', 'reason'].includes(key)) ||
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 0 ||
    version >= 2147483647 ||
    typeof scoreUnits !== 'number' ||
    !Number.isSafeInteger(scoreUnits) ||
    scoreUnits < 0 ||
    scoreUnits > 10000
  ) {
    throw new BadRequestException();
  }
  if (version === 0 && reason === null) return { version, scoreUnits, reason };
  if (
    version === 0 ||
    typeof reason !== 'string' ||
    !reason.trim() ||
    reason.length > 500 ||
    /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(reason)
  ) {
    throw new BadRequestException();
  }
  return { version, scoreUnits, reason: reason.trim() };
}
