export const GRADE_SOURCE = Symbol('GradeSource');

export interface GradeItem {
  id: string;
  source: 'assignment' | 'quiz';
  title: string;
  maxScoreUnits: number;
}

export interface GradeEntry {
  itemId: string;
  studentId: string;
  studentName: string;
  submissionId: string | null;
  submittedAt: string | null;
  timingStatus: 'on_time' | 'late' | null;
  scoreUnits: number | null;
  publishedAt: string | null;
}

export interface GradeSource {
  items(token: string, courseId: string): Promise<GradeItem[]>;
  entries(token: string, courseId: string): Promise<GradeEntry[]>;
}
