'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import {
  createCourseQuiz,
  createQuizBankQuestion,
  deleteQuizBankQuestion,
  getCourseQuiz,
  gradeQuizEssay,
  listCourseQuizzes,
  listQuizBank,
  readQuizEssayQueue,
  readQuizStatistics,
  setCourseQuizItems,
  updateCourseQuiz,
  type CourseQuiz,
  type QuizBankQuestion,
  type QuizEssayItem,
  type QuizGradingPolicy,
  type QuizQuestionKind,
  type QuizResultsPolicy,
  type QuizStatistics,
} from '../lib/quiz-client';
import {
  ActivityMark,
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  ProgressRing,
  Tabs,
  VolumeObject,
} from './apertura';

export function QuizManager({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [tab, setTab] = useState<'quizzes' | 'bank' | 'stats' | 'essays'>('quizzes');
  const [quizzes, setQuizzes] = useState<CourseQuiz[]>([]);
  const [bank, setBank] = useState<QuizBankQuestion[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<string>('');
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [stats, setStats] = useState<QuizStatistics | null>(null);
  const [essays, setEssays] = useState<QuizEssayItem[]>([]);
  const [essayDrafts, setEssayDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [quizTitle, setQuizTitle] = useState('');
  const [quizInstructions, setQuizInstructions] = useState('');
  const [timeLimit, setTimeLimit] = useState('20');
  const [maxAttempts, setMaxAttempts] = useState('1');
  const [gradingPolicy, setGradingPolicy] = useState<QuizGradingPolicy>('best');
  const [resultsPolicy, setResultsPolicy] = useState<QuizResultsPolicy>('immediate');

  const [qKind, setQKind] = useState<QuizQuestionKind>('single_choice');
  const [qPrompt, setQPrompt] = useState('');
  const [qPoints, setQPoints] = useState('10');
  const [qOptionsText, setQOptionsText] = useState('Opción A\nOpción B\nOpción C');
  const [qAnswerText, setQAnswerText] = useState('1');

  async function loadAll() {
    try {
      const [qRes, bRes] = await Promise.all([listCourseQuizzes(courseId), listQuizBank(courseId)]);
      setQuizzes(qRes.quizzes);
      setBank(bRes.questions);
      if (!selectedQuizId && qRes.quizzes[0]) {
        setSelectedQuizId(qRes.quizzes[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  useEffect(() => {
    void loadAll();
  }, [courseId]);

  useEffect(() => {
    if (!selectedQuizId) return;
    void getCourseQuiz(courseId, selectedQuizId)
      .then((res) => {
        setOrderedIds((res.items ?? []).map((i) => i.questionId));
      })
      .catch(() => {});
    if (tab === 'stats') {
      void readQuizStatistics(courseId, selectedQuizId).then(setStats).catch(() => {});
    }
    if (tab === 'essays') {
      void readQuizEssayQueue(courseId, selectedQuizId)
        .then((res) => setEssays(res.essays))
        .catch(() => {});
    }
  }, [courseId, selectedQuizId, tab]);

  async function handleCreateQuiz(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const created = await createCourseQuiz(courseId, {
        title: quizTitle,
        instructions: quizInstructions,
        state: 'draft',
        timeLimitMinutes: timeLimit ? Number(timeLimit) : null,
        maxAttempts: Number(maxAttempts) || 1,
        gradingPolicy,
        resultsPolicy,
      });
      setQuizTitle('');
      setQuizInstructions('');
      setSelectedQuizId(created.id);
      await loadAll();
      setMessage(t('quiz.saved'));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  async function handleCreateQuestion(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const pointsUnits = Math.max(100, Math.min(10000, Math.round(Number(qPoints) * 100)));
      const lines = qOptionsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const options =
        qKind === 'single_choice' || qKind === 'multiple_choice'
          ? lines.map((label, i) => ({ id: `opt-${i + 1}`, label }))
          : [];
      let answerKey: Record<string, unknown> = {};
      if (qKind === 'single_choice') {
        const idx = Math.max(1, Number(qAnswerText) || 1);
        answerKey = { optionIds: [`opt-${idx}`] };
      } else if (qKind === 'multiple_choice') {
        const indices = qAnswerText
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= options.length);
        answerKey = { optionIds: indices.map((n) => `opt-${n}`) };
      } else if (qKind === 'true_false') {
        answerKey = { booleanValue: qAnswerText.toLowerCase() !== 'false' && qAnswerText !== '0' };
      } else if (qKind === 'short_answer') {
        answerKey = {
          acceptedTexts: qAnswerText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        };
      } else if (qKind === 'numeric') {
        const [valStr, tolStr] = qAnswerText.split('±');
        answerKey = { numericValue: Number(valStr.trim()), tolerance: tolStr ? Number(tolStr.trim()) : 0 };
      }

      await createQuizBankQuestion(courseId, {
        kind: qKind,
        prompt: qPrompt,
        pointsUnits,
        options,
        answerKey,
      });
      setQPrompt('');
      await loadAll();
      setMessage(t('quiz.saved'));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  function moveQuestion(idx: number, delta: number) {
    const target = idx + delta;
    if (target < 0 || target >= orderedIds.length) return;
    const copy = [...orderedIds];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrderedIds(copy);
  }

  async function handleSaveOrder() {
    if (!selectedQuizId) return;
    setError(null);
    try {
      await setCourseQuizItems(
        courseId,
        selectedQuizId,
        orderedIds.map((questionId) => ({ questionId })),
      );
      await loadAll();
      setMessage(t('quiz.saved'));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  async function handleTogglePublish(quiz: CourseQuiz) {
    setError(null);
    try {
      await updateCourseQuiz(courseId, quiz.id, {
        title: quiz.title,
        instructions: quiz.instructions,
        state: quiz.state === 'published' ? 'draft' : 'published',
        openAt: quiz.openAt,
        closeAt: quiz.closeAt,
        timeZone: quiz.timeZone,
        timeLimitMinutes: quiz.timeLimitMinutes,
        maxAttempts: quiz.maxAttempts,
        gradingPolicy: quiz.gradingPolicy,
        shuffleQuestions: quiz.shuffleQuestions,
        shuffleOptions: quiz.shuffleOptions,
        resultsPolicy: quiz.resultsPolicy,
      });
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  const selectedQuiz = quizzes.find((q) => q.id === selectedQuizId) ?? null;
  const bankById = new Map(bank.map((q) => [q.id, q]));

  return (
    <div className="ap3-canvas">
      <div style={{ marginBottom: '0.5rem' }}>
        <ArrowLink href={`/administracion/cursos/${courseId}`}>{t('quiz.backToCourse')}</ArrowLink>
      </div>

      <PageHeading
        primary={t('quiz.manageHeadingPrimary')}
        secondary={t('quiz.manageHeadingSecondary')}
        aside={<VolumeObject kind="quiz" size="md" />}
      />

      {error ? (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="status-message" data-state="available" role="status">
          {message}
        </p>
      ) : null}

      <Tabs
        label={t('quiz.title')}
        value={tab}
        onChange={setTab}
        items={[
          {
            value: 'quizzes',
            label: t('quiz.title'),
            count: quizzes.length,
            content: (
              <div className="ap3-quiz-manager-grid">
                <form className="ap3-quiz-form" onSubmit={(e) => void handleCreateQuiz(e)}>
                  <h2>{t('quiz.createQuiz')}</h2>
                  <label>
                    {t('quiz.quizTitleLabel')}
                    <input
                      required
                      value={quizTitle}
                      onChange={(e) => setQuizTitle(e.target.value)}
                    />
                  </label>
                  <label>
                    {t('quiz.instructionsLabel')}
                    <textarea
                      rows={3}
                      value={quizInstructions}
                      onChange={(e) => setQuizInstructions(e.target.value)}
                    />
                  </label>
                  <div className="ap3-quiz-form-row">
                    <label>
                      {t('quiz.timeLimitLabel')}
                      <input
                        type="number"
                        min={1}
                        max={600}
                        value={timeLimit}
                        onChange={(e) => setTimeLimit(e.target.value)}
                      />
                    </label>
                    <label>
                      {t('quiz.maxAttemptsLabel')}
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={maxAttempts}
                        onChange={(e) => setMaxAttempts(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="ap3-quiz-form-row">
                    <label>
                      {t('quiz.gradingPolicyLabel')}
                      <select
                        value={gradingPolicy}
                        onChange={(e) => setGradingPolicy(e.target.value as QuizGradingPolicy)}
                      >
                        <option value="best">Mejor intento</option>
                        <option value="latest">Último intento</option>
                        <option value="average">Promedio</option>
                      </select>
                    </label>
                    <label>
                      {t('quiz.resultsPolicyLabel')}
                      <select
                        value={resultsPolicy}
                        onChange={(e) => setResultsPolicy(e.target.value as QuizResultsPolicy)}
                      >
                        <option value="immediate">Inmediata</option>
                        <option value="after_close">Tras cierre</option>
                        <option value="score_only">Solo puntaje</option>
                        <option value="never">Oculta</option>
                      </select>
                    </label>
                  </div>
                  <PillButton type="submit" arrow="right">
                    {t('quiz.createQuiz')}
                  </PillButton>
                </form>

                <div>
                  {quizzes.length === 0 ? (
                    <EmptyState
                      kind="quiz"
                      title={t('quiz.noQuizzes')}
                      description={t('quiz.emptyQuizzesBody')}
                      action={
                        <ArrowLink onClick={() => setTab('bank')} tone="brand">
                          {t('quiz.bankTitle')}
                        </ArrowLink>
                      }
                    />
                  ) : (
                    <ul className="ap3-journey-rows">
                      {quizzes.map((q) => (
                        <li key={q.id} className="ap3-journey-row">
                          <ActivityMark
                            kind="quiz"
                            label={q.state === 'published' ? t('quiz.statePublished') : t('quiz.stateDraft')}
                          />
                          <div>
                            <button
                              type="button"
                              className="ap3-arrow-link"
                              onClick={() => setSelectedQuizId(q.id)}
                            >
                              <strong>{q.title}</strong>
                            </button>
                            <span className="ap3-journey-meta">{q.questionCount} preguntas</span>
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <PillButton size="sm" tone="quiet" onClick={() => void handleTogglePublish(q)}>
                              {q.state === 'published' ? t('quiz.stateDraft') : t('quiz.publish')}
                            </PillButton>
                            <PillButton
                              size="sm"
                              tone="quiet"
                              onClick={() => {
                                setSelectedQuizId(q.id);
                                setPreviewOpen((v) => !v);
                              }}
                            >
                              {t('quiz.preview')}
                            </PillButton>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {selectedQuiz ? (
                    <div className="ap3-quiz-order-box">
                      <h3>{selectedQuiz.title}</h3>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                        {bank
                          .filter((b) => !orderedIds.includes(b.id))
                          .map((b) => (
                            <PillButton
                              key={b.id}
                              size="sm"
                              tone="quiet"
                              onClick={() => setOrderedIds((prev) => [...prev, b.id])}
                            >
                              + {b.prompt.slice(0, 32)}
                            </PillButton>
                          ))}
                      </div>
                      <ol className="ap3-journey-rows">
                        {orderedIds.map((qId, idx) => {
                          const item = bankById.get(qId);
                          return (
                            <li key={qId} className="ap3-journey-row">
                              <span>#{idx + 1}</span>
                              <span>{item?.prompt ?? qId}</span>
                              <div style={{ display: 'flex', gap: '0.35rem' }}>
                                <PillButton size="sm" tone="quiet" onClick={() => moveQuestion(idx, -1)}>
                                  {t('quiz.moveUp')}
                                </PillButton>
                                <PillButton size="sm" tone="quiet" onClick={() => moveQuestion(idx, 1)}>
                                  {t('quiz.moveDown')}
                                </PillButton>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                      <div style={{ marginTop: '1rem' }}>
                        <PillButton size="sm" onClick={() => void handleSaveOrder()}>
                          {t('quiz.saveOrder')}
                        </PillButton>
                      </div>
                      {previewOpen ? (
                        <div className="ap3-quiz-preview-panel">
                          <h4>{t('quiz.preview')}</h4>
                          {orderedIds.map((qId, idx) => {
                            const item = bankById.get(qId);
                            if (!item) return null;
                            return (
                              <p key={qId}>
                                <strong>{idx + 1}.</strong> {item.prompt}
                              </p>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ),
          },
          {
            value: 'bank',
            label: t('quiz.bankTitle'),
            count: bank.length,
            content: (
              <div className="ap3-quiz-manager-grid">
                <form className="ap3-quiz-form" onSubmit={(e) => void handleCreateQuestion(e)}>
                  <h2>{t('quiz.createQuestion')}</h2>
                  <label>
                    Tipo
                    <select value={qKind} onChange={(e) => setQKind(e.target.value as QuizQuestionKind)}>
                      <option value="single_choice">Opción única</option>
                      <option value="multiple_choice">Opción múltiple (puntaje parcial)</option>
                      <option value="true_false">Verdadero / Falso</option>
                      <option value="short_answer">Respuesta corta normalizada</option>
                      <option value="numeric">Numérica con tolerancia</option>
                      <option value="essay">Ensayo</option>
                    </select>
                  </label>
                  <label>
                    Enunciado
                    <textarea required rows={3} value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} />
                  </label>
                  <label>
                    Puntaje
                    <input type="number" min={1} max={100} value={qPoints} onChange={(e) => setQPoints(e.target.value)} />
                  </label>
                  {qKind === 'single_choice' || qKind === 'multiple_choice' ? (
                    <label>
                      Opciones (una por línea)
                      <textarea rows={4} value={qOptionsText} onChange={(e) => setQOptionsText(e.target.value)} />
                    </label>
                  ) : null}
                  {qKind !== 'essay' ? (
                    <label>
                      Clave (ej. 1 | 1,2 | true | respuesta | 3.14 ± 0.02)
                      <input value={qAnswerText} onChange={(e) => setQAnswerText(e.target.value)} />
                    </label>
                  ) : null}
                  <PillButton type="submit" arrow="right">
                    {t('quiz.createQuestion')}
                  </PillButton>
                </form>

                <div>
                  {bank.length === 0 ? (
                    <EmptyState
                      kind="quiz"
                      title={t('quiz.noQuestions')}
                      description={t('quiz.emptyBankBody')}
                      action={
                        <ArrowLink onClick={() => setTab('quizzes')} tone="brand">
                          {t('quiz.title')}
                        </ArrowLink>
                      }
                    />
                  ) : (
                    <ul className="ap3-journey-rows">
                      {bank.map((q) => (
                        <li key={q.id} className="ap3-journey-row">
                          <ActivityMark kind="quiz" label={q.kind} />
                          <div>
                            <strong>{q.prompt}</strong>
                            <span className="ap3-journey-meta">{Math.round(q.pointsUnits / 100)} pts</span>
                          </div>
                          <PillButton
                            size="sm"
                            tone="quiet"
                            onClick={() => void deleteQuizBankQuestion(courseId, q.id).then(loadAll)}
                          >
                            Eliminar
                          </PillButton>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ),
          },
          {
            value: 'stats',
            label: t('quiz.statsTitle'),
            content: stats ? (
              <div className="ap3-quiz-stats">
                <div className="ap3-quiz-stats-top">
                  <ProgressRing
                    value={stats.averagePercent}
                    label={t('quiz.averageLabel')}
                    detail={`${t('quiz.submittedLabel')}: ${stats.submittedCount}`}
                  />
                </div>
                <h3>{t('quiz.histogramTitle')}</h3>
                <div className="ap3-histogram">
                  {stats.histogram.map((b) => (
                    <div key={b.label} className="ap3-histogram-row">
                      <span>{b.label}</span>
                      <div className="ap3-histogram-track">
                        <div
                          className="ap3-histogram-fill"
                          style={{
                            width: `${stats.submittedCount > 0 ? Math.round((b.count / stats.submittedCount) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <span>{b.count}</span>
                    </div>
                  ))}
                </div>
                <h3>{t('quiz.accuracyTitle')}</h3>
                <ul className="ap3-journey-rows">
                  {stats.questions.map((q) => (
                    <li key={q.questionId} className="ap3-journey-row">
                      <span>{q.accuracyPercent}%</span>
                      <span>{q.prompt}</span>
                      <span className="ap3-journey-meta">
                        {q.correctAnswers}/{q.totalAnswers}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <EmptyState
                kind="grade"
                title={t('quiz.statsTitle')}
                description={t('quiz.emptyQuizzesBody')}
                action={
                  <ArrowLink onClick={() => setTab('quizzes')} tone="brand">
                    {t('quiz.title')}
                  </ArrowLink>
                }
              />
            ),
          },
          {
            value: 'essays',
            label: t('quiz.essaysTitle'),
            count: essays.filter((e) => e.awardedUnits === null).length,
            content:
              essays.length === 0 ? (
                <EmptyState
                  kind="assignment"
                  title={t('quiz.noEssays')}
                  description={t('quiz.emptyEssaysBody')}
                  action={
                    <ArrowLink onClick={() => setTab('stats')} tone="brand">
                      {t('quiz.statsTitle')}
                    </ArrowLink>
                  }
                />
              ) : (
                <ul className="ap3-journey-rows">
                  {essays.map((item) => {
                    const key = `${item.attemptId}:${item.questionId}`;
                    const draft = essayDrafts[key] ?? {
                      score: item.awardedUnits !== null ? String(item.awardedUnits / 100) : '',
                      feedback: item.feedback,
                    };
                    return (
                      <li key={key} className="ap3-essay-item">
                        <div>
                          <strong>{item.studentName}</strong>
                          <p>{item.prompt}</p>
                          <p className="ap3-essay-answer">{item.answerText}</p>
                        </div>
                        <div className="ap3-quiz-form-row">
                          <label>
                            {t('quiz.scoreLabel')} (0–{Math.round(item.maxPointsUnits / 100)})
                            <input
                              type="number"
                              min={0}
                              max={Math.round(item.maxPointsUnits / 100)}
                              value={draft.score}
                              onChange={(e) =>
                                setEssayDrafts((prev) => ({
                                  ...prev,
                                  [key]: { ...draft, score: e.target.value },
                                }))
                              }
                            />
                          </label>
                          <label>
                            {t('quiz.feedbackLabel')}
                            <input
                              value={draft.feedback}
                              onChange={(e) =>
                                setEssayDrafts((prev) => ({
                                  ...prev,
                                  [key]: { ...draft, feedback: e.target.value },
                                }))
                              }
                            />
                          </label>
                        </div>
                        <PillButton
                          size="sm"
                          onClick={() =>
                            void gradeQuizEssay(courseId, selectedQuizId, item.attemptId, item.questionId, {
                              awardedUnits: Math.round(Number(draft.score) * 100),
                              feedback: draft.feedback,
                            }).then(() =>
                              readQuizEssayQueue(courseId, selectedQuizId).then((r) => setEssays(r.essays)),
                            )
                          }
                        >
                          {t('quiz.gradeEssay')}
                        </PillButton>
                      </li>
                    );
                  })}
                </ul>
              ),
          },
        ]}
      />
    </div>
  );
}
