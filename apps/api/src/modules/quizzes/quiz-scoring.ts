export type QuestionKind =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'numeric'
  | 'essay';

export type GradingPolicy = 'best' | 'latest' | 'average';
export type ResultsPolicy = 'immediate' | 'after_close' | 'score_only' | 'never';

export interface QuestionOption {
  id: string;
  label: string;
}

export interface AnswerKey {
  optionIds?: string[];
  booleanValue?: boolean;
  acceptedTexts?: string[];
  numericValue?: number;
  tolerance?: number;
}

export interface StudentResponse {
  optionId?: string;
  optionIds?: string[];
  booleanValue?: boolean;
  text?: string;
  numericValue?: number;
}

export interface ScoreResult {
  awardedUnits: number | null;
  isCorrect: boolean | null;
  needsManualGrading: boolean;
}

export function normalizeShortAnswer(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function scoreQuestion(
  kind: QuestionKind,
  pointsUnits: number,
  key: AnswerKey,
  response: StudentResponse | null | undefined,
): ScoreResult {
  if (kind === 'essay') {
    return { awardedUnits: null, isCorrect: null, needsManualGrading: true };
  }
  if (!response) {
    return { awardedUnits: 0, isCorrect: false, needsManualGrading: false };
  }
  if (kind === 'single_choice') {
    const expected = key.optionIds?.[0];
    const ok = typeof response.optionId === 'string' && response.optionId === expected;
    return { awardedUnits: ok ? pointsUnits : 0, isCorrect: ok, needsManualGrading: false };
  }
  if (kind === 'multiple_choice') {
    const expected = new Set(key.optionIds ?? []);
    const chosen = new Set(Array.isArray(response.optionIds) ? response.optionIds : []);
    if (expected.size === 0 || chosen.size === 0) {
      return { awardedUnits: 0, isCorrect: false, needsManualGrading: false };
    }
    let correctHits = 0;
    let wrongHits = 0;
    for (const id of chosen) {
      if (expected.has(id)) correctHits += 1;
      else wrongHits += 1;
    }
    const ratio = Math.max(0, (correctHits - wrongHits) / expected.size);
    const awarded = Math.round(pointsUnits * ratio);
    const exact = correctHits === expected.size && wrongHits === 0;
    return { awardedUnits: awarded, isCorrect: exact, needsManualGrading: false };
  }
  if (kind === 'true_false') {
    const ok = typeof response.booleanValue === 'boolean' && response.booleanValue === key.booleanValue;
    return { awardedUnits: ok ? pointsUnits : 0, isCorrect: ok, needsManualGrading: false };
  }
  if (kind === 'short_answer') {
    const raw = typeof response.text === 'string' ? response.text : '';
    const norm = normalizeShortAnswer(raw);
    const accepted = (key.acceptedTexts ?? []).map(normalizeShortAnswer).filter(Boolean);
    const ok = norm.length > 0 && accepted.includes(norm);
    return { awardedUnits: ok ? pointsUnits : 0, isCorrect: ok, needsManualGrading: false };
  }
  if (kind === 'numeric') {
    const value = typeof response.numericValue === 'number' ? response.numericValue : Number.NaN;
    const expected = typeof key.numericValue === 'number' ? key.numericValue : Number.NaN;
    const tol = typeof key.tolerance === 'number' && key.tolerance >= 0 ? key.tolerance : 0;
    const ok = Number.isFinite(value) && Number.isFinite(expected) && Math.abs(value - expected) <= tol;
    return { awardedUnits: ok ? pointsUnits : 0, isCorrect: ok, needsManualGrading: false };
  }
  return { awardedUnits: 0, isCorrect: false, needsManualGrading: false };
}

export function aggregateAttempts(
  policy: GradingPolicy,
  scores: readonly { scoreUnits: number; submittedAtMs: number }[],
): number | null {
  if (scores.length === 0) return null;
  if (policy === 'best') {
    return Math.max(...scores.map((s) => s.scoreUnits));
  }
  if (policy === 'latest') {
    const sorted = [...scores].sort((a, b) => b.submittedAtMs - a.submittedAtMs);
    return sorted[0].scoreUnits;
  }
  const sum = scores.reduce((acc, item) => acc + item.scoreUnits, 0);
  return Math.round(sum / scores.length);
}

export function computeAttemptDeadline(
  startedAt: Date,
  timeLimitMinutes: number | null,
  closeAt: Date | null,
): Date | null {
  const byLimit =
    timeLimitMinutes !== null
      ? new Date(startedAt.getTime() + timeLimitMinutes * 60_000)
      : null;
  if (byLimit && closeAt) {
    return byLimit.getTime() <= closeAt.getTime() ? byLimit : closeAt;
  }
  return byLimit ?? closeAt;
}

export function isAttemptLate(now: Date, deadlineAt: Date | null): boolean {
  if (!deadlineAt) return false;
  return now.getTime() > deadlineAt.getTime();
}

export function canRevealAnswerKey(
  policy: ResultsPolicy,
  attemptState: 'in_progress' | 'submitted' | 'expired',
  closeAt: Date | null,
  now: Date,
): boolean {
  if (attemptState === 'in_progress') return false;
  if (policy === 'immediate') return true;
  if (policy === 'after_close') {
    return closeAt !== null && now.getTime() >= closeAt.getTime();
  }
  return false;
}

export function canRevealScore(
  policy: ResultsPolicy,
  attemptState: 'in_progress' | 'submitted' | 'expired',
  closeAt: Date | null,
  now: Date,
): boolean {
  if (attemptState === 'in_progress') return false;
  if (policy === 'never') return false;
  if (policy === 'after_close') {
    return closeAt !== null && now.getTime() >= closeAt.getTime();
  }
  return true;
}

export function buildScoreHistogram(percentages: readonly number[]): { label: string; count: number }[] {
  const buckets = [
    { label: '0-19%', min: 0, max: 19, count: 0 },
    { label: '20-39%', min: 20, max: 39, count: 0 },
    { label: '40-59%', min: 40, max: 59, count: 0 },
    { label: '60-79%', min: 60, max: 79, count: 0 },
    { label: '80-100%', min: 80, max: 100, count: 0 },
  ];
  for (const pct of percentages) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const bucket = buckets.find((b) => clamped >= b.min && clamped <= b.max);
    if (bucket) bucket.count += 1;
  }
  return buckets.map(({ label, count }) => ({ label, count }));
}
