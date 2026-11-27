'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  readUnits,
  saveUnit,
  moveUnit,
  type CourseUnit,
  type UnitPage,
} from '../lib/course-structure-client';
type UnitState = CourseUnit['state'];
import { useLocale } from '../i18n/locale-provider';
import { errorKey } from '../lib/ui-error';
import type { MessageKey } from '../i18n/catalog';
import { ChoiceField } from './ui/choice-field';
import { CourseAssignments } from './course-assignments';
const emptyDraft = { title: '', content: '', state: 'draft' as UnitState };
const stateKeys: Record<UnitState, MessageKey> = {
  draft: 'assignment.draft',
  published: 'assignment.published',
  archived: 'assignment.archived',
};
export function CourseUnits({
  courseId,
  mayManage,
  publishedOnly,
  onAccessLost,
  view,
  title,
  mayManageAssignments,
  canWrite = false,
  mayReview = false,
  mayFeedback = false,
  mayGrade = false,
}: {
  courseId: string;
  mayManage: boolean;
  publishedOnly: boolean;
  onAccessLost: () => void;
  view: 'list' | 'cards';
  title: string;
  mayManageAssignments: boolean;
  canWrite?: boolean;
  mayReview?: boolean;
  mayFeedback?: boolean;
  mayGrade?: boolean;
}) {
  const { t } = useLocale();
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [page, setPage] = useState<UnitPage | null>(null),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [blocked, setBlocked] = useState(false),
    [saved, setSaved] = useState(false),
    [error, setError] = useState<MessageKey | null>(null);
  const [editor, setEditor] = useState<{ row: CourseUnit | null } | null>(null),
    [draft, setDraft] = useState(emptyDraft);
  const dialog = useRef<HTMLDialogElement>(null),
    first = useRef<HTMLInputElement>(null),
    opener = useRef('learning-unit-add'),
    restore = useRef(false);
  const managing = mayManage && !publishedOnly;
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void readUnits(courseId, after, publishedOnly, abort.signal)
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
  }, [courseId, after, publishedOnly, attempt]);
  useEffect(() => {
    if (editor) {
      dialog.current?.showModal();
      first.current?.focus();
    } else dialog.current?.close();
  }, [editor]);
  useEffect(() => {
    if (!editor && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ?? document.getElementById('learning-unit-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, loading, page]);
  function open(button: HTMLElement, row: CourseUnit | null) {
    opener.current = button.id;
    restore.current = false;
    setEditor({ row });
    setDraft(row ? { title: row.title, content: row.content, state: row.state } : emptyDraft);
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
    setSelectedUnit(null);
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
      await saveUnit(courseId, editor.row, draft);
      setSaved(true);
      refresh();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['structure.conflict', 'error.unconfirmed'].includes(key)) setBlocked(true);
      if (['error.access', 'structure.unavailable'].includes(key)) {
        setEditor(null);
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  async function move(row: CourseUnit, direction: 'up' | 'down') {
    if (busy || blocked) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    opener.current = 'learning-unit-edit-' + row.id;
    try {
      await moveUnit(courseId, row, direction);
      setSaved(true);
      refresh();
    } catch (e) {
      const k = errorKey(e);
      setError(k);
      if (['structure.conflict', 'error.unconfirmed'].includes(k)) setBlocked(true);
      if (['error.access', 'structure.unavailable'].includes(k)) {
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      id="course-learning-units"
      className="responsibility-panel course-learning-units"
      aria-labelledby="learning-unit-title"
      aria-busy={loading || busy}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="learning-unit-title">{title}</h2>
          <p>{t(publishedOnly ? 'classroom.unitIntro' : 'learningUnit.help')}</p>
        </div>
        {managing && (
          <button
            id="learning-unit-add"
            className="check-button"
            type="button"
            disabled={loading || busy || blocked || !page}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t('learningUnit.new')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('account.loading')}</p>}
      {page && !page.units.length && (
        <p className="responsibility-empty">
          {t(managing ? 'learningUnit.emptyManage' : 'learningUnit.empty')}
        </p>
      )}
      {page && !!page.units.length && (
        <ul
          className="responsibility-list course-message-list course-unit-list"
          data-view={view}
          data-open={!!selectedUnit}
        >
          {page.units.map((a) => (
            <li key={a.id} data-expanded={selectedUnit === a.id}>
              <article className="course-message" aria-labelledby={'learning-unit-' + a.id}>
                {managing && (
                  <div className="course-message-meta">
                    <span className="responsibility-state">{t(stateKeys[a.state])}</span>
                  </div>
                )}
                <h3 id={'learning-unit-' + a.id}>{a.title}</h3>
                <p className="course-message-body">{a.content}</p>
              </article>
              <button
                className="institution-refresh"
                type="button"
                disabled={busy || blocked}
                aria-expanded={selectedUnit === a.id}
                aria-controls={'learning-unit-tasks-' + a.id}
                aria-label={t('learningUnit.tasksLabel', { title: a.title })}
                onClick={() => setSelectedUnit((v) => (v === a.id ? null : a.id))}
              >
                {t(selectedUnit === a.id ? 'learningUnit.closeTasks' : 'learningUnit.tasks')}
              </button>
              {managing && (
                <div className="responsibility-actions">
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked || !a.canMoveUp}
                    aria-label={t('structure.upLabel', { name: a.title })}
                    onClick={() => void move(a, 'up')}
                  >
                    {t('structure.up')}
                  </button>
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked || !a.canMoveDown}
                    aria-label={t('structure.downLabel', { name: a.title })}
                    onClick={() => void move(a, 'down')}
                  >
                    {t('structure.down')}
                  </button>
                  <button
                    id={'learning-unit-edit-' + a.id}
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked}
                    aria-label={t('learningUnit.editLabel', { title: a.title })}
                    onClick={(e) => open(e.currentTarget, a)}
                  >
                    {t('assignment.editAction')}
                  </button>
                </div>
              )}
              <div id={'learning-unit-tasks-' + a.id} className="course-unit-tasks">
                {selectedUnit === a.id && (
                  <CourseAssignments
                    mayGrade={mayGrade}
                    mayFeedback={mayFeedback}
                    canWrite={canWrite}
                    mayReview={mayReview}
                    key={a.id}
                    courseId={courseId}
                    unit={a}
                    title={t('learningUnit.tasksTitle', { title: a.title })}
                    mayManage={mayManageAssignments}
                    publishedOnly={publishedOnly}
                    onAccessLost={onAccessLost}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('learningUnit.pages')}>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || !after}
            onClick={() => {
              setSelectedUnit(null);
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
              setSelectedUnit(null);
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
          {t('learningUnit.saved')}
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
          setSelectedUnit(null);
          setBlocked(false);
          setAttempt((v) => v + 1);
          setSaved(false);
        }}
      >
        {t('account.refresh')}
      </button>
      {page && !!page.units.length && <p className="teacher-note">{t('learningUnit.scope')}</p>}
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="learning-unit-editor"
        aria-describedby="learning-unit-editor-help"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="learning-unit-editor">
                {t(editor.row ? 'learningUnit.edit' : 'learningUnit.new')}
              </h2>
              <button
                className="workspace-dialog-close"
                type="button"
                disabled={busy || blocked}
                aria-label={t('organization.close')}
                onClick={close}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p id="learning-unit-editor-help" className="responsibility-context">
              {t('learningUnit.shared')}
            </p>
            <form className="institution-form" onSubmit={submit}>
              <div className="institution-field">
                <label htmlFor="learning-unit-name">{t('learningUnit.name')}</label>
                <input
                  ref={first}
                  id="learning-unit-name"
                  required
                  minLength={2}
                  maxLength={160}
                  value={draft.title}
                  disabled={busy}
                  onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))}
                />
              </div>
              <div className="institution-field">
                <label htmlFor="learning-unit-content">{t('learningUnit.content')}</label>
                <textarea
                  id="learning-unit-content"
                  rows={6}
                  required
                  maxLength={8000}
                  value={draft.content}
                  disabled={busy}
                  onChange={(e) => setDraft((v) => ({ ...v, content: e.target.value }))}
                />
              </div>
              <ChoiceField<UnitState>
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
              <p className="teacher-note">{t('learningUnit.stateHelp')}</p>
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
