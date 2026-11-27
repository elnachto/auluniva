import type { notas as spanish } from './notas.es.ts';

export const notas: Record<keyof typeof spanish, string> = {
  'grade.permission': 'Publish and correct submission grades',
  'grade.title': 'Grade',
  'grade.value': '{score} out of {max}',
  'grade.publishedAt': 'Published on {date}',
  'grade.ungraded': 'No grade has been published yet.',
  'grade.publish': 'Publish grade',
  'grade.correct': 'Correct grade',
  'grade.score': 'Score from 0 to 100',
  'grade.scoreHelp': 'Use up to two decimal places. Saving publishes the grade to the student.',
  'grade.reason': 'Reason for the correction',
  'grade.reasonHelp': 'It is kept in the submission’s internal history.',
  'grade.saveCorrection': 'Publish correction',
  'grade.invalid': 'Enter a score from 0 to 100 with up to two decimal places.',
  'grade.saved': 'Grade published.',
  'grade.conflict': 'The grade changed in another session. Refresh before making a correction.',
  'grade.pending': 'You have an unpublished grade. You can keep editing or leave the form.',
};
