'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  readReviewRoster,
  type ReviewRoster,
  type ReviewFilter,
} from '../lib/submission-roster-client';
import type { SubmissionGrade } from '../lib/submission-client';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';

export function useReviewRoster(course: string, assignment: string) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ReviewFilter>('');
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<ReviewRoster | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<MessageKey | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError(null);
    void readReviewRoster(course, assignment, { q: query, state: filter, after }, abort.signal)
      .then((value) => {
        if (!abort.signal.aborted) {
          setPage(value);
          setSelected((current) =>
            value.students.some((row) => row.accountId === current)
              ? current
              : (value.students.find((row) => row.submissionId)?.accountId ??
                value.students[0]?.accountId ??
                null),
          );
        }
      })
      .catch((cause) => {
        if (!abort.signal.aborted) {
          setError(errorKey(cause));
          setPage(null);
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [course, assignment, query, filter, after, attempt]);
  const gradeSaved = useCallback((submissionId: string, grade: SubmissionGrade) => {
    setPage((current) =>
      current
        ? {
            ...current,
            students: current.students.map((row) =>
              row.submissionId === submissionId ? { ...row, state: 'graded', grade } : row,
            ),
          }
        : current,
    );
  }, []);
  return {
    query,
    filter,
    after,
    page,
    loading,
    error,
    selected,
    setSelected,
    gradeSaved,
    search: (value: string, state: ReviewFilter) => {
      setQuery(value);
      setFilter(state);
      setAfter(null);
    },
    changePage: setAfter,
    reload: () => setAttempt((value) => value + 1),
    current: page?.students.find((row) => row.accountId === selected) ?? null,
  };
}
