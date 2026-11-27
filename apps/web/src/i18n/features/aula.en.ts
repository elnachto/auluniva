import type { aula as spanish } from './aula.es.ts';

export const aula: Record<keyof typeof spanish, string> = {
  'aula.response.saved': 'Draft saved.',
  'aula.response.saving': 'Saving draft…',
  'aula.response.pending': 'Changes waiting to be saved.',
  'aula.response.start': 'Your draft will be saved when you start writing.',
  'aula.response.stopped':
    'Autosave has stopped. Your text is still here; inspect the saved version before continuing.',
  'aula.response.autosaveHelp':
    'Your draft saves automatically after you stop typing. Submitting requires your confirmation and is final.',
  'aula.response.confirmTitle': 'Submit this response permanently?',
  'aula.response.confirmHelp':
    'Your draft is saved. Confirming submits it and you will no longer be able to edit it.',
  'aula.response.confirmSend': 'Confirm and submit',
  'aula.response.continueEditing': 'Keep editing',
  'aula.response.discardTitle': 'Close with unsaved changes?',
  'aula.response.inspectSaved': 'Inspect saved version',
  'aula.response.recoveryTitle': 'Review both versions',
  'aula.response.recoveryHelp':
    'We kept your local text. Choose whether to save it over the version you just checked or restore the server draft.',
  'aula.response.serverDraft': 'Server draft',
  'aula.response.keepLocal': 'Keep my text',
  'aula.response.useServer': 'Use saved version',
  'aula.response.reviewed': 'I reviewed the instructions; save my draft',
  'aula.review.submitted': 'Submitted',
  'aula.review.late': 'Late',
  'aula.review.missing': 'Not submitted',
  'aula.review.graded': 'Graded',
  'aula.review.search': 'Find student',
  'aula.review.filter': 'Submission status',
  'aula.review.all': 'All statuses',
  'aula.review.apply': 'Apply filters',
  'aula.review.count': '{count} students',
  'aula.review.student': 'Student',
  'aula.review.state': 'Status',
  'aula.review.received': 'Submission date',
  'aula.review.noSubmission': 'No submission',
  'aula.review.noMatches': 'No students match these filters.',
  'aula.review.correction': 'Submission review',
  'aula.review.shortcuts': 'Shortcuts outside editing fields: J next, K previous, and N to grade.',
  'aula.review.navigation': 'Browse submissions',
  'aula.review.previous': 'Previous',
  'aula.review.next': 'Next',
  'aula.review.missingHelp': '{name} has not submitted a response yet. Drafts are private.',
  'aula.review.discardHelp':
    'You have an unfinished correction. Continue editing or discard it before changing submissions.',
};
