'use client';

import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { SubmissionGrade as Grade } from '../lib/submission-client';

export function SubmissionGrade({
  value,
  nested = false,
}: {
  value: Grade | null;
  nested?: boolean;
}) {
  const { t, locale } = useLocale();
  const Heading = nested ? 'h4' : 'h3';
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return (
    <section>
      <Heading>{t('grade.title')}</Heading>
      {value ? (
        <>
          <p>
            <strong>
              {t('grade.value', {
                score: number.format(value.scoreUnits / 100),
                max: number.format(100),
              })}
            </strong>
          </p>
          <p>
            <time dateTime={value.publishedAt}>
              {t('grade.publishedAt', { date: date.format(new Date(value.publishedAt)) })}
            </time>
          </p>
        </>
      ) : (
        <p>{t('grade.ungraded')}</p>
      )}
    </section>
  );
}

export function GradeEditor({
  value,
  disabled,
  field,
  onPublish,
  onCancel,
}: {
  value: Grade | null;
  disabled: boolean;
  field: RefObject<HTMLInputElement | null>;
  onPublish: (scoreUnits: number, reason: string | null) => void;
  onCancel: () => void;
}) {
  const { t, locale } = useLocale();
  const id = useId();
  const [score, setScore] = useState(() =>
    value
      ? new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value.scoreUnits / 100)
      : '',
  );
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState(false);
  const reasonField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.focus();
  }, [field]);

  return (
    <form
      className="institution-form"
      onSubmit={(event) => {
        event.preventDefault();
        const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(score.trim());
        const units = match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : -1;
        if (units < 0 || units > 10000) {
          setInvalid(true);
          field.current?.focus();
          return;
        }
        if (value && !reason.trim()) {
          reasonField.current?.focus();
          return;
        }
        onPublish(units, value ? reason.trim() : null);
      }}
    >
      <fieldset disabled={disabled}>
        <div className="institution-field">
          <label htmlFor={id + '-score'}>{t('grade.score')}</label>
          <input
            id={id + '-score'}
            ref={field}
            inputMode="decimal"
            required
            maxLength={6}
            value={score}
            aria-invalid={invalid || undefined}
            aria-describedby={id + '-score-help'}
            onChange={(event) => {
              setScore(event.target.value);
              setInvalid(false);
            }}
          />
          <p id={id + '-score-help'}>{t('grade.scoreHelp')}</p>
          {invalid && (
            <p role="alert" className="status-message">
              {t('grade.invalid')}
            </p>
          )}
        </div>
        {value && (
          <div className="institution-field">
            <label htmlFor={id + '-reason'}>{t('grade.reason')}</label>
            <input
              id={id + '-reason'}
              ref={reasonField}
              required
              pattern=".*\S.*"
              maxLength={500}
              value={reason}
              aria-describedby={id + '-reason-help'}
              onChange={(event) => setReason(event.target.value)}
            />
            <p id={id + '-reason-help'}>{t('grade.reasonHelp')}</p>
          </div>
        )}
        <div className="unit-form-actions">
          <button type="submit" className="check-button">
            {t(value ? 'grade.saveCorrection' : 'grade.publish')}
          </button>
          <button type="button" className="institution-refresh" onClick={onCancel}>
            {t('organization.cancel')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
