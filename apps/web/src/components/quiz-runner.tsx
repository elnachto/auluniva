'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import {
  saveQuizAnswer,
  startOrResumeQuizAttempt,
  submitQuizAttempt,
  type QuizAttemptPayload,
  type QuizStudentResponse,
  type QuizSubmitResult,
} from '../lib/quiz-client';
import { ActivityMark, ArrowLink, EmptyState, PillButton, VolumeObject } from './apertura';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function hasAnswer(response: QuizStudentResponse | undefined): boolean {
  if (!response) return false;
  if (typeof response.optionId === 'string' && response.optionId.length > 0) return true;
  if (Array.isArray(response.optionIds) && response.optionIds.length > 0) return true;
  if (typeof response.booleanValue === 'boolean') return true;
  if (typeof response.text === 'string' && response.text.trim().length > 0) return true;
  if (typeof response.numericValue === 'number' && Number.isFinite(response.numericValue)) return true;
  return false;
}

export function QuizRunner({ courseId, quizId }: { courseId: string; quizId: string }) {
  const { t } = useLocale();
  const [payload, setPayload] = useState<QuizAttemptPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, QuizStudentResponse>>({});
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<'taking' | 'summary' | 'result'>('taking');
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [displayScore, setDisplayScore] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const skewRef = useRef(0);

  useEffect(() => {
    setLoading(true);
    setError(null);
    void startOrResumeQuizAttempt(courseId, quizId)
      .then((data) => {
        setPayload(data);
        const initial: Record<string, QuizStudentResponse> = {};
        for (const q of data.questions) {
          if (q.savedResponse) initial[q.questionId] = q.savedResponse;
        }
        setAnswers(initial);
        skewRef.current = Date.parse(data.attempt.serverNow) - Date.now();
        if (data.attempt.deadlineAt) {
          const secs = Math.max(
            0,
            Math.floor((Date.parse(data.attempt.deadlineAt) - (Date.now() + skewRef.current)) / 1000),
          );
          setRemainingSeconds(secs);
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : t('error.operation'));
      })
      .finally(() => setLoading(false));
  }, [courseId, quizId, t]);

  useEffect(() => {
    if (!payload?.attempt.deadlineAt || stage === 'result') return;
    const deadlineMs = Date.parse(payload.attempt.deadlineAt);
    const id = window.setInterval(() => {
      const secs = Math.max(0, Math.floor((deadlineMs - (Date.now() + skewRef.current)) / 1000));
      setRemainingSeconds(secs);
    }, 1000);
    return () => window.clearInterval(id);
  }, [payload, stage]);

  useEffect(() => {
    if (stage !== 'result' || !result?.score) return;
    const target = Math.round(result.score.totalScoreUnits / 100);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || target <= 0) {
      setDisplayScore(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 650;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayScore(Math.round(target * progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [result, stage]);

  const updateAnswer = useCallback(
    (questionId: string, response: QuizStudentResponse) => {
      setAnswers((prev) => ({ ...prev, [questionId]: response }));
      if (!payload) return;
      setSaveStatus('saving');
      void saveQuizAnswer(courseId, quizId, payload.attempt.id, questionId, response)
        .then(() => setSaveStatus('saved'))
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : t('error.operation'));
        });
    },
    [courseId, payload, quizId, t],
  );

  useEffect(() => {
    if (!payload || stage !== 'taking') return;
    const current = payload.questions[index];
    if (!current) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex((i) => Math.min(payload.questions.length - 1, i + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (/^[1-9]$/.test(event.key)) {
        const optIdx = Number(event.key) - 1;
        if (current.kind === 'single_choice' && current.options[optIdx]) {
          event.preventDefault();
          updateAnswer(current.questionId, { optionId: current.options[optIdx].id });
        } else if (current.kind === 'multiple_choice' && current.options[optIdx]) {
          event.preventDefault();
          const chosen = new Set(answers[current.questionId]?.optionIds ?? []);
          const optId = current.options[optIdx].id;
          if (chosen.has(optId)) chosen.delete(optId);
          else chosen.add(optId);
          updateAnswer(current.questionId, { optionIds: [...chosen] });
        } else if (current.kind === 'true_false' && (optIdx === 0 || optIdx === 1)) {
          event.preventDefault();
          updateAnswer(current.questionId, { booleanValue: optIdx === 0 });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answers, index, payload, stage, updateAnswer]);

  async function handleSubmit() {
    if (!payload || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitQuizAttempt(courseId, quizId, payload.attempt.id);
      setResult(res);
      setStage('result');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p role="status">{t('account.loading')}</p>;
  if (error && !payload) {
    return (
      <EmptyState
        kind="quiz"
        title={t('quiz.title')}
        description={error}
        action={
          <ArrowLink href={`/aula/cursos/${courseId}`} tone="brand">
            {t('quiz.backToCourse')}
          </ArrowLink>
        }
      />
    );
  }
  if (!payload) return null;

  const total = payload.questions.length;
  const answeredCount = payload.questions.filter((q) => hasAnswer(answers[q.questionId])).length;
  const current = payload.questions[index];
  const currentAnswer = current ? answers[current.questionId] : undefined;

  if (stage === 'result' && result) {
    const maxPts = result.score ? Math.round(result.score.maxScoreUnits / 100) : 0;
    return (
      <div className="ap3-canvas ap3-quiz-result">
        <div className="ap3-page-heading" data-has-aside="true">
          <div className="ap3-page-heading-copy">
            <p className="ap3-page-heading-accent">{t('quiz.resultAccent')}</p>
            <h1 className="ap3-page-heading-title">
              {result.score ? `${displayScore} / ${maxPts}` : payload.quiz.title}
              <em className="ap3-page-heading-secondary">{payload.quiz.title}</em>
            </h1>
            <p className="ap3-page-heading-lead">
              {result.needsManualGrading
                ? t('quiz.resultPendingManual')
                : !result.score
                  ? t('quiz.resultHidden')
                  : t('quiz.autosaved')}
            </p>
            <div className="ap3-page-heading-actions">
              <PillButton href={`/aula/cursos/${courseId}`} arrow="up-right">
                {t('quiz.backToCourse')}
              </PillButton>
            </div>
          </div>
          <div className="ap3-page-heading-aside">
            <VolumeObject kind="grade" size="lg" value={result.score ? displayScore : undefined} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ap3-canvas ap3-quiz-shell">
      <header className="ap3-quiz-bar">
        <div>
          <ActivityMark kind="quiz" label={t('quiz.title')} />
          <h1 className="ap3-quiz-heading">{payload.quiz.title}</h1>
        </div>
        <div className="ap3-quiz-bar-meta">
          <span>
            {t('quiz.questionOf', { current: String(index + 1), total: String(total) })}
          </span>
          {remainingSeconds !== null ? (
            <span className="ap3-quiz-timer" role="status" aria-live="polite">
              {t('quiz.remaining', { time: formatClock(remainingSeconds) })}
            </span>
          ) : null}
        </div>
      </header>

      {remainingSeconds !== null && remainingSeconds <= 60 ? (
        <p className="ap3-quiz-notice" role="status">
          {t('quiz.oneMinNotice')}
        </p>
      ) : remainingSeconds !== null && remainingSeconds <= 300 ? (
        <p className="ap3-quiz-notice" role="status">
          {t('quiz.fiveMinNotice')}
        </p>
      ) : (
        <p className="ap3-quiz-status" role="status">
          {saveStatus === 'saving'
            ? t('quiz.saving')
            : saveStatus === 'saved'
              ? t('quiz.saved')
              : t('quiz.autosaved')}
        </p>
      )}

      {error ? (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      ) : null}

      {stage === 'summary' ? (
        <section className="ap3-quiz-summary">
          <h2>{t('quiz.summaryTitle')}</h2>
          <p>
            {t('quiz.summaryBody', { answered: String(answeredCount), total: String(total) })}
          </p>
          <div className="ap3-page-heading-actions">
            <PillButton tone="quiet" onClick={() => setStage('taking')}>
              {t('quiz.backToQuestions')}
            </PillButton>
            <PillButton disabled={submitting} onClick={() => void handleSubmit()} arrow="right">
              {submitting ? t('quiz.submitting') : t('quiz.confirmSubmit')}
            </PillButton>
          </div>
        </section>
      ) : current ? (
        <div className="ap3-quiz-grid">
          <section className="ap3-quiz-question">
            <p className="ap3-quiz-points">{Math.round(current.pointsUnits / 100)} pts</p>
            <h2 className="ap3-quiz-prompt">{current.prompt}</h2>

            {current.kind === 'single_choice' ? (
              <div className="ap3-quiz-options" role="radiogroup">
                {current.options.map((opt, idx) => (
                  <label key={opt.id} className="ap3-quiz-option">
                    <input
                      type="radio"
                      name={current.questionId}
                      checked={currentAnswer?.optionId === opt.id}
                      onChange={() => updateAnswer(current.questionId, { optionId: opt.id })}
                    />
                    <span className="ap3-quiz-key">{idx + 1}</span>
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            ) : null}

            {current.kind === 'multiple_choice' ? (
              <div className="ap3-quiz-options">
                {current.options.map((opt, idx) => {
                  const chosen = currentAnswer?.optionIds ?? [];
                  const checked = chosen.includes(opt.id);
                  return (
                    <label key={opt.id} className="ap3-quiz-option">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? chosen.filter((x) => x !== opt.id)
                            : [...chosen, opt.id];
                          updateAnswer(current.questionId, { optionIds: next });
                        }}
                      />
                      <span className="ap3-quiz-key">{idx + 1}</span>
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            ) : null}

            {current.kind === 'true_false' ? (
              <div className="ap3-quiz-options" role="radiogroup">
                {[true, false].map((val, idx) => (
                  <label key={String(val)} className="ap3-quiz-option">
                    <input
                      type="radio"
                      name={current.questionId}
                      checked={currentAnswer?.booleanValue === val}
                      onChange={() => updateAnswer(current.questionId, { booleanValue: val })}
                    />
                    <span className="ap3-quiz-key">{idx + 1}</span>
                    <span>{val ? t('quiz.trueLabel') : t('quiz.falseLabel')}</span>
                  </label>
                ))}
              </div>
            ) : null}

            {current.kind === 'short_answer' ? (
              <input
                type="text"
                className="ap3-quiz-input"
                placeholder={t('quiz.shortPlaceholder')}
                value={currentAnswer?.text ?? ''}
                onChange={(e) => updateAnswer(current.questionId, { text: e.target.value })}
              />
            ) : null}

            {current.kind === 'numeric' ? (
              <input
                type="number"
                step="any"
                className="ap3-quiz-input"
                placeholder={t('quiz.numericPlaceholder')}
                value={currentAnswer?.numericValue ?? ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? undefined : Number(e.target.value);
                  updateAnswer(current.questionId, val !== undefined ? { numericValue: val } : {});
                }}
              />
            ) : null}

            {current.kind === 'essay' ? (
              <textarea
                rows={7}
                className="ap3-quiz-textarea"
                placeholder={t('quiz.essayPlaceholder')}
                value={currentAnswer?.text ?? ''}
                onChange={(e) => updateAnswer(current.questionId, { text: e.target.value })}
              />
            ) : null}

            <p className="ap3-quiz-shortcuts">{t('quiz.shortcuts')}</p>

            <div className="ap3-quiz-nav">
              <PillButton
                tone="quiet"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                ← {t('quiz.prev')}
              </PillButton>
              {index < total - 1 ? (
                <PillButton
                  onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
                  arrow="right"
                >
                  {t('quiz.next')}
                </PillButton>
              ) : (
                <PillButton onClick={() => setStage('summary')} arrow="right">
                  {t('quiz.reviewBeforeSubmit')}
                </PillButton>
              )}
            </div>
          </section>

          <aside className="ap3-quiz-aside" aria-label={t('quiz.mapTitle')}>
            <h3>{t('quiz.mapTitle')}</h3>
            <p className="ap3-quiz-map-meta">
              {t('quiz.mapSummary', {
                answered: String(answeredCount),
                pending: String(total - answeredCount),
              })}
            </p>
            <div className="ap3-quiz-map">
              {payload.questions.map((q, idx) => (
                <button
                  key={q.questionId}
                  type="button"
                  data-state={
                    idx === index
                      ? 'current'
                      : hasAnswer(answers[q.questionId])
                        ? 'answered'
                        : 'pending'
                  }
                  aria-current={idx === index ? 'step' : undefined}
                  onClick={() => setIndex(idx)}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            <div className="ap3-quiz-aside-actions">
              <PillButton onClick={() => setStage('summary')} arrow="down">
                {t('quiz.reviewBeforeSubmit')}
              </PillButton>
              <ArrowLink href={`/aula/cursos/${courseId}`}>{t('quiz.backToCourse')}</ArrowLink>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
