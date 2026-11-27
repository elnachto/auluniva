export type CourseSectionKey = 'overview' | 'announcements' | 'units' | 'assignments';
export interface CourseBlock {
  key: CourseSectionKey;
  label: string;
  enabled: boolean;
}
export interface CourseLayoutDocument {
  schemaVersion: 1;
  blocks: CourseBlock[];
  unitView: 'list' | 'cards';
}
export const courseSectionKeys: readonly CourseSectionKey[];
export function initialCourseLayout(): CourseLayoutDocument;
export function validCourseLayout(value: unknown): value is CourseLayoutDocument;
