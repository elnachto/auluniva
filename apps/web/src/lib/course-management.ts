import type { AccountSession } from './identity-client';
import type { Course } from './course-client';

export function courseManagementAccess(session: AccountSession, course: Course) {
  const enabled = session.role !== 'student' && course.permissions.includes('course:read');
  return {
    enabled,
    students: enabled && session.permissions.includes('student:manage'),
    teachers: enabled && session.permissions.includes('teaching:manage'),
    presentation: enabled && course.permissions.includes('course:update'),
    layout: enabled && course.permissions.includes('course:structure'),
    grades: enabled && course.permissions.includes('submission:review'),
  };
}

export const courseGradebookHref = (id: string) =>
  `/administracion/cursos/${encodeURIComponent(id)}/calificaciones`;
