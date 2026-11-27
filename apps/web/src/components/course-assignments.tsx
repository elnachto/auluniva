'use client';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  readAssignments,
  saveAssignment,
  type CourseAssignment,
  type AssignmentPage,
  type AssignmentState,
  type AssignmentUnit,
} from '../lib/assignment-client';
import { calendarDay } from '@auluniva/scheduling';
import {
  AssignmentScheduleFields,
  ScheduleSummary,
  ReceptionLabel,
  createScheduleDraft,
  resolveScheduleDraft,
} from './assignment-schedule';
import { formatAssignmentDate } from '../lib/assignment-date';
import { useLocale } from '../i18n/locale-provider';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';
import { ChoiceField } from './ui/choice-field';
import { AssignmentResponses } from './assignment-responses';
import { AssignmentUnitPicker } from './assignment-unit-picker';
const emptyDraft = {
  timing: createScheduleDraft(null),
  title: '',
  instructions: '',
  dueDate: '',
  acceptingResponses: true,
  state: 'draft' as AssignmentState,
  unit: null as AssignmentUnit | null,
};
const stateKeys: Record<AssignmentState, MessageKey> = {
  draft: 'assignment.draft',
  published: 'assignment.published',
  archived: 'assignment.archived',
};
export function CourseAssignments({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  title,
  unit,
  canWrite = false,
  mayReview = false,
  mayFeedback = false,
  mayGrade = false,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  title?: string;
  unit?: AssignmentUnit;
  canWrite?: boolean;
  mayReview?: boolean;
  mayFeedback?: boolean;
  mayGrade?: boolean;
}) {
  const { t, locale } = useLocale();
  const prefix = useId();
  const id = (key: string) => prefix + '-' + key;
  const [page, setPage] = useState<AssignmentPage | null>(null),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [blocked, setBlocked] = useState(false),
    [saved, setSaved] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: CourseAssignment | null } | null>(null),
    [draft, setDraft] = useState(emptyDraft);
  const dialog = useRef<HTMLDialogElement>(null),
    first = useRef<HTMLInputElement>(null),
    opener = useRef(id('assignment-add')),
    restore = useRef(false);
  const managing = mayManage && !publishedOnly;
  const Heading = unit ? 'h4' : 'h2';
  const ItemHeading = unit ? 'h5' : 'h3';
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readAssignments(courseId, after, publishedOnly, abort.signal, unit?.id)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorKey(e));
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [courseId, after, publishedOnly, attempt, unit?.id]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      first.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById(id('assignment-add'))
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: CourseAssignment | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setDraft(
      row
        ? {
            timing: createScheduleDraft(row.schedule),
            title: row.title,
            instructions: row.instructions,
            dueDate: row.dueDate ?? '',
            acceptingResponses: row.acceptingResponses,
            state: row.state,
            unit: row.unit,
          }
        : {
            ...emptyDraft,
            timing: createScheduleDraft(null, Intl.DateTimeFormat().resolvedOptions().timeZone),
            unit: unit ?? null,
          },
    );
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    if (blocked) {
      refresh();
      return;
    }
    setEditor(null);
    setDraft(emptyDraft);
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  function refresh() {
    setBlocked(false);
    setError(null);
    setPage(null);
    setLoading(true);
    setEditor(null);
    setDraft(emptyDraft);
    setAfter(null);
    setAttempt((v) => v + 1);
    restore.current = true;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editor || busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      const resolved = resolveScheduleDraft(draft.timing);
      if (resolved.error) {
        setError(resolved.error);
        return;
      }
      const { unit: selectedUnit, timing, ...fields } = draft;
      await saveAssignment(courseId, editor.row, {
        ...fields,
        schedule: resolved.schedule,
        dueDate: resolved.schedule
          ? calendarDay(resolved.schedule.dueAt, resolved.schedule.timeZone)
          : fields.dueDate,
        unitId: selectedUnit?.id ?? null,
      });
      setSaved(true);
      refresh();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['assignment.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'assignment.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      id={id('course-assignments')}
      className="responsibility-panel course-assignments"
      aria-labelledby={id('assignment-title')}
      aria-busy={loading || busy}
    >
      <div className="responsibility-heading">
        <div>
          <Heading id={id('assignment-title')}>{title ?? t('assignment.title')}</Heading>
          <p>{t('assignment.help')}</p>
        </div>
        {managing && (
          <button
            id={id('assignment-add')}
            className="check-button"
            type="button"
            disabled={loading || busy || blocked || !page}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('assignment.new')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.assignments.length && (
        <p className="responsibility-empty">
          {t(managing ? 'assignment.emptyManage' : 'assignment.empty')}
        </p>
      )}
      {page && !!page.assignments.length && (
        <ul className="responsibility-list course-message-list">
          {page.assignments.map((a) => (
            <li key={a.id}>
              <article className="course-message" aria-labelledby={id('assignment-' + a.id)}>
                <div className="course-message-meta">
                  {managing && (
                    <span className="responsibility-state">{t(stateKeys[a.state])}</span>
                  )}
                  {a.unit && <span>{t('assignment.inUnit', { unit: a.unit.title })}</span>}
                  <ReceptionLabel assignment={a} />
                  {!a.schedule && (
                    <span>
                      {a.dueDate
                        ? t('assignment.dueValue', {
                            date: formatAssignmentDate(locale, a.dueDate),
                          })
                        : t('assignment.noDue')}
                    </span>
                  )}
                </div>
                {managing && a.unit && a.unit.state !== 'published' && (
                  <p className="teacher-note">{t('assignment.unitHidden')}</p>
                )}
                <ItemHeading id={id('assignment-' + a.id)}>{a.title}</ItemHeading>
                <p className="course-message-body">{a.instructions}</p>
                <ScheduleSummary value={a.schedule} />
              </article>
              {(canWrite || (mayReview && !publishedOnly)) && (
                <AssignmentResponses
                  courseId={courseId}
                  assignment={a}
                  canWrite={canWrite}
                  canReview={mayReview && !publishedOnly}
                  canFeedback={mayFeedback && !publishedOnly}
                  canGrade={mayGrade && !publishedOnly}
                  onAccessLost={onAccessLost}
                />
              )}{' '}
              {managing && (
                <div className="responsibility-actions">
                  <button
                    id={id('assignment-edit-' + a.id)}
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked}
                    aria-label={t('assignment.editLabel', { title: a.title })}
                    onClick={(e) => open(e.currentTarget, a)}
                  >
                    {t('assignment.editAction')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('assignment.pages')}>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !after}
            onClick={() => {
              setAfter(null);
              setSaved(false);
            }}
          >
            {t('organization.firstPage')}
          </button>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !page.nextCursor}
            onClick={() => {
              setAfter(page.nextCursor);
              setSaved(false);
            }}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
      {saved && (
        <p className="institution-feedback" role="status">
          {t('assignment.saved')}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      <button
        className="organization-text-button"
        type="button"
        disabled={busy || loading}
        onClick={() => {
          setAttempt((v) => v + 1);
          setSaved(false);
        }}
      >
        {t('account.refresh')}
      </button>
      {page && !!page.assignments.length && (
        <p className="teacher-note">{t('assignment.readingStage')}</p>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby={id('assignment-editor')}
        aria-describedby={id('assignment-editor-help')}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id={id('assignment-editor')}>
                {t(editor.row ? 'assignment.edit' : 'assignment.new')}
              </h2>
              <button
                className="workspace-dialog-close"
                type="button"
                disabled={busy}
                aria-label={t('organization.close')}
                onClick={close}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p id={id('assignment-editor-help')} className="responsibility-context">
              {t('assignment.shared')}
            </p>
            <form className="institution-form" onSubmit={submit}>
              <div className="institution-field">
                <label htmlFor={id('assignment-name')}>{t('assignment.subject')}</label>
                <input
                  ref={first}
                  id={id('assignment-name')}
                  required
                  minLength={2}
                  maxLength={160}
                  value={draft.title}
                  disabled={busy}
                  onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))}
                />
              </div>
              <div className="institution-field">
                <label htmlFor={id('assignment-instructions')}>
                  {t('assignment.instructions')}
                </label>
                <textarea
                  id={id('assignment-instructions')}
                  rows={6}
                  required
                  maxLength={8000}
                  value={draft.instructions}
                  disabled={busy}
                  onChange={(e) => setDraft((v) => ({ ...v, instructions: e.target.value }))}
                />
              </div>
              {!draft.timing.enabled && (
                <>
                  <div className="institution-field">
                    <label htmlFor={id('assignment-due')}>{t('assignment.due')}</label>
                    <input
                      id={id('assignment-due')}
                      type="date"
                      min="0001-01-01"
                      max="9999-12-31"
                      value={draft.dueDate}
                      disabled={busy}
                      aria-describedby={id('assignment-due-help')}
                      onChange={(e) => setDraft((v) => ({ ...v, dueDate: e.target.value }))}
                    />
                    <p className="field-help" id={id('assignment-due-help')}>
                      {t('assignment.dateHelp')}
                    </p>
                  </div>
                </>
              )}
              <AssignmentScheduleFields
                value={draft.timing}
                disabled={busy || blocked}
                id={id('schedule')}
                onChange={(timing) => setDraft((v) => ({ ...v, timing }))}
              />
              <fieldset className="workspace-checks" disabled={busy || blocked}>
                <legend>{t('assignment.reception')}</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={draft.acceptingResponses}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, acceptingResponses: e.target.checked }))
                    }
                  />
                  <span>{t('assignment.acceptResponses')}</span>
                </label>
                <p className="teacher-note">{t('assignment.receptionHelp')}</p>
              </fieldset>
              <AssignmentUnitPicker
                courseId={courseId}
                value={draft.unit}
                disabled={busy || blocked}
                onChange={(unit) => setDraft((v) => ({ ...v, unit }))}
              />
              <ChoiceField<AssignmentState>
                label={t('assignment.state')}
                value={draft.state}
                options={[
                  { value: 'draft', label: t('assignment.draft') },
                  { value: 'published', label: t('assignment.published') },
                  ...(editor.row
                    ? [{ value: 'archived' as const, label: t('assignment.archived') }]
                    : []),
                ]}
                disabled={busy}
                onChange={(state) => setDraft((v) => ({ ...v, state }))}
              />
              <p className="teacher-note">{t('assignment.stateHelp')}</p>
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button className="check-button" type="submit" disabled={busy || blocked}>
                  {t(
                    busy
                      ? 'account.wait'
                      : draft.state === 'published'
                        ? 'assignment.publish'
                        : draft.state === 'archived'
                          ? 'assignment.archive'
                          : 'assignment.saveDraft',
                  )}
                </button>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  onClick={close}
                >
                  {t('organization.cancel')}
                </button>
                {blocked && (
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy}
                    onClick={refresh}
                  >
                    {t('account.refresh')}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </dialog>
    </section>
  );
}
