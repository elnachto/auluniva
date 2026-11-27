import { fields } from '../teaching/teaching.input.js';
import { parseVersion } from '../responsibilities/responsibilities.input.js';
import { parseAcademicId } from './academics.input.js';
export interface GroupEnrollmentInput {
  courseId: string;
  groupVersion: number;
  memberVersion: number;
  enrollment: { id: string; version: number } | null;
}
export function groupEnrollmentInput(value: unknown): GroupEnrollmentInput {
  const b = fields(value, ['courseId', 'groupVersion', 'memberVersion', 'enrollment']);
  const version = (v: unknown) => parseVersion({ version: v });
  const enrollment = b.enrollment === null ? null : fields(b.enrollment, ['id', 'version']);
  return {
    courseId: parseAcademicId(b.courseId),
    groupVersion: version(b.groupVersion),
    memberVersion: version(b.memberVersion),
    enrollment: enrollment
      ? { id: parseAcademicId(enrollment.id), version: version(enrollment.version) }
      : null,
  };
}
