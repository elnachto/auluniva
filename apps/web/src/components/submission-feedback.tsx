import type { SubmissionFeedback as Feedback } from '../lib/submission-client';
import { useLocale } from '../i18n/locale-provider';
export function SubmissionFeedback({
  value,
  nested = false,
}: {
  value: Feedback | null;
  nested?: boolean;
}) {
  const { t, locale } = useLocale();
  const Heading = nested ? 'h4' : 'h3';
  const date = value
    ? new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(new Date(value.createdAt))
    : '';
  return (
    <section className="submission-feedback">
      <Heading>{t('feedback.title')}</Heading>
      {value ? (
        <>
          <p className="submission-feedback-author">
            <time dateTime={value.createdAt}>
              {t('feedback.by', { name: value.authorName, date })}
            </time>
          </p>
          <p className="submission-body">{value.body}</p>
        </>
      ) : (
        <p className="submission-help">{t('feedback.none')}</p>
      )}
    </section>
  );
}
