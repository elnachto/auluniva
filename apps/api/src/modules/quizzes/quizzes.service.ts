import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PoolClient } from 'pg';
import { CoursesService } from '../courses/courses.service.js';
import {
  buildScoreHistogram,
  canRevealAnswerKey,
  canRevealScore,
  computeAttemptDeadline,
  isAttemptLate,
  scoreQuestion,
  type AnswerKey,
  type GradingPolicy,
  type QuestionKind,
  type QuestionOption,
  type ResultsPolicy,
  type StudentResponse,
} from './quiz-scoring.js';
import {
  parseAnswerResponse,
  parseEssayGrade,
  parseQuestionInput,
  parseQuizInput,
  requireUuid,
} from './quiz.input.js';

interface QuestionRow {
  id: string;
  kind: QuestionKind;
  prompt: string;
  points_units: number;
  options_json: QuestionOption[];
  answer_key_json: AnswerKey;
  version: number;
  created_at: Date;
  updated_at: Date;
}

interface QuizRow {
  id: string;
  course_id: string;
  unit_id: string | null;
  unit_title: string | null;
  unit_state: string | null;
  title: string;
  instructions: string;
  state: 'draft' | 'published';
  open_at: Date | null;
  close_at: Date | null;
  time_zone: string | null;
  time_limit_minutes: number | null;
  max_attempts: number;
  grading_policy: GradingPolicy;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  results_policy: ResultsPolicy;
  version: number;
  question_count: number;
  max_score_units: number;
  created_at: Date;
  updated_at: Date;
}

interface AttemptRow {
  id: string;
  quiz_id: string;
  account_id: string;
  attempt_number: number;
  state: 'in_progress' | 'submitted' | 'expired';
  started_at: Date;
  deadline_at: Date | null;
  submitted_at: Date | null;
  question_order_json: string[];
  option_orders_json: Record<string, string[]>;
  auto_score_units: number;
  manual_score_units: number;
  total_score_units: number;
  max_score_units: number;
  needs_manual_grading: boolean;
}

function shuffle<T>(list: readonly T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function projectQuiz(row: QuizRow) {
  return {
    id: row.id,
    courseId: row.course_id,
    unit: row.unit_id ? { id: row.unit_id, title: row.unit_title ?? '', state: row.unit_state ?? 'draft' } : null,
    title: row.title,
    instructions: row.instructions,
    state: row.state,
    openAt: row.open_at?.toISOString() ?? null,
    closeAt: row.close_at?.toISOString() ?? null,
    timeZone: row.time_zone,
    timeLimitMinutes: row.time_limit_minutes,
    maxAttempts: row.max_attempts,
    gradingPolicy: row.grading_policy,
    shuffleQuestions: row.shuffle_questions,
    shuffleOptions: row.shuffle_options,
    resultsPolicy: row.results_policy,
    questionCount: Number(row.question_count ?? 0),
    maxScoreUnits: Number(row.max_score_units ?? 0),
    version: row.version,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const QUIZ_SELECT = `
  SELECT q.id, q.course_id, q.unit_id, u.title AS unit_title, u.state AS unit_state,
    q.title, q.instructions, q.state, q.open_at, q.close_at, q.time_zone,
    q.time_limit_minutes, q.max_attempts, q.grading_policy,
    q.shuffle_questions, q.shuffle_options, q.results_policy,
    q.version, q.created_at, q.updated_at,
    COALESCE((SELECT count(*)::int FROM auluniva.course_quiz_items i WHERE i.institution_id=q.institution_id AND i.course_id=q.course_id AND i.quiz_id=q.id), 0) AS question_count,
    COALESCE((SELECT sum(i.points_units)::int FROM auluniva.course_quiz_items i WHERE i.institution_id=q.institution_id AND i.course_id=q.course_id AND i.quiz_id=q.id), 0) AS max_score_units
  FROM auluniva.course_quizzes q
  LEFT JOIN auluniva.course_units u ON (u.institution_id, u.course_id, u.id) = (q.institution_id, q.course_id, q.unit_id)
`;

@Injectable()
export class QuizzesService {
  constructor(private readonly courses: CoursesService) {}

  private async requireStudentAccount(
    client: PoolClient,
    institutionId: string,
    userId: string,
    courseId: string,
  ): Promise<string> {
    const res = await client.query<{ id: string }>(
      `SELECT account.id FROM auluniva.student_accounts account
       JOIN auluniva.institution_memberships membership ON (membership.institution_id, membership.user_id) = (account.institution_id, account.user_id)
       JOIN auluniva.course_enrollments enrollment ON (enrollment.institution_id, enrollment.account_id) = (account.institution_id, account.id)
       WHERE account.institution_id=$1 AND account.user_id=$2 AND account.active
         AND enrollment.course_id=$3 AND enrollment.active
         AND membership.role='student' AND membership.activated_at IS NOT NULL`,
      [institutionId, userId, courseId],
    );
    if (!res.rowCount) {
      throw new ForbiddenException({ errorCode: 'STUDENT_REQUIRED', message: 'Solo estudiantes matriculados pueden rendir este cuestionario.' });
    }
    return res.rows[0].id;
  }

  listBank(token: string, courseId: string) {
    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', false, async (client, institution) => {
      const rows = (
        await client.query<QuestionRow>(
          `SELECT id, kind, prompt, points_units, options_json, answer_key_json, version, created_at, updated_at
           FROM auluniva.course_quiz_questions
           WHERE institution_id=$1 AND course_id=$2
           ORDER BY created_at DESC, id DESC`,
          [institution, courseId],
        )
      ).rows;
      return {
        questions: rows.map((r) => ({
          id: r.id,
          kind: r.kind,
          prompt: r.prompt,
          pointsUnits: r.points_units,
          options: r.options_json,
          answerKey: r.answer_key_json,
          version: r.version,
          createdAt: r.created_at.toISOString(),
          updatedAt: r.updated_at.toISOString(),
        })),
      };
    });
  }

  createQuestion(token: string, courseId: string, raw: unknown) {
    const input = parseQuestionInput(raw);
    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', true, async (client, institution, user) => {
      const row = (
        await client.query<QuestionRow>(
          `INSERT INTO auluniva.course_quiz_questions (institution_id, course_id, kind, prompt, points_units, options_json, answer_key_json, created_by)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8)
           RETURNING id, kind, prompt, points_units, options_json, answer_key_json, version, created_at, updated_at`,
          [institution, courseId, input.kind, input.prompt, input.pointsUnits, JSON.stringify(input.options), JSON.stringify(input.answerKey), user],
        )
      ).rows[0];
      return {
        id: row.id,
        kind: row.kind,
        prompt: row.prompt,
        pointsUnits: row.points_units,
        options: row.options_json,
        answerKey: row.answer_key_json,
        version: row.version,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString(),
      };
    });
  }

  updateQuestion(token: string, courseId: string, questionId: string, raw: unknown) {
    const id = requireUuid(questionId, 'questionId');
    const input = parseQuestionInput(raw);
    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', true, async (client, institution) => {
      const res = await client.query<QuestionRow>(
        `UPDATE auluniva.course_quiz_questions
         SET kind=$4, prompt=$5, points_units=$6, options_json=$7::jsonb, answer_key_json=$8::jsonb, version=version+1, updated_at=clock_timestamp()
         WHERE institution_id=$1 AND course_id=$2 AND id=$3
         RETURNING id, kind, prompt, points_units, options_json, answer_key_json, version, created_at, updated_at`,
        [institution, courseId, id, input.kind, input.prompt, input.pointsUnits, JSON.stringify(input.options), JSON.stringify(input.answerKey)],
      );
      if (!res.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Pregunta no encontrada.' });
      const row = res.rows[0];
      return {
        id: row.id,
        kind: row.kind,
        prompt: row.prompt,
        pointsUnits: row.points_units,
        options: row.options_json,
        answerKey: row.answer_key_json,
        version: row.version,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString(),
      };
    });
  }

  deleteQuestion(token: string, courseId: string, questionId: string) {
    const id = requireUuid(questionId, 'questionId');
    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', true, async (client, institution) => {
      const used = await client.query(
        'SELECT 1 FROM auluniva.course_quiz_items WHERE institution_id=$1 AND course_id=$2 AND question_id=$3 LIMIT 1',
        [institution, courseId, id],
      );
      if (used.rowCount) {
        throw new ConflictException({ errorCode: 'QUESTION_IN_USE', message: 'La pregunta pertenece a un cuestionario activo.' });
      }
      const res = await client.query(
        'DELETE FROM auluniva.course_quiz_questions WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [institution, courseId, id],
      );
      if (!res.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Pregunta no encontrada.' });
      return { deleted: true };
    });
  }

  listQuizzes(token: string, courseId: string, publishedOnly = false) {
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, user, course) => {
      const canManage = course.permissions.includes('quiz:manage');
      const visibleOnly = publishedOnly || !canManage;
      const rows = (
        await client.query<QuizRow>(
          `${QUIZ_SELECT}
           WHERE q.institution_id=$1 AND q.course_id=$2
             AND (NOT $3::boolean OR (q.state='published' AND (q.unit_id IS NULL OR u.state='published')))
           ORDER BY q.created_at DESC, q.id DESC`,
          [institution, courseId, visibleOnly],
        )
      ).rows;

      let myAttemptsByQuiz = new Map<string, { count: number; inProgressId: string | null; bestScoreUnits: number | null }>();
      if (!canManage) {
        const studentRes = await client.query<{ id: string }>(
          'SELECT id FROM auluniva.student_accounts WHERE institution_id=$1 AND user_id=$2 AND active',
          [institution, user],
        );
        if (studentRes.rowCount) {
          const accountId = studentRes.rows[0].id;
          const now = new Date();
          const attemptRows = (
            await client.query<{ quiz_id: string; id: string; state: string; deadline_at: Date | null; total_score_units: number }>(
              `SELECT quiz_id, id, state, deadline_at, total_score_units FROM auluniva.quiz_attempts
               WHERE institution_id=$1 AND course_id=$2 AND account_id=$3`,
              [institution, courseId, accountId],
            )
          ).rows;
          for (const a of attemptRows) {
            const cur = myAttemptsByQuiz.get(a.quiz_id) ?? { count: 0, inProgressId: null, bestScoreUnits: null };
            cur.count += 1;
            if (a.state === 'in_progress' && !isAttemptLate(now, a.deadline_at)) {
              cur.inProgressId = a.id;
            }
            if (a.state === 'submitted') {
              cur.bestScoreUnits = cur.bestScoreUnits === null ? a.total_score_units : Math.max(cur.bestScoreUnits, a.total_score_units);
            }
            myAttemptsByQuiz.set(a.quiz_id, cur);
          }
        }
      }

      return {
        quizzes: rows.map((row) => ({
          ...projectQuiz(row),
          myAttempts: myAttemptsByQuiz.get(row.id) ?? { count: 0, inProgressId: null, bestScoreUnits: null },
        })),
      };
    });
  }

  getQuiz(token: string, courseId: string, quizId: string) {
    const id = requireUuid(quizId, 'quizId');
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, user, course) => {
      const canManage = course.permissions.includes('quiz:manage');
      const res = await client.query<QuizRow>(
        `${QUIZ_SELECT}
         WHERE q.institution_id=$1 AND q.course_id=$2 AND q.id=$3
           AND ($4::boolean OR (q.state='published' AND (q.unit_id IS NULL OR u.state='published')))`,
        [institution, courseId, id, canManage],
      );
      if (!res.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Cuestionario no disponible.' });
      const quiz = projectQuiz(res.rows[0]);
      if (!canManage) {
        let myAttempts = { count: 0, inProgressId: null as string | null, bestScoreUnits: null as number | null };
        const studentRes = await client.query<{ id: string }>(
          'SELECT id FROM auluniva.student_accounts WHERE institution_id=$1 AND user_id=$2 AND active',
          [institution, user],
        );
        if (studentRes.rowCount) {
          const now = new Date();
          const attemptRows = (
            await client.query<{ id: string; state: string; deadline_at: Date | null; total_score_units: number }>(
              `SELECT id, state, deadline_at, total_score_units FROM auluniva.quiz_attempts
               WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND account_id=$4`,
              [institution, courseId, id, studentRes.rows[0].id],
            )
          ).rows;
          for (const a of attemptRows) {
            myAttempts.count += 1;
            if (a.state === 'in_progress' && !isAttemptLate(now, a.deadline_at)) {
              myAttempts.inProgressId = a.id;
            }
            if (a.state === 'submitted') {
              myAttempts.bestScoreUnits =
                myAttempts.bestScoreUnits === null
                  ? a.total_score_units
                  : Math.max(myAttempts.bestScoreUnits, a.total_score_units);
            }
          }
        }
        return { quiz: { ...quiz, myAttempts } };
      }
      const items = (
        await client.query<{
          question_id: string;
          position: number;
          points_units: number;
          kind: QuestionKind;
          prompt: string;
          options_json: QuestionOption[];
          answer_key_json: AnswerKey;
        }>(
          `SELECT i.question_id, i.position, i.points_units, q.kind, q.prompt, q.options_json, q.answer_key_json
           FROM auluniva.course_quiz_items i
           JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (i.institution_id, i.course_id, i.question_id)
           WHERE i.institution_id=$1 AND i.course_id=$2 AND i.quiz_id=$3
           ORDER BY i.position ASC`,
          [institution, courseId, id],
        )
      ).rows;
      return {
        quiz,
        items: items.map((item) => ({
          questionId: item.question_id,
          position: item.position,
          pointsUnits: item.points_units,
          kind: item.kind,
          prompt: item.prompt,
          options: item.options_json,
          answerKey: item.answer_key_json,
        })),
      };
    });
  }

  createQuiz(token: string, courseId: string, raw: unknown) {
    const input = parseQuizInput(raw);
    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', true, async (client, institution, user) => {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO auluniva.course_quizzes (
           institution_id, course_id, unit_id, title, instructions, state,
           open_at, close_at, time_zone, time_limit_minutes, max_attempts,
           grading_policy, shuffle_questions, shuffle_options, results_policy, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
         RETURNING id`,
        [
          institution,
          courseId,
          input.unitId,
          input.title,
          input.instructions,
          input.state,
          input.openAt,
          input.closeAt,
          input.timeZone,
          input.timeLimitMinutes,
          input.maxAttempts,
          input.gradingPolicy,
          input.shuffleQuestions,
          input.shuffleOptions,
          input.resultsPolicy,
          user,
        ],
      );
      const row = (
        await client.query<QuizRow>(`${QUIZ_SELECT} WHERE q.institution_id=$1 AND q.course_id=$2 AND q.id=$3`, [
          institution,
          courseId,
          inserted.rows[0].id,
        ])
      ).rows[0];
      return projectQuiz(row);
    });
  }

  updateQuiz(token: string, courseId: string, quizId: string, raw: unknown) {
    const id = requireUuid(quizId, 'quizId');
    const input = parseQuizInput(raw);
    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', true, async (client, institution) => {
      const updated = await client.query<{ id: string }>(
        `UPDATE auluniva.course_quizzes
         SET unit_id=$4, title=$5, instructions=$6, state=$7, open_at=$8, close_at=$9, time_zone=$10,
             time_limit_minutes=$11, max_attempts=$12, grading_policy=$13, shuffle_questions=$14,
             shuffle_options=$15, results_policy=$16, version=version+1, updated_at=clock_timestamp()
         WHERE institution_id=$1 AND course_id=$2 AND id=$3
         RETURNING id`,
        [
          institution,
          courseId,
          id,
          input.unitId,
          input.title,
          input.instructions,
          input.state,
          input.openAt,
          input.closeAt,
          input.timeZone,
          input.timeLimitMinutes,
          input.maxAttempts,
          input.gradingPolicy,
          input.shuffleQuestions,
          input.shuffleOptions,
          input.resultsPolicy,
        ],
      );
      if (!updated.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Cuestionario no encontrado.' });
      const row = (
        await client.query<QuizRow>(`${QUIZ_SELECT} WHERE q.institution_id=$1 AND q.course_id=$2 AND q.id=$3`, [
          institution,
          courseId,
          id,
        ])
      ).rows[0];
      return projectQuiz(row);
    });
  }

  setQuizItems(token: string, courseId: string, quizId: string, raw: unknown) {
    const id = requireUuid(quizId, 'quizId');
    if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Record<string, unknown>).items)) {
      throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Lista de preguntas inválida.' });
    }
    const items = ((raw as Record<string, unknown>).items as unknown[]).map((entry) => {
      if (!entry || typeof entry !== 'object') {
        throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Elemento de cuestionario inválido.' });
      }
      const obj = entry as Record<string, unknown>;
      const questionId = requireUuid(obj.questionId, 'questionId');
      const pointsUnits =
        obj.pointsUnits === undefined ? null : Number(obj.pointsUnits);
      if (pointsUnits !== null && (!Number.isInteger(pointsUnits) || pointsUnits < 100 || pointsUnits > 10000)) {
        throw new BadRequestException({ errorCode: 'INVALID_INPUT', message: 'Puntaje de pregunta inválido.' });
      }
      return { questionId, pointsUnits };
    });

    return this.courses.withCourseAccess(token, courseId, 'quiz:manage', true, async (client, institution) => {
      const exists = await client.query(
        'SELECT 1 FROM auluniva.course_quizzes WHERE institution_id=$1 AND course_id=$2 AND id=$3',
        [institution, courseId, id],
      );
      if (!exists.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Cuestionario no encontrado.' });

      await client.query(
        'DELETE FROM auluniva.course_quiz_items WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3',
        [institution, courseId, id],
      );

      for (let idx = 0; idx < items.length; idx += 1) {
        const entry = items[idx];
        const q = await client.query<{ points_units: number }>(
          'SELECT points_units FROM auluniva.course_quiz_questions WHERE institution_id=$1 AND course_id=$2 AND id=$3',
          [institution, courseId, entry.questionId],
        );
        if (!q.rowCount) {
          throw new NotFoundException({ errorCode: 'QUESTION_NOT_FOUND', message: 'Una pregunta del banco no existe en este curso.' });
        }
        await client.query(
          `INSERT INTO auluniva.course_quiz_items (institution_id, course_id, quiz_id, question_id, position, points_units)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [institution, courseId, id, entry.questionId, idx + 1, entry.pointsUnits ?? q.rows[0].points_units],
        );
      }

      return { count: items.length };
    });
  }

  startOrResumeAttempt(token: string, courseId: string, quizId: string) {
    const id = requireUuid(quizId, 'quizId');
    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user) => {
      const accountId = await this.requireStudentAccount(client, institution, user, courseId);
      const quizRes = await client.query<QuizRow>(
        `${QUIZ_SELECT}
         WHERE q.institution_id=$1 AND q.course_id=$2 AND q.id=$3
           AND q.state='published' AND (q.unit_id IS NULL OR u.state='published')`,
        [institution, courseId, id],
      );
      if (!quizRes.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Cuestionario no disponible.' });
      }
      const quiz = quizRes.rows[0];
      const now = new Date();
      if (quiz.open_at && now.getTime() < quiz.open_at.getTime()) {
        throw new ConflictException({ errorCode: 'QUIZ_NOT_OPEN', message: 'El cuestionario todavía no está abierto.' });
      }

      const existing = (
        await client.query<AttemptRow>(
          `SELECT * FROM auluniva.quiz_attempts
           WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND account_id=$4
           ORDER BY attempt_number DESC`,
          [institution, courseId, id, accountId],
        )
      ).rows;

      let active = existing.find((a) => a.state === 'in_progress') ?? null;
      if (active && isAttemptLate(now, active.deadline_at)) {
        await client.query(
          `UPDATE auluniva.quiz_attempts SET state='expired' WHERE id=$1`,
          [active.id],
        );
        active = null;
      }

      const quizItems = (
        await client.query<{
          question_id: string;
          position: number;
          points_units: number;
          kind: QuestionKind;
          prompt: string;
          options_json: QuestionOption[];
        }>(
          `SELECT i.question_id, i.position, i.points_units, q.kind, q.prompt, q.options_json
           FROM auluniva.course_quiz_items i
           JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (i.institution_id, i.course_id, i.question_id)
           WHERE i.institution_id=$1 AND i.course_id=$2 AND i.quiz_id=$3
           ORDER BY i.position ASC`,
          [institution, courseId, id],
        )
      ).rows;

      if (quizItems.length === 0) {
        throw new ConflictException({ errorCode: 'QUIZ_EMPTY', message: 'Este cuestionario aún no tiene preguntas.' });
      }

      if (!active) {
        if (quiz.close_at && now.getTime() >= quiz.close_at.getTime()) {
          throw new ConflictException({ errorCode: 'QUIZ_CLOSED', message: 'El plazo del cuestionario ya cerró.' });
        }
        if (existing.length >= quiz.max_attempts) {
          throw new ConflictException({ errorCode: 'ATTEMPTS_EXHAUSTED', message: 'Alcanzaste el máximo de intentos permitidos.' });
        }
        const questionOrder = quiz.shuffle_questions
          ? shuffle(quizItems.map((i) => i.question_id))
          : quizItems.map((i) => i.question_id);
        const optionOrders: Record<string, string[]> = {};
        for (const item of quizItems) {
          if (item.options_json.length > 0) {
            optionOrders[item.question_id] = quiz.shuffle_options
              ? shuffle(item.options_json.map((o) => o.id))
              : item.options_json.map((o) => o.id);
          }
        }
        const deadline = computeAttemptDeadline(now, quiz.time_limit_minutes, quiz.close_at);
        const maxScore = quizItems.reduce((acc, item) => acc + item.points_units, 0);
        const inserted = await client.query<AttemptRow>(
          `INSERT INTO auluniva.quiz_attempts (
             institution_id, course_id, quiz_id, account_id, attempt_number,
             started_at, deadline_at, question_order_json, option_orders_json, max_score_units
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10)
           RETURNING *`,
          [
            institution,
            courseId,
            id,
            accountId,
            existing.length + 1,
            now.toISOString(),
            deadline?.toISOString() ?? null,
            JSON.stringify(questionOrder),
            JSON.stringify(optionOrders),
            maxScore,
          ],
        );
        active = inserted.rows[0];
      }

      const savedRows = (
        await client.query<{ question_id: string; response_json: StudentResponse }>(
          `SELECT question_id, response_json FROM auluniva.quiz_attempt_answers
           WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND attempt_id=$4`,
          [institution, courseId, id, active.id],
        )
      ).rows;
      const savedMap = new Map(savedRows.map((r) => [r.question_id, r.response_json]));
      const itemById = new Map(quizItems.map((i) => [i.question_id, i]));
      const order = active.question_order_json.length
        ? active.question_order_json
        : quizItems.map((i) => i.question_id);

      const questions = order
        .map((qId) => itemById.get(qId))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .map((item) => {
          const optOrder = active!.option_orders_json[item.question_id];
          const optById = new Map(item.options_json.map((o) => [o.id, o]));
          const orderedOptions = optOrder
            ? optOrder.map((oid) => optById.get(oid)).filter((o): o is QuestionOption => Boolean(o))
            : item.options_json;
          return {
            questionId: item.question_id,
            kind: item.kind,
            prompt: item.prompt,
            pointsUnits: item.points_units,
            options: orderedOptions,
            savedResponse: savedMap.get(item.question_id) ?? null,
          };
        });

      return {
        quiz: projectQuiz(quiz),
        attempt: {
          id: active.id,
          attemptNumber: active.attempt_number,
          state: active.state,
          startedAt: active.started_at.toISOString(),
          deadlineAt: active.deadline_at?.toISOString() ?? null,
          serverNow: now.toISOString(),
        },
        questions,
      };
    });
  }

  saveAnswer(token: string, courseId: string, quizId: string, attemptId: string, questionId: string, raw: unknown) {
    const qId = requireUuid(quizId, 'quizId');
    const aId = requireUuid(attemptId, 'attemptId');
    const questionUuid = requireUuid(questionId, 'questionId');
    const response = parseAnswerResponse(raw);

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user) => {
      const accountId = await this.requireStudentAccount(client, institution, user, courseId);
      const attemptRes = await client.query<AttemptRow>(
        `SELECT * FROM auluniva.quiz_attempts
         WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND id=$4 AND account_id=$5`,
        [institution, courseId, qId, aId, accountId],
      );
      if (!attemptRes.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Intento no encontrado.' });
      const attempt = attemptRes.rows[0];
      const now = new Date();
      if (attempt.state !== 'in_progress') {
        throw new ConflictException({ errorCode: 'ATTEMPT_CLOSED', message: 'Este intento ya fue cerrado.' });
      }
      if (isAttemptLate(now, attempt.deadline_at)) {
        await client.query(`UPDATE auluniva.quiz_attempts SET state='expired' WHERE id=$1`, [attempt.id]);
        throw new ConflictException({ errorCode: 'QUIZ_DEADLINE_PASSED', message: 'El tiempo del cuestionario finalizó.' });
      }

      await client.query(
        `INSERT INTO auluniva.quiz_attempt_answers (institution_id, course_id, quiz_id, attempt_id, question_id, response_json, saved_at)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,clock_timestamp())
         ON CONFLICT (institution_id, course_id, quiz_id, attempt_id, question_id)
         DO UPDATE SET response_json=EXCLUDED.response_json, saved_at=clock_timestamp()`,
        [institution, courseId, qId, aId, questionUuid, JSON.stringify(response)],
      );

      return { saved: true, serverNow: now.toISOString() };
    });
  }

  submitAttempt(token: string, courseId: string, quizId: string, attemptId: string) {
    const qId = requireUuid(quizId, 'quizId');
    const aId = requireUuid(attemptId, 'attemptId');

    return this.courses.withCourseAccess(token, courseId, 'course:read', true, async (client, institution, user) => {
      const accountId = await this.requireStudentAccount(client, institution, user, courseId);
      const quizRes = await client.query<QuizRow>(
        `${QUIZ_SELECT} WHERE q.institution_id=$1 AND q.course_id=$2 AND q.id=$3`,
        [institution, courseId, qId],
      );
      if (!quizRes.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Cuestionario no encontrado.' });
      const quiz = quizRes.rows[0];

      const attemptRes = await client.query<AttemptRow>(
        `SELECT * FROM auluniva.quiz_attempts
         WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND id=$4 AND account_id=$5`,
        [institution, courseId, qId, aId, accountId],
      );
      if (!attemptRes.rowCount) throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Intento no encontrado.' });
      const attempt = attemptRes.rows[0];
      const now = new Date();
      if (attempt.state !== 'in_progress') {
        throw new ConflictException({ errorCode: 'ATTEMPT_CLOSED', message: 'Este intento ya fue enviado o expiró.' });
      }
      if (isAttemptLate(now, attempt.deadline_at)) {
        await client.query(`UPDATE auluniva.quiz_attempts SET state='expired' WHERE id=$1`, [attempt.id]);
        throw new ConflictException({ errorCode: 'QUIZ_DEADLINE_PASSED', message: 'El tiempo del cuestionario venció; no se aceptan entregas tardías.' });
      }

      const items = (
        await client.query<{
          question_id: string;
          points_units: number;
          kind: QuestionKind;
          prompt: string;
          options_json: QuestionOption[];
          answer_key_json: AnswerKey;
        }>(
          `SELECT i.question_id, i.points_units, q.kind, q.prompt, q.options_json, q.answer_key_json
           FROM auluniva.course_quiz_items i
           JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (i.institution_id, i.course_id, i.question_id)
           WHERE i.institution_id=$1 AND i.course_id=$2 AND i.quiz_id=$3`,
          [institution, courseId, qId],
        )
      ).rows;

      const savedRows = (
        await client.query<{ question_id: string; response_json: StudentResponse }>(
          `SELECT question_id, response_json FROM auluniva.quiz_attempt_answers
           WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND attempt_id=$4`,
          [institution, courseId, qId, aId],
        )
      ).rows;
      const savedMap = new Map(savedRows.map((r) => [r.question_id, r.response_json]));

      let autoScore = 0;
      let maxScore = 0;
      let needsManual = false;
      const gradedItems: Array<{
        questionId: string;
        kind: QuestionKind;
        prompt: string;
        pointsUnits: number;
        awardedUnits: number | null;
        isCorrect: boolean | null;
        answerKey?: AnswerKey;
      }> = [];

      for (const item of items) {
        maxScore += item.points_units;
        const resp = savedMap.get(item.question_id) ?? null;
        const result = scoreQuestion(item.kind, item.points_units, item.answer_key_json, resp);
        if (result.needsManualGrading) needsManual = true;
        if (result.awardedUnits !== null) autoScore += result.awardedUnits;

        await client.query(
          `INSERT INTO auluniva.quiz_attempt_answers (institution_id, course_id, quiz_id, attempt_id, question_id, response_json, awarded_units, is_correct, saved_at)
           VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,clock_timestamp())
           ON CONFLICT (institution_id, course_id, quiz_id, attempt_id, question_id)
           DO UPDATE SET awarded_units=EXCLUDED.awarded_units, is_correct=EXCLUDED.is_correct`,
          [institution, courseId, qId, aId, item.question_id, JSON.stringify(resp ?? {}), result.awardedUnits, result.isCorrect],
        );

        gradedItems.push({
          questionId: item.question_id,
          kind: item.kind,
          prompt: item.prompt,
          pointsUnits: item.points_units,
          awardedUnits: result.awardedUnits,
          isCorrect: result.isCorrect,
          answerKey: item.answer_key_json,
        });
      }

      await client.query(
        `UPDATE auluniva.quiz_attempts
         SET state='submitted', submitted_at=$2::timestamptz, auto_score_units=$3, total_score_units=$3,
             max_score_units=$4, needs_manual_grading=$5::boolean, graded_at=CASE WHEN $5::boolean THEN NULL ELSE $2::timestamptz END
         WHERE id=$1`,
        [aId, now.toISOString(), autoScore, maxScore, needsManual],
      );

      const revealScore = canRevealScore(quiz.results_policy, 'submitted', quiz.close_at, now);
      const revealKeys = canRevealAnswerKey(quiz.results_policy, 'submitted', quiz.close_at, now);

      return {
        attemptId: aId,
        state: 'submitted',
        submittedAt: now.toISOString(),
        needsManualGrading: needsManual,
        resultsPolicy: quiz.results_policy,
        score: revealScore
          ? { totalScoreUnits: autoScore, maxScoreUnits: maxScore }
          : null,
        review: revealKeys
          ? gradedItems
          : null,
      };
    });
  }

  statistics(token: string, courseId: string, quizId: string) {
    const id = requireUuid(quizId, 'quizId');
    return this.courses.withCourseAccess(token, courseId, 'course:read', false, async (client, institution, _user, course) => {
      if (!course.permissions.includes('quiz:manage') && !course.permissions.includes('quiz:grade')) {
        throw new ForbiddenException({ errorCode: 'FORBIDDEN', message: 'Sin permiso para consultar estadísticas.' });
      }
      const attempts = (
        await client.query<{ id: string; total_score_units: number; max_score_units: number }>(
          `SELECT id, total_score_units, max_score_units FROM auluniva.quiz_attempts
           WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND state='submitted'`,
          [institution, courseId, id],
        )
      ).rows;

      const percentages = attempts.map((a) =>
        a.max_score_units > 0 ? (a.total_score_units / a.max_score_units) * 100 : 0,
      );
      const averagePercent =
        percentages.length > 0
          ? Math.round((percentages.reduce((a, b) => a + b, 0) / percentages.length) * 10) / 10
          : 0;

      const perQuestion = (
        await client.query<{ question_id: string; prompt: string; total: number; correct: number }>(
          `SELECT i.question_id, q.prompt,
             count(ans.attempt_id)::int AS total,
             count(*) FILTER (WHERE ans.is_correct IS TRUE)::int AS correct
           FROM auluniva.course_quiz_items i
           JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (i.institution_id, i.course_id, i.question_id)
           LEFT JOIN auluniva.quiz_attempt_answers ans ON (ans.institution_id, ans.course_id, ans.quiz_id, ans.question_id) = (i.institution_id, i.course_id, i.quiz_id, i.question_id)
           LEFT JOIN auluniva.quiz_attempts att ON att.id = ans.attempt_id AND att.state = 'submitted'
           WHERE i.institution_id=$1 AND i.course_id=$2 AND i.quiz_id=$3
           GROUP BY i.question_id, q.prompt, i.position
           ORDER BY i.position ASC`,
          [institution, courseId, id],
        )
      ).rows;

      return {
        submittedCount: attempts.length,
        averagePercent,
        histogram: buildScoreHistogram(percentages),
        questions: perQuestion.map((q) => ({
          questionId: q.question_id,
          prompt: q.prompt,
          totalAnswers: q.total,
          correctAnswers: q.correct,
          accuracyPercent: q.total > 0 ? Math.round((q.correct / q.total) * 100) : 0,
        })),
      };
    });
  }

  essayQueue(token: string, courseId: string, quizId: string) {
    const id = requireUuid(quizId, 'quizId');
    return this.courses.withCourseAccess(token, courseId, 'quiz:grade', false, async (client, institution) => {
      const rows = (
        await client.query<{
          attempt_id: string;
          question_id: string;
          prompt: string;
          points_units: number;
          student_name: string;
          response_json: StudentResponse;
          awarded_units: number | null;
          feedback: string;
          submitted_at: Date;
        }>(
          `SELECT att.id AS attempt_id, ans.question_id, q.prompt, i.points_units,
             u.name AS student_name, ans.response_json, ans.awarded_units, ans.feedback, att.submitted_at
           FROM auluniva.quiz_attempt_answers ans
           JOIN auluniva.quiz_attempts att ON att.id = ans.attempt_id
           JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (ans.institution_id, ans.course_id, ans.question_id)
           JOIN auluniva.course_quiz_items i ON (i.institution_id, i.course_id, i.quiz_id, i.question_id) = (ans.institution_id, ans.course_id, ans.quiz_id, ans.question_id)
           JOIN auluniva.student_accounts sa ON (sa.institution_id, sa.id) = (att.institution_id, att.account_id)
           JOIN auluniva.users u ON u.id = sa.user_id
           WHERE ans.institution_id=$1 AND ans.course_id=$2 AND ans.quiz_id=$3
             AND att.state='submitted' AND q.kind='essay'
           ORDER BY ans.awarded_units IS NOT NULL ASC, att.submitted_at ASC`,
          [institution, courseId, id],
        )
      ).rows;
      return {
        essays: rows.map((r) => ({
          attemptId: r.attempt_id,
          questionId: r.question_id,
          prompt: r.prompt,
          maxPointsUnits: r.points_units,
          studentName: r.student_name,
          answerText: r.response_json.text ?? '',
          awardedUnits: r.awarded_units,
          feedback: r.feedback,
          submittedAt: r.submitted_at.toISOString(),
        })),
      };
    });
  }

  gradeEssay(token: string, courseId: string, quizId: string, attemptId: string, questionId: string, raw: unknown) {
    const qId = requireUuid(quizId, 'quizId');
    const aId = requireUuid(attemptId, 'attemptId');
    const questionUuid = requireUuid(questionId, 'questionId');

    return this.courses.withCourseAccess(token, courseId, 'quiz:grade', true, async (client, institution, user) => {
      const itemRes = await client.query<{ points_units: number; kind: QuestionKind }>(
        `SELECT i.points_units, q.kind
         FROM auluniva.course_quiz_items i
         JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (i.institution_id, i.course_id, i.question_id)
         WHERE i.institution_id=$1 AND i.course_id=$2 AND i.quiz_id=$3 AND i.question_id=$4`,
        [institution, courseId, qId, questionUuid],
      );
      if (!itemRes.rowCount || itemRes.rows[0].kind !== 'essay') {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Pregunta de ensayo no encontrada.' });
      }
      const grade = parseEssayGrade(raw, itemRes.rows[0].points_units);

      const updated = await client.query(
        `UPDATE auluniva.quiz_attempt_answers
         SET awarded_units=$6::int, is_correct=($6::int >= $7::int), feedback=$8, graded_by=$9, graded_at=clock_timestamp()
         WHERE institution_id=$1 AND course_id=$2 AND quiz_id=$3 AND attempt_id=$4 AND question_id=$5`,
        [institution, courseId, qId, aId, questionUuid, grade.awardedUnits, itemRes.rows[0].points_units, grade.feedback, user],
      );
      if (!updated.rowCount) {
        throw new NotFoundException({ errorCode: 'NOT_FOUND', message: 'Respuesta de ensayo no encontrada.' });
      }

      const totals = (
        await client.query<{ manual_sum: number; pending_count: number }>(
          `SELECT COALESCE(sum(ans.awarded_units) FILTER (WHERE q.kind='essay'), 0)::int AS manual_sum,
             count(*) FILTER (WHERE q.kind='essay' AND ans.awarded_units IS NULL)::int AS pending_count
           FROM auluniva.quiz_attempt_answers ans
           JOIN auluniva.course_quiz_questions q ON (q.institution_id, q.course_id, q.id) = (ans.institution_id, ans.course_id, ans.question_id)
           WHERE ans.institution_id=$1 AND ans.course_id=$2 AND ans.quiz_id=$3 AND ans.attempt_id=$4`,
          [institution, courseId, qId, aId],
        )
      ).rows[0];

      await client.query(
        `UPDATE auluniva.quiz_attempts
         SET manual_score_units=$2, total_score_units=auto_score_units + $2,
             needs_manual_grading=($3 > 0), graded_at=CASE WHEN $3 = 0 THEN clock_timestamp() ELSE graded_at END
         WHERE id=$1`,
        [aId, totals.manual_sum, totals.pending_count],
      );

      return { graded: true, manualScoreUnits: totals.manual_sum, pendingEssays: totals.pending_count };
    });
  }
}
