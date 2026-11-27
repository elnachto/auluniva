'use client';

import { useId, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { formatDateTime } from '../lib/format-date';
import type { ReviewFilter, ReviewRoster, ReviewState } from '../lib/submission-roster-client';
import type { MessageKey } from '../i18n/catalog';

export const reviewStateKeys: Record<ReviewState, MessageKey> = {
  submitted: 'aula.review.submitted',
  late: 'aula.review.late',
  missing: 'aula.review.missing',
  graded: 'aula.review.graded',
};

export function SubmissionReviewTable({
  page,
  selected,
  busy,
  onSelect,
  onSearch,
}: {
  page: ReviewRoster | null;
  selected: string | null;
  busy: boolean;
  onSelect: (accountId: string) => void;
  onSearch: (query: string, state: ReviewFilter) => void;
}) {
  const { t, locale } = useLocale();
  const id = useId();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ReviewFilter>('');
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return (
    <div>
      <form
        className="submission-review-search"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(query, filter);
        }}
      >
        <div>
          <label htmlFor={id + '-search'}>{t('aula.review.search')}</label>
          <input
            id={id + '-search'}
            type="search"
            maxLength={100}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor={id + '-state'}>{t('aula.review.filter')}</label>
          <select
            id={id + '-state'}
            value={filter}
            onChange={(event) => setFilter(event.target.value as ReviewFilter)}
          >
            <option value="">{t('aula.review.all')}</option>
            {(['submitted', 'late', 'missing', 'graded'] as const).map((state) => (
              <option key={state} value={state}>
                {t(reviewStateKeys[state])}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="institution-refresh" disabled={busy}>
          {t('aula.review.apply')}
        </button>
      </form>
      {page && (
        <div className="submission-review-table-wrap">
          <table className="submission-review-table">
            <caption>{t('aula.review.count', { count: number.format(page.total) })}</caption>
            <thead>
              <tr>
                <th scope="col">{t('aula.review.student')}</th>
                <th scope="col">{t('aula.review.state')}</th>
                <th scope="col">{t('aula.review.received')}</th>
                <th scope="col">{t('grade.title')}</th>
              </tr>
            </thead>
            <tbody>
              {page.students.map((row) => (
                <tr key={row.accountId} data-selected={row.accountId === selected}>
                  <th scope="row">
                    <button
                      className="institution-refresh"
                      type="button"
                      aria-pressed={row.accountId === selected}
                      disabled={busy}
                      onClick={() => onSelect(row.accountId)}
                    >
                      {row.studentName}
                    </button>
                  </th>
                  <td>{t(reviewStateKeys[row.state])}</td>
                  <td className="submission-review-date">
                    {row.submittedAt ? (
                      <time dateTime={row.submittedAt}>
                        {formatDateTime(row.submittedAt, locale)}
                      </time>
                    ) : (
                      <span aria-label={t('aula.review.noSubmission')}>—</span>
                    )}
                  </td>
                  <td className="submission-review-grade">
                    {row.grade ? (
                      t('grade.value', {
                        score: number.format(row.grade.scoreUnits / 100),
                        max: number.format(100),
                      })
                    ) : (
                      <span aria-label={t('grade.ungraded')}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {page && !page.students.length && <p>{t('aula.review.noMatches')}</p>}
    </div>
  );
}
