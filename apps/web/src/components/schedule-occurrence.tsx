'use client';

import { localCandidates } from '@auluniva/scheduling';
import { useLocale } from '../i18n/locale-provider';
import { formatCourseTimestamp } from '../lib/course-timestamp';
import { ChoiceField } from './ui/choice-field';

export function ScheduleOccurrence({
  input,
  zone,
  value,
  disabled,
  onChange,
}: {
  input: string;
  zone: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const { t, locale } = useLocale();
  const candidates = localCandidates(input, zone);
  if (!input) return null;
  if (!candidates.length)
    return (
      <p className="status-message" role="alert">
        {t('schedule.gap')}
      </p>
    );
  if (candidates.length === 1) return null;
  return (
    <ChoiceField
      label={t('schedule.chooseOccurrence')}
      value={value}
      disabled={disabled}
      options={candidates.map((instant, index) => ({
        value: instant,
        label: t('aula.deadline.occurrence', {
          number: new Intl.NumberFormat(locale).format(index + 1),
          date: formatCourseTimestamp(locale, instant, 'UTC'),
        }),
      }))}
      onChange={onChange}
    />
  );
}
