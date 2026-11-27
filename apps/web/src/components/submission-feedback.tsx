import { useLocale } from '../i18n/locale-provider';
import { formatCourseTimestamp } from '../lib/course-timestamp';
import type { SubmissionFeedback as Feedback } from '../lib/submission-client';
export function SubmissionFeedback({
  value,
  nested = false,
}: {
  value: Feedback | null;
  nested?: boolean;
}) {
  const { t, locale } = useLocale();
  const Heading = nested ? 'h4' : 'h3';
  const date = value ? formatCourseTimestamp(locale, value.createdAt) : '';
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
