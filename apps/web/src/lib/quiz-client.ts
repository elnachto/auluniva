export type QuizQuestionKind =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'numeric'
  | 'essay';

export type QuizGradingPolicy = 'best' | 'latest' | 'average';
export type QuizResultsPolicy = 'immediate' | 'after_close' | 'score_only' | 'never';

export interface QuizOption {
  id: string;
  label: string;
}

export interface QuizAnswerKey {
  optionIds?: string[];
  booleanValue?: boolean;
  acceptedTexts?: string[];
  numericValue?: number;
  tolerance?: number;
}

export interface QuizStudentResponse {
  optionId?: string;
  optionIds?: string[];
  booleanValue?: boolean;
  text?: string;
  numericValue?: number;
}

export interface QuizBankQuestion {
  id: string;
  kind: QuizQuestionKind;
  prompt: string;
  pointsUnits: number;
  options: QuizOption[];
  answerKey: QuizAnswerKey;
  version: number;
}

export interface CourseQuiz {
  id: string;
  courseId: string;
  unit: { id: string; title: string; state: string } | null;
  title: string;
  instructions: string;
  state: 'draft' | 'published';
  openAt: string | null;
  closeAt: string | null;
  timeZone: string | null;
  timeLimitMinutes: number | null;
  maxAttempts: number;
  gradingPolicy: QuizGradingPolicy;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  resultsPolicy: QuizResultsPolicy;
  questionCount: number;
  maxScoreUnits: number;
  version: number;
  myAttempts?: { count: number; inProgressId: string | null; bestScoreUnits: number | null };
}

export interface QuizAttemptQuestion {
  questionId: string;
  kind: QuizQuestionKind;
  prompt: string;
  pointsUnits: number;
  options: QuizOption[];
  savedResponse: QuizStudentResponse | null;
}

export interface QuizAttemptPayload {
  quiz: CourseQuiz;
  attempt: {
    id: string;
    attemptNumber: number;
    state: 'in_progress' | 'submitted' | 'expired';
    startedAt: string;
    deadlineAt: string | null;
    serverNow: string;
  };
  questions: QuizAttemptQuestion[];
}

export interface QuizSubmitResult {
  attemptId: string;
  state: 'submitted';
  submittedAt: string;
  needsManualGrading: boolean;
  resultsPolicy: QuizResultsPolicy;
  score: { totalScoreUnits: number; maxScoreUnits: number } | null;
  review: Array<{
    questionId: string;
    kind: QuizQuestionKind;
    prompt: string;
    pointsUnits: number;
    awardedUnits: number | null;
    isCorrect: boolean | null;
  }> | null;
}

export interface QuizStatistics {
  submittedCount: number;
  averagePercent: number;
  histogram: { label: string; count: number }[];
  questions: {
    questionId: string;
    prompt: string;
    totalAnswers: number;
    correctAnswers: number;
    accuracyPercent: number;
  }[];
}

export interface QuizEssayItem {
  attemptId: string;
  questionId: string;
  prompt: string;
  maxPointsUnits: number;
  studentName: string;
  answerText: string;
  awardedUnits: number | null;
  feedback: string;
  submittedAt: string;
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    cache: 'no-store',
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const err = (await res.json()) as { message?: string };
      if (err?.message) message = err.message;
    } catch {}
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function listCourseQuizzes(courseId: string, publishedOnly = false, signal?: AbortSignal) {
  return apiJson<{ quizzes: CourseQuiz[] }>(
    `/courses/${courseId}/quizzes${publishedOnly ? '?publishedOnly=true' : ''}`,
    { signal },
  );
}

export function getCourseQuiz(courseId: string, quizId: string, signal?: AbortSignal) {
  return apiJson<{
    quiz: CourseQuiz;
    items?: Array<{
      questionId: string;
      position: number;
      pointsUnits: number;
      kind: QuizQuestionKind;
      prompt: string;
      options: QuizOption[];
      answerKey: QuizAnswerKey;
    }>;
  }>(`/courses/${courseId}/quizzes/${quizId}`, { signal });
}

export function listQuizBank(courseId: string, signal?: AbortSignal) {
  return apiJson<{ questions: QuizBankQuestion[] }>(`/courses/${courseId}/quiz-bank`, { signal });
}

export function createQuizBankQuestion(
  courseId: string,
  payload: {
    kind: QuizQuestionKind;
    prompt: string;
    pointsUnits: number;
    options?: QuizOption[];
    answerKey: QuizAnswerKey;
  },
) {
  return apiJson<QuizBankQuestion>(`/courses/${courseId}/quiz-bank`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteQuizBankQuestion(courseId: string, questionId: string) {
  return apiJson<{ deleted: boolean }>(`/courses/${courseId}/quiz-bank/${questionId}`, {
    method: 'DELETE',
  });
}

export function createCourseQuiz(courseId: string, payload: Record<string, unknown>) {
  return apiJson<CourseQuiz>(`/courses/${courseId}/quizzes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCourseQuiz(courseId: string, quizId: string, payload: Record<string, unknown>) {
  return apiJson<CourseQuiz>(`/courses/${courseId}/quizzes/${quizId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function setCourseQuizItems(
  courseId: string,
  quizId: string,
  items: { questionId: string; pointsUnits?: number }[],
) {
  return apiJson<{ count: number }>(`/courses/${courseId}/quizzes/${quizId}/items`, {
    method: 'PUT',
    body: JSON.stringify({ items }),
  });
}

export function startOrResumeQuizAttempt(courseId: string, quizId: string) {
  return apiJson<QuizAttemptPayload>(`/courses/${courseId}/quizzes/${quizId}/attempts`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function saveQuizAnswer(
  courseId: string,
  quizId: string,
  attemptId: string,
  questionId: string,
  response: QuizStudentResponse,
) {
  return apiJson<{ saved: boolean; serverNow: string }>(
    `/courses/${courseId}/quizzes/${quizId}/attempts/${attemptId}/answers/${questionId}`,
    { method: 'PATCH', body: JSON.stringify(response) },
  );
}

export function submitQuizAttempt(courseId: string, quizId: string, attemptId: string) {
  return apiJson<QuizSubmitResult>(
    `/courses/${courseId}/quizzes/${quizId}/attempts/${attemptId}/submit`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function readQuizStatistics(courseId: string, quizId: string, signal?: AbortSignal) {
  return apiJson<QuizStatistics>(`/courses/${courseId}/quizzes/${quizId}/statistics`, { signal });
}

export function readQuizEssayQueue(courseId: string, quizId: string, signal?: AbortSignal) {
  return apiJson<{ essays: QuizEssayItem[] }>(`/courses/${courseId}/quizzes/${quizId}/essays`, {
    signal,
  });
}

export function gradeQuizEssay(
  courseId: string,
  quizId: string,
  attemptId: string,
  questionId: string,
  payload: { awardedUnits: number; feedback: string },
) {
  return apiJson<{ graded: boolean }>(
    `/courses/${courseId}/quizzes/${quizId}/attempts/${attemptId}/essays/${questionId}/grade`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
}
