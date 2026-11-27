import type { calificaciones as spanish } from './calificaciones.es.ts';

export const calificaciones: Record<keyof typeof spanish, string> = {
  'gradebook.title': 'Gradebook',
  'gradebook.headingPrimary': 'Gradebook.',
  'gradebook.headingSecondary': 'Weights and final grades.',
  'gradebook.exportCsv': 'Export CSV (Excel)',
  'gradebook.studentColumn': 'Student',
  'gradebook.finalColumn': 'Final grade',
  'gradebook.categoriesTitle': 'Categories and weights',
  'gradebook.assignmentsWeight': 'Assignments weight (%)',
  'gradebook.quizzesWeight': 'Quizzes weight (%)',
  'gradebook.saveWeights': 'Save weights',
  'gradebook.savedWeights': 'Weights saved.',
  'gradebook.emptyTitle': 'No grades in this course yet.',
  'gradebook.emptyBody': 'Once assignments or quizzes are graded, they will appear here.',
  'gradebook.myAverage': 'Your current average',
  'gradebook.myGradesTitle': 'Breakdown by activity',
  'gradebook.pendingGrade': 'Not graded yet',
  'gradebook.myGradesEmpty': 'You do not have published grades in this course yet.',
};
