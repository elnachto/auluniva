import { BadRequestException } from '@nestjs/common';
import { validZone } from '@auluniva/scheduling';
import type {
  AnswerKey,
  GradingPolicy,
  QuestionKind,
  QuestionOption,
  ResultsPolicy,
  StudentResponse,
} from './quiz-scoring.js';

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const QUESTION_KINDS: readonly QuestionKind[] = [
  'single_choice',
  'multiple_choice',
  'true_false',
  'short_answer',
  'numeric',
  'essay',
];
const GRADING_POLICIES: readonly GradingPolicy[] = ['best', 'latest', 'average'];
const RESULTS_POLICIES: readonly ResultsPolicy[] = ['immediate', 'after_close', 'score_only', 'never'];

function bad(message: string): never {
  throw new BadRequestException({ errorCode: 'INVALID_INPUT', message });
}

export function requireUuid(value: unknown, field: string): string {
  if (typeof value !== 'string' || !UUID_RE.test(value)) bad(`Identificador inválido en ${field}.`);
  return value.toLowerCase();
}

export interface QuestionInput {
  kind: QuestionKind;
  prompt: string;
  pointsUnits: number;
  options: QuestionOption[];
  answerKey: AnswerKey;
}

export function parseQuestionInput(raw: unknown): QuestionInput {
  if (!raw || typeof raw !== 'object') bad('Datos de pregunta inválidos.');
  const body = raw as Record<string, unknown>;
  const kind = body.kind as QuestionKind;
  if (!QUESTION_KINDS.includes(kind)) bad('Tipo de pregunta no admitido.');
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt || prompt.length > 4000) bad('El enunciado debe tener entre 1 y 4000 caracteres.');
  const pointsUnits =
    typeof body.pointsUnits === 'number' && Number.isInteger(body.pointsUnits)
      ? body.pointsUnits
      : 1000;
  if (pointsUnits < 100 || pointsUnits > 10000) bad('El puntaje debe estar entre 1 y 100 puntos.');

  let options: QuestionOption[] = [];
  let answerKey: AnswerKey = {};

  if (kind === 'single_choice' || kind === 'multiple_choice') {
    if (!Array.isArray(body.options) || body.options.length < 2 || body.options.length > 9) {
      bad('Las preguntas de selección requieren entre 2 y 9 opciones.');
    }
    const seen = new Set<string>();
    options = body.options.map((entry, idx) => {
      if (!entry || typeof entry !== 'object') bad('Opción inválida.');
      const opt = entry as Record<string, unknown>;
      const id =
        typeof opt.id === 'string' && opt.id.trim().length > 0
          ? opt.id.trim().slice(0, 40)
          : `opt-${idx + 1}`;
      const label = typeof opt.label === 'string' ? opt.label.trim() : '';
      if (!label || label.length > 500) bad('Cada opción debe tener texto válido.');
      if (seen.has(id)) bad('Los identificadores de opciones no pueden repetirse.');
      seen.add(id);
      return { id, label };
    });
    const rawKey = (body.answerKey ?? {}) as Record<string, unknown>;
    const optionIds = Array.isArray(rawKey.optionIds)
      ? rawKey.optionIds.filter((x): x is string => typeof x === 'string' && seen.has(x))
      : [];
    if (kind === 'single_choice' && optionIds.length !== 1) {
      bad('Opción única requiere exactamente una respuesta correcta.');
    }
    if (kind === 'multiple_choice' && optionIds.length < 1) {
      bad('Opción múltiple requiere al menos una respuesta correcta.');
    }
    answerKey = { optionIds: [...new Set(optionIds)] };
  } else if (kind === 'true_false') {
    const rawKey = (body.answerKey ?? {}) as Record<string, unknown>;
    if (typeof rawKey.booleanValue !== 'boolean') {
      bad('Verdadero/Falso requiere un valor booleano correcto.');
    }
    answerKey = { booleanValue: rawKey.booleanValue };
  } else if (kind === 'short_answer') {
    const rawKey = (body.answerKey ?? {}) as Record<string, unknown>;
    const acceptedTexts = Array.isArray(rawKey.acceptedTexts)
      ? rawKey.acceptedTexts
          .filter((x): x is string => typeof x === 'string')
          .map((x) => x.trim())
          .filter((x) => x.length > 0 && x.length <= 200)
      : [];
    if (acceptedTexts.length === 0 || acceptedTexts.length > 20) {
      bad('Respuesta corta requiere entre 1 y 20 respuestas aceptadas.');
    }
    answerKey = { acceptedTexts };
  } else if (kind === 'numeric') {
    const rawKey = (body.answerKey ?? {}) as Record<string, unknown>;
    const numericValue = Number(rawKey.numericValue);
    const tolerance = rawKey.tolerance === undefined ? 0 : Number(rawKey.tolerance);
    if (!Number.isFinite(numericValue)) bad('Respuesta numérica requiere un número válido.');
    if (!Number.isFinite(tolerance) || tolerance < 0) bad('La tolerancia debe ser mayor o igual a cero.');
    answerKey = { numericValue, tolerance };
  } else if (kind === 'essay') {
    answerKey = {};
  }

  return { kind, prompt, pointsUnits, options, answerKey };
}

export interface QuizInput {
  title: string;
  instructions: string;
  unitId: string | null;
  state: 'draft' | 'published';
  openAt: string | null;
  closeAt: string | null;
  timeZone: string | null;
  timeLimitMinutes: number | null;
  maxAttempts: number;
  gradingPolicy: GradingPolicy;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  resultsPolicy: ResultsPolicy;
}

export function parseQuizInput(raw: unknown): QuizInput {
  if (!raw || typeof raw !== 'object') bad('Datos del cuestionario inválidos.');
  const body = raw as Record<string, unknown>;
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title || title.length > 200) bad('El título debe tener entre 1 y 200 caracteres.');
  const instructions = typeof body.instructions === 'string' ? body.instructions.trim() : '';
  if (instructions.length > 4000) bad('Las instrucciones superan el límite.');
  const unitId =
    body.unitId === null || body.unitId === undefined || body.unitId === ''
      ? null
      : requireUuid(body.unitId, 'unitId');
  const state = body.state === 'published' ? 'published' : 'draft';
  const openAt =
    typeof body.openAt === 'string' && body.openAt.trim() ? new Date(body.openAt).toISOString() : null;
  const closeAt =
    typeof body.closeAt === 'string' && body.closeAt.trim() ? new Date(body.closeAt).toISOString() : null;
  if (openAt && !Number.isFinite(Date.parse(openAt))) bad('Fecha de apertura inválida.');
  if (closeAt && !Number.isFinite(Date.parse(closeAt))) bad('Fecha de cierre inválida.');
  if (openAt && closeAt && Date.parse(closeAt) <= Date.parse(openAt)) {
    bad('La fecha de cierre debe ser posterior a la apertura.');
  }
  let timeZone: string | null = null;
  if (typeof body.timeZone === 'string' && body.timeZone.trim()) {
    if (!validZone(body.timeZone.trim())) bad('Zona horaria inválida.');
    timeZone = body.timeZone.trim();
  } else if (openAt || closeAt) {
    timeZone = 'UTC';
  }
  const timeLimitMinutes =
    body.timeLimitMinutes === null || body.timeLimitMinutes === undefined || body.timeLimitMinutes === ''
      ? null
      : Number(body.timeLimitMinutes);
  if (
    timeLimitMinutes !== null &&
    (!Number.isInteger(timeLimitMinutes) || timeLimitMinutes < 1 || timeLimitMinutes > 600)
  ) {
    bad('El tiempo límite debe estar entre 1 y 600 minutos.');
  }
  const maxAttempts = body.maxAttempts === undefined ? 1 : Number(body.maxAttempts);
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 20) {
    bad('Los intentos permitidos deben estar entre 1 y 20.');
  }
  const gradingPolicy = (body.gradingPolicy ?? 'best') as GradingPolicy;
  if (!GRADING_POLICIES.includes(gradingPolicy)) bad('Política de calificación inválida.');
  const resultsPolicy = (body.resultsPolicy ?? 'immediate') as ResultsPolicy;
  if (!RESULTS_POLICIES.includes(resultsPolicy)) bad('Política de resultados inválida.');

  return {
    title,
    instructions,
    unitId,
    state,
    openAt,
    closeAt,
    timeZone,
    timeLimitMinutes,
    maxAttempts,
    gradingPolicy,
    shuffleQuestions: Boolean(body.shuffleQuestions),
    shuffleOptions: Boolean(body.shuffleOptions),
    resultsPolicy,
  };
}

export function parseAnswerResponse(raw: unknown): StudentResponse {
  if (!raw || typeof raw !== 'object') return {};
  const body = raw as Record<string, unknown>;
  const out: StudentResponse = {};
  if (typeof body.optionId === 'string') out.optionId = body.optionId.slice(0, 60);
  if (Array.isArray(body.optionIds)) {
    out.optionIds = body.optionIds
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.slice(0, 60))
      .slice(0, 20);
  }
  if (typeof body.booleanValue === 'boolean') out.booleanValue = body.booleanValue;
  if (typeof body.text === 'string') out.text = body.text.slice(0, 10000);
  if (typeof body.numericValue === 'number' && Number.isFinite(body.numericValue)) {
    out.numericValue = body.numericValue;
  }
  return out;
}

export function parseEssayGrade(raw: unknown, maxPointsUnits: number): {
  awardedUnits: number;
  feedback: string;
} {
  if (!raw || typeof raw !== 'object') bad('Calificación de ensayo inválida.');
  const body = raw as Record<string, unknown>;
  const awardedUnits = Number(body.awardedUnits);
  if (!Number.isInteger(awardedUnits) || awardedUnits < 0 || awardedUnits > maxPointsUnits) {
    bad('El puntaje excede el máximo permitido para la pregunta.');
  }
  const feedback = typeof body.feedback === 'string' ? body.feedback.trim().slice(0, 2000) : '';
  return { awardedUnits, feedback };
}
