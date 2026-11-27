import { isSubmissionGrade, requestSubmission, type SubmissionGrade } from './submission-client';
import { UiError } from './ui-error';

export type ReviewState = 'submitted' | 'late' | 'missing' | 'graded';
export type ReviewFilter = '' | ReviewState;
export interface ReviewStudent {
  accountId: string;
  studentName: string;
  submissionId: string | null;
  submittedAt: string | null;
  state: ReviewState;
  grade: SubmissionGrade | null;
}
export interface ReviewRoster {
  students: ReviewStudent[];
  total: number;
  nextCursor: string | null;
}
const uuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

export async function readReviewRoster(
  course: string,
  assignment: string,
  options: { q: string; state: ReviewFilter; after: string | null },
  signal?: AbortSignal,
): Promise<ReviewRoster> {
  const query = new URLSearchParams({ q: options.q, state: options.state });
  if (options.after) query.set('after', options.after);
  const result = (await requestSubmission(
    course,
    assignment,
    'review-roster?' + query.toString(),
    undefined,
    signal,
  )) as ReviewRoster | null;
  if (
    !result ||
    !Array.isArray(result.students) ||
    result.students.length > 50 ||
    !Number.isSafeInteger(result.total) ||
    result.total < 0 ||
    !(result.nextCursor === null || uuid(result.nextCursor))
  )
    throw new UiError('error.unexpected');
  for (const row of result.students) {
    if (
      !row ||
      !uuid(row.accountId) ||
      typeof row.studentName !== 'string' ||
      !['submitted', 'late', 'missing', 'graded'].includes(row.state) ||
      !(row.submissionId === null || uuid(row.submissionId)) ||
      (row.state === 'missing') !== (row.submissionId === null) ||
      !(row.grade === null || isSubmissionGrade(row.grade)) ||
      (row.state === 'graded') !== !!row.grade ||
      !(row.submittedAt === null
        ? row.state === 'missing'
        : typeof row.submittedAt === 'string' && Number.isFinite(Date.parse(row.submittedAt)))
    )
      throw new UiError('error.unexpected');
  }
  return result;
}
