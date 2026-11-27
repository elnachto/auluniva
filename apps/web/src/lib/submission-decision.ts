export interface SubmissionDecision {
  readonly version: number;
  readonly assignmentVersion: number;
}
interface ConfirmableDraft {
  state: string;
  body: string;
  version: number;
  assignment: { version: number };
}

export function submissionDecision(
  draft: ConfirmableDraft | null,
  text: string,
  assignmentVersion: number,
): SubmissionDecision | null {
  if (
    !draft ||
    draft.state !== 'draft' ||
    !text.trim() ||
    draft.body !== text ||
    draft.assignment.version !== assignmentVersion
  )
    return null;
  return Object.freeze({ version: draft.version, assignmentVersion });
}
