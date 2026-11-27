import type { calendario as spanish } from './calendario.es.ts';

export const calendario: Record<keyof typeof spanish, string> = {
  'calendar.title': 'Calendar',
  'calendar.headingPrimary': 'Calendar.',
  'calendar.headingSecondary': 'Course dates.',
  'calendar.lead': 'Assignment deadlines and quiz close dates in one clear view.',
  'calendar.viewLabel': 'Calendar view',
  'calendar.monthView': 'Month',
  'calendar.agendaView': 'Agenda',
  'calendar.courseFilter': 'Filter by course',
  'calendar.allCourses': 'All courses',
  'calendar.previousMonth': 'Previous month',
  'calendar.nextMonth': 'Next month',
  'calendar.today': 'Today',
  'calendar.emptyTitle': 'No events in this period.',
  'calendar.emptyBody': 'There are no scheduled assignments or quizzes for the selected filter.',
  'calendar.openEvent': 'Open',
  'calendar.sourceAssignment': 'Assignment',
  'calendar.sourceQuiz': 'Quiz',
};
