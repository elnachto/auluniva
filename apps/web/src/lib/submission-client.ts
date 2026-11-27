import { isSchedule, type AssignmentSchedule, type ReceptionState } from '@auluniva/scheduling';
import { isAssignmentDate } from './assignment-date';
import { isContentFormat, type ContentFormat } from './rich-text';
import { reportSessionResponse } from './session-navigation';
import { UiError } from './ui-error';
export interface ResponseAssignment {
  version: number;
  title: string;
  instructions: string;
  format?: ContentFormat;
  dueDate: string | null;
  schedule: AssignmentSchedule | null;
}
export interface SubmissionFeedback {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
}
export interface SubmissionGrade {
  scoreUnits: number;
  version: number;
  publishedAt: string;
}
export interface WrittenSubmission {
  id: string;
  body: string;
  state: 'draft' | 'submitted';
  version: number;
  submittedAt: string | null;
  updatedAt: string;
  assignment: ResponseAssignment;
  feedback: SubmissionFeedback | null;
  grade: SubmissionGrade | null;
  timingStatus: 'on_time' | 'late' | null;
}
export interface MyResponse {
  policy: 'open' | 'closed';
  reception: ReceptionState;
  serverNow: string;
  assignment: ResponseAssignment;
  submission: WrittenSubmission | null;
}
export interface ReceivedPage {
  submissions: (WrittenSubmission & { studentName: string })[];
  nextCursor: string | null;
}
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function assignment(v: unknown): v is ResponseAssignment {
  if (!v || typeof v !== 'object') return false;
  const a = v as ResponseAssignment;
  return (
    Number.isSafeInteger(a.version) &&
    a.version > 0 &&
    typeof a.title === 'string' &&
    a.title.length >= 2 &&
    a.title.length <= 160 &&
    isContentFormat(a.format) &&
    typeof a.instructions === 'string' &&
    a.instructions.length > 0 &&
    a.instructions.length <= 8000 &&
    (a.schedule === null || isSchedule(a.schedule)) &&
    (a.dueDate === null || isAssignmentDate(a.dueDate))
  );
}
function feedback(v: unknown): v is SubmissionFeedback {
  if (!v || typeof v !== 'object') return false;
  const f = v as SubmissionFeedback;
  return (
    uuid(f.id) &&
    typeof f.body === 'string' &&
    f.body.length > 0 &&
    f.body.length <= 4000 &&
    typeof f.authorName === 'string' &&
    typeof f.createdAt === 'string' &&
    Number.isFinite(Date.parse(f.createdAt))
  );
}
function grade(value: unknown): value is SubmissionGrade {
  if (!value || typeof value !== 'object') return false;
  const g = value as SubmissionGrade;
  return (
    Number.isSafeInteger(g.scoreUnits) &&
    g.scoreUnits >= 0 &&
    g.scoreUnits <= 10000 &&
    Number.isSafeInteger(g.version) &&
    g.version > 0 &&
    typeof g.publishedAt === 'string' &&
    Number.isFinite(Date.parse(g.publishedAt))
  );
}
function submission(v: unknown): v is WrittenSubmission {
  if (!v || typeof v !== 'object') return false;
  const s = v as WrittenSubmission;
  return (
    (s.timingStatus === null || ['on_time', 'late'].includes(s.timingStatus)) &&
    uuid(s.id) &&
    typeof s.body === 'string' &&
    s.body.length <= 8000 &&
    ['draft', 'submitted'].includes(s.state) &&
    Number.isSafeInteger(s.version) &&
    s.version > 0 &&
    assignment(s.assignment) &&
    (s.feedback === null || feedback(s.feedback)) &&
    (s.grade === null || (s.state === 'submitted' && grade(s.grade))) &&
    typeof s.updatedAt === 'string' &&
    Number.isFinite(Date.parse(s.updatedAt)) &&
    (s.state === 'draft'
      ? s.submittedAt === null
      : typeof s.submittedAt === 'string' && Number.isFinite(Date.parse(s.submittedAt)))
  );
}
async function request(
  course: string,
  id: string,
  path: string,
  body?: object,
  signal?: AbortSignal,
): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch(
      `/api/v1/courses/${encodeURIComponent(course)}/assignments/${encodeURIComponent(id)}/${path}`,
      {
        method: body ? 'POST' : 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(10000)])
          : AbortSignal.timeout(10000),
        headers: body ? { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' } : {},
        ...(body ? { body: JSON.stringify(body) } : {}),
      },
    );
  } catch {
    throw new UiError('error.unconfirmed');
  }
  reportSessionResponse(r.status, signal);
  const data: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const code = data && typeof data === 'object' && 'errorCode' in data ? data.errorCode : null;
    throw new UiError(
      code === 'SUBMISSION_DEADLINE_PASSED'
        ? 'schedule.expiredError'
        : code === 'SUBMISSIONS_CLOSED'
          ? 'submission.closedError'
          : code === 'GRADE_CONFLICT'
            ? 'grade.conflict'
            : code === 'FEEDBACK_EXISTS'
              ? 'feedback.exists'
              : code === 'SUBMISSION_CONFLICT'
                ? 'submission.conflict'
                : code === 'SUBMISSION_LOCKED'
                  ? 'submission.locked'
                  : code === 'SUBMISSION_EMPTY'
                    ? 'submission.empty'
                    : [401, 403].includes(r.status)
                      ? 'error.access'
                      : r.status === 404
                        ? 'assignment.unavailable'
                        : r.status === 400
                          ? 'error.invalidInput'
                          : 'error.unconfirmed',
    );
  }
  return data;
}
export async function myResponse(
  course: string,
  id: string,
  signal?: AbortSignal,
): Promise<MyResponse> {
  const r = (await request(course, id, 'my-response', undefined, signal)) as MyResponse | null;
  if (
    !r ||
    !['open', 'closed'].includes(r.policy) ||
    !['open', 'late', 'closed_manual', 'closed_time'].includes(r.reception) ||
    typeof r.serverNow !== 'string' ||
    !Number.isFinite(Date.parse(r.serverNow)) ||
    !assignment(r.assignment) ||
    !(r.submission === null || submission(r.submission))
  )
    throw new UiError('error.unexpected');
  return r;
}
export async function saveResponse(
  course: string,
  id: string,
  version: number,
  assignmentVersion: number,
  body: string,
) {
  const r = (await request(course, id, 'my-response/draft', {
    version,
    assignmentVersion,
    body,
  })) as { submission: unknown } | null;
  if (!r || !submission(r.submission)) throw new UiError('error.unconfirmed');
  return r.submission;
}
export async function sendResponse(
  course: string,
  id: string,
  version: number,
  assignmentVersion: number,
) {
  const r = (await request(course, id, 'my-response/send', { version, assignmentVersion })) as {
    submission: unknown;
  } | null;
  if (!r || !submission(r.submission) || r.submission.state !== 'submitted')
    throw new UiError('error.unconfirmed');
  return r.submission;
}
export async function receivedResponses(
  course: string,
  id: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<ReceivedPage> {
  const r = (await request(
    course,
    id,
    'received-responses' + (after ? '?after=' + encodeURIComponent(after) : ''),
    undefined,
    signal,
  )) as ReceivedPage | null;
  if (
    !r ||
    !Array.isArray(r.submissions) ||
    r.submissions.length > 20 ||
    !r.submissions.every(
      (s) => submission(s) && s.state === 'submitted' && typeof s.studentName === 'string',
    ) ||
    !(r.nextCursor === null || uuid(r.nextCursor))
  )
    throw new UiError('error.unexpected');
  return r;
}

export async function publishFeedback(
  course: string,
  id: string,
  submissionId: string,
  body: string,
) {
  const r = (await request(
    course,
    id,
    'received-responses/' + encodeURIComponent(submissionId) + '/feedback',
    { body },
  )) as { feedback: unknown } | null;
  if (!r || !feedback(r.feedback)) throw new UiError('error.unconfirmed');
  return r.feedback;
}

export async function publishGrade(
  course: string,
  assignmentId: string,
  submissionId: string,
  version: number,
  scoreUnits: number,
  reason: string | null,
) {
  const result = (await request(
    course,
    assignmentId,
    'received-responses/' + encodeURIComponent(submissionId) + '/grade',
    { version, scoreUnits, reason },
  )) as { grade: unknown } | null;
  if (!result || !grade(result.grade)) throw new UiError('error.unconfirmed');
  return result.grade;
}

export async function readReceivedResponse(
  course: string,
  assignmentId: string,
  submissionId: string,
  signal?: AbortSignal,
) {
  const result = (await request(
    course,
    assignmentId,
    'received-responses/' + encodeURIComponent(submissionId),
    undefined,
    signal,
  )) as { submission: unknown } | null;
  if (
    !result ||
    !submission(result.submission) ||
    result.submission.state !== 'submitted' ||
    !('studentName' in result.submission) ||
    typeof result.submission.studentName !== 'string'
  )
    throw new UiError('error.unexpected');
  return result.submission as WrittenSubmission & { studentName: string };
}

export { grade as isSubmissionGrade, request as requestSubmission };
