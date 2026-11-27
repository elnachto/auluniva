export interface GradebookItem {
  id: string;
  source: 'assignment' | 'quiz';
  title: string;
  maxScoreUnits: number;
}

export interface GradebookCategory {
  id: string;
  name: string;
  source: 'assignment' | 'quiz' | 'all';
  weightPercent: number;
  position: number;
}

export interface GradebookCell {
  itemId: string;
  source: 'assignment' | 'quiz';
  scoreUnits: number | null;
  maxScoreUnits: number;
  percent: number | null;
  submittedAt: string | null;
  timingStatus: 'on_time' | 'late' | null;
}

export interface GradebookRow {
  studentId: string;
  studentName: string;
  cells: Record<string, GradebookCell>;
  finalPercent: number | null;
}

export interface CourseGradebook {
  items: GradebookItem[];
  categories: GradebookCategory[];
  rows: GradebookRow[];
}

export interface StudentOwnGrades {
  categories: GradebookCategory[];
  finalPercent: number | null;
  items: Array<GradebookItem & { cell: GradebookCell }>;
}

export function gradebookCsvUrl(courseId: string): string {
  return `/api/v1/courses/${courseId}/gradebook/csv`;
}

export async function readCourseGradebook(
  courseId: string,
  signal?: AbortSignal,
): Promise<CourseGradebook> {
  const res = await fetch(`/api/v1/courses/${courseId}/gradebook`, {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as CourseGradebook;
}

export async function readStudentOwnGrades(
  courseId: string,
  signal?: AbortSignal,
): Promise<StudentOwnGrades> {
  const res = await fetch(`/api/v1/courses/${courseId}/gradebook/me`, {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as StudentOwnGrades;
}

export async function saveGradebookCategories(
  courseId: string,
  categories: Array<{ name: string; source: 'assignment' | 'quiz' | 'all'; weightPercent: number }>,
): Promise<void> {
  const res = await fetch(`/api/v1/courses/${courseId}/gradebook/categories`, {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify({ categories }),
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const parsed = (await res.json()) as { message?: string };
      if (parsed?.message) message = parsed.message;
    } catch {}
    throw new Error(message);
  }
}
