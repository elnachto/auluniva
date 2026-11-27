'use client';
import { useSession } from './session-provider';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { can, type AccountSession } from '../lib/identity-client';
import {
  AcademicAccessError,
  readAcademicPage,
  saveAcademic,
  type AcademicKind,
  type AcademicRow,
  type AcademicPage,
  type AcademicReference,
} from '../lib/academics-client';
import { errorKey } from '../lib/ui-error';
import { WorkspaceTabs } from './ui/workspace-tabs';
import { AcademicReferencePicker } from './academic-reference-picker';
import { GroupMembers } from './group-members';

export function AcademicPlanner() {
  const { t } = useLocale();
  const [kind, setKind] = useState<AcademicKind>('groups');
  return (
    <div className="academic-planner">
      <WorkspaceTabs
        label={t('academic.view')}
        value={kind}
        onChange={setKind}
        items={(['groups', 'periods'] as const).map((value) => ({
          value,
          label: t(value === 'groups' ? 'academic.groups' : 'academic.periods'),
          content: <AcademicCatalog key={value} kind={value} />,
        }))}
      />
    </div>
  );
}
const blank = () => ({ name: '', code: '', startsOn: '', endsOn: '' });
function AcademicCatalog({ kind }: { kind: AcademicKind }) {
  const { session: currentSession, loading: sessionLoading } = useSession();
  const { t, locale } = useLocale();
  const [session, setSession] = useState<AccountSession | null>(null);
  const [page, setPage] = useState<AcademicPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<{ row: AcademicRow | null } | null>(null);
  const [draft, setDraft] = useState(blank);
  const [active, setActive] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [subject, setSubject] = useState<AcademicReference | null>(null);
  const [period, setPeriod] = useState<AcademicReference | null>(null);
  const [course, setCourse] = useState<AcademicReference | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const [membersGroup, setMembersGroup] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    first = useRef<HTMLInputElement>(null),
    opener = useRef('academic-add'),
    returnFocus = useRef(false);
  const manage =
    !!session && can(session, kind === 'periods' ? 'period:manage' : 'offering:manage');
  const reload = useCallback(() => {
    setPage(null);
    setLoading(true);
    setAttempt((v) => v + 1);
  }, []);
  const clearReferences = useCallback(() => {
    setSubject(null);
    setPeriod(null);
    setCourse(null);
  }, []);
  const lost = useCallback(() => {
    setSession(null);
    setPage(null);
    setEditor(null);
    setMembersGroup(null);
    setDraft(blank());
    clearReferences();
  }, [clearReferences]);
  useEffect(() => {
    if (sessionLoading) return;
    setSession(currentSession);
    const controller = new AbortController();
    setPage(null);
    setLoading(true);
    setError(null);
    void (async () => {
      const current = currentSession;
      if (controller.signal.aborted) return;
      if (!current || !can(current, kind === 'periods' ? 'period:read' : 'offering:read'))
        throw new AcademicAccessError();
      const data = await readAcademicPage(kind, after, controller.signal);
      if (!controller.signal.aborted) {
        setSession(current);
        setPage(data);
      }
    })()
      .catch((cause) => {
        if (!controller.signal.aborted) {
          lost();
          setError(errorKey(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, after, attempt, lost, currentSession, sessionLoading]);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (editor && manage) {
      if (!modal.open) modal.showModal();
      first.current?.focus();
    } else if (modal.open) modal.close();
  }, [editor, manage]);
  useEffect(() => {
    if (editor || membersGroup || loading || !page || !returnFocus.current) return;
    const target =
      document.getElementById(opener.current) ?? document.getElementById('academic-add');
    if (target) {
      target.focus();
      returnFocus.current = false;
    }
  }, [editor, membersGroup, loading, page]);
  const calendarDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(value + 'T00:00:00Z'));
  function open(button: HTMLElement, row: AcademicRow | null) {
    opener.current = button.id;
    returnFocus.current = false;
    setEditor({ row });
    setDraft({
      name: row?.name ?? '',
      code: row?.code ?? '',
      startsOn: row && 'startsOn' in row ? (row.startsOn ?? '') : '',
      endsOn: row && 'endsOn' in row ? (row.endsOn ?? '') : '',
    });
    setActive(row?.active ?? true);
    setSubject(row && 'subject' in row ? row.subject : null);
    setPeriod(row && 'period' in row ? row.period : null);
    setCourse(row && 'course' in row ? row.course : null);
    setError(null);
    setBlocked(false);
    setSaved(false);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setDraft(blank());
    clearReferences();
    setError(null);
    setBlocked(false);
    returnFocus.current = true;
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor || !manage || busy || blocked) return;
    if (kind === 'groups' && !subject) {
      setError('academic.chooseSubjectError');
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const input =
        kind === 'periods'
          ? {
              name: draft.name,
              code: draft.code,
              startsOn: draft.startsOn || null,
              endsOn: draft.endsOn || null,
            }
          : {
              name: draft.name,
              code: draft.code,
              subjectId: subject!.id,
              periodId: period?.id ?? null,
              courseId: course?.id ?? null,
            };
      await saveAcademic(kind, editor.row, input, active);
      setEditor(null);
      setDraft(blank());
      clearReferences();
      setSaved(true);
      returnFocus.current = true;
      setAfter(null);
      reload();
    } catch (cause) {
      const key = errorKey(cause);
      setError(key);
      if (['academic.conflict', 'error.unconfirmed', 'academic.inactiveReference'].includes(key))
        setBlocked(true);
      if (cause instanceof AcademicAccessError || key === 'academic.unavailable') lost();
    } finally {
      setBusy(false);
    }
  }
  const createKey = kind === 'periods' ? 'academic.addPeriod' : 'academic.addGroup';
  if (membersGroup && can(session, 'group:members:read'))
    return (
      <GroupMembers
        groupId={membersGroup}
        manage={can(session, 'group:members:manage')}
        allowEnrollment={can(session, 'group:enrollment:manage') && can(session, 'student:manage')}
        onBack={() => {
          setMembersGroup(null);
          returnFocus.current = true;
          reload();
        }}
      />
    );
  return (
    <section
      className="responsibility-panel academic-catalog workspace-records academic-records"
      aria-labelledby="academic-list-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="academic-list-title">
            {t(kind === 'periods' ? 'academic.periods' : 'academic.groups')}
          </h2>
          <p>{t(kind === 'periods' ? 'academic.periodIntro' : 'academic.groupIntro')}</p>
        </div>
        {manage && (
          <button
            id="academic-add"
            type="button"
            className="check-button"
            disabled={busy || loading}
            onClick={(e) => open(e.currentTarget, null)}
          >
            {t(createKey)}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('academic.loading')}</p>}
      {page && !page.rows.length && (
        <p className="responsibility-empty">
          {t(kind === 'periods' ? 'academic.emptyPeriods' : 'academic.emptyGroups')}
        </p>
      )}
      {page && !!page.rows.length && (
        <ul className="responsibility-list workspace-record-list academic-record-list">
          {page.rows.map((row) => (
            <li className="workspace-record-row academic-record-row" key={row.id}>
              <div className="workspace-record-name">
                <h3>
                  <bdi>{row.name}</bdi>
                </h3>
                <p>{t('subject.codeValue', { code: row.code })}</p>
                <p className="workspace-record-state">
                  {t(row.active ? 'academic.active' : 'academic.inactive')}
                </p>
              </div>
              <dl className="workspace-record-meta">
                {'subject' in row ? (
                  <>
                    <div>
                      <dt>{t('academic.subject')}</dt>
                      <dd>{row.subject.name}</dd>
                    </div>
                    <div>
                      <dt>{t('academic.periodLabel')}</dt>
                      <dd>{row.period ? row.period.name : t('academic.noPeriod')}</dd>
                    </div>
                    <div className="academic-record-course">
                      <dt>{t('academic.courseLabel')}</dt>
                      <dd>{row.course ? row.course.name : t('academic.noCourse')}</dd>
                    </div>
                  </>
                ) : (
                  <div className="academic-record-dates">
                    <dt>{t('academic.datesLabel')}</dt>
                    <dd>
                      {row.startsOn && row.endsOn
                        ? t('academic.dateRange', {
                            start: calendarDate(row.startsOn),
                            end: calendarDate(row.endsOn),
                          })
                        : t('academic.noDates')}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="workspace-record-actions academic-record-actions">
                {'subject' in row && can(session, 'group:members:read') && (
                  <button
                    id={'academic-members-' + row.id}
                    type="button"
                    className="institution-refresh academic-members-action"
                    disabled={busy || loading}
                    aria-label={t('groupMembers.openLabel', { name: row.name })}
                    onClick={(e) => {
                      opener.current = e.currentTarget.id;
                      returnFocus.current = false;
                      setMembersGroup(row.id);
                    }}
                  >
                    {t('groupMembers.title')}
                  </button>
                )}
                {'course' in row && row.course && can(session, 'course:read') && (
                  <Link
                    className="institution-refresh"
                    aria-label={t('academic.openCourseLabel', { name: row.name })}
                    href={'/administracion/cursos/' + row.course.id}
                  >
                    {t('academic.openCourse')}
                  </Link>
                )}
                {manage && (
                  <button
                    id={'academic-edit-' + row.id}
                    type="button"
                    className="institution-refresh"
                    aria-label={t('academic.editLabel', { name: row.name })}
                    disabled={busy || loading}
                    onClick={(e) => open(e.currentTarget, row)}
                  >
                    {t('subject.edit')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="workspace-record-footer">
        {page && (after || page.nextCursor) && (
          <nav className="unit-pagination" aria-label={t('academic.pages')}>
            <button
              type="button"
              className="institution-refresh"
              disabled={busy || loading || !after}
              onClick={() => setAfter(null)}
            >
              {t('organization.firstPage')}
            </button>
            <button
              type="button"
              className="institution-refresh"
              disabled={busy || loading || !page.nextCursor}
              onClick={() => setAfter(page.nextCursor)}
            >
              {t('organization.nextPage')}
            </button>
          </nav>
        )}
        {error && (
          <button
            type="button"
            className="organization-text-button"
            disabled={busy || loading}
            onClick={reload}
          >
            {t('account.refresh')}
          </button>
        )}
      </div>
      {saved && (
        <p className="institution-feedback" role="status">
          {t('academic.saved')}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      {kind === 'groups' && manage && (
        <p className="academic-guide">
          <Link href="/administracion/asignaturas">{t('academic.catalogLink')}</Link>
          <span>{t('academic.noEnrollment')}</span>
        </p>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="academic-editor-title"
        aria-describedby="academic-editor-help"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="academic-editor-title">
                {t(editor.row ? 'academic.editTitle' : createKey, { name: editor.row?.name ?? '' })}
              </h2>
              <button
                type="button"
                className="workspace-dialog-close"
                disabled={busy}
                aria-label={t('organization.close')}
                onClick={close}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p id="academic-editor-help" className="responsibility-context">
              {t(kind === 'periods' ? 'academic.periodHelp' : 'academic.groupHelp')}
            </p>
            <form className="institution-form" onSubmit={submit}>
              <div className="institution-field">
                <label htmlFor="academic-name">
                  {t(kind === 'periods' ? 'academic.periodName' : 'academic.groupName')}
                </label>
                <input
                  ref={first}
                  id="academic-name"
                  value={draft.name}
                  required
                  minLength={2}
                  maxLength={160}
                  autoComplete="off"
                  disabled={busy}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>
              <div className="institution-field">
                <label htmlFor="academic-code">{t('subject.code')}</label>
                <input
                  id="academic-code"
                  value={draft.code}
                  required
                  minLength={2}
                  maxLength={40}
                  pattern={'[a-zA-Z0-9][a-zA-Z0-9_\\-]{1,39}'}
                  autoComplete="off"
                  disabled={busy}
                  aria-describedby="academic-code-help"
                  onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                />
                <p id="academic-code-help">{t('academic.codeHelp')}</p>
              </div>
              {kind === 'periods' ? (
                <div className="academic-dates">
                  <div className="institution-field">
                    <label htmlFor="academic-start">{t('academic.start')}</label>
                    <input
                      id="academic-start"
                      type="date"
                      value={draft.startsOn}
                      required={!!draft.endsOn}
                      disabled={busy}
                      onChange={(e) => setDraft({ ...draft, startsOn: e.target.value })}
                    />
                  </div>
                  <div className="institution-field">
                    <label htmlFor="academic-end">{t('academic.end')}</label>
                    <input
                      id="academic-end"
                      type="date"
                      value={draft.endsOn}
                      min={draft.startsOn || undefined}
                      required={!!draft.startsOn}
                      disabled={busy}
                      onChange={(e) => setDraft({ ...draft, endsOn: e.target.value })}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {editor.row && 'subject' in editor.row ? (
                    <div className="academic-fixed">
                      <p>{t('academic.subjectValue', { name: editor.row.subject.name })}</p>
                      <p>
                        {editor.row.period
                          ? t('academic.periodValue', { name: editor.row.period.name })
                          : t('academic.noPeriod')}
                      </p>
                      <p>{t('academic.fixedReferences')}</p>
                    </div>
                  ) : (
                    <>
                      <AcademicReferencePicker
                        kind="subjects"
                        value={subject}
                        onChange={setSubject}
                        disabled={busy}
                        onAccessLost={lost}
                      />
                      <details className="academic-optional">
                        <summary>{t('academic.period')}</summary>
                        <AcademicReferencePicker
                          kind="periods"
                          value={period}
                          onChange={setPeriod}
                          disabled={busy}
                          onAccessLost={lost}
                        />
                      </details>
                    </>
                  )}
                  {editor.row && 'course' in editor.row && editor.row.course ? (
                    <p>{t('academic.courseValue', { name: editor.row.course.name })}</p>
                  ) : (
                    <details className="academic-optional">
                      <summary>{t('academic.course')}</summary>
                      <AcademicReferencePicker
                        kind="courses"
                        value={course}
                        onChange={setCourse}
                        disabled={busy}
                        onAccessLost={lost}
                      />
                      <p>{t('academic.courseHelp')}</p>
                      <Link href="/administracion/cursos">{t('academic.coursesLink')}</Link>
                    </details>
                  )}
                </>
              )}
              {editor.row && (
                <div className="institution-field">
                  <label className="workspace-check">
                    <input
                      type="checkbox"
                      checked={active}
                      disabled={busy}
                      onChange={(e) => setActive(e.target.checked)}
                    />
                    <span>{t('academic.available')}</span>
                  </label>
                  <p>
                    {t(
                      kind === 'periods' ? 'academic.periodActiveHelp' : 'academic.groupActiveHelp',
                    )}
                  </p>
                </div>
              )}
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button type="submit" className="check-button" disabled={busy || blocked}>
                  {t(busy ? 'account.wait' : 'academic.save')}
                </button>
                <button
                  type="button"
                  className="institution-refresh"
                  disabled={busy}
                  onClick={close}
                >
                  {t('organization.cancel')}
                </button>
              </div>
            </form>
          </>
        )}
      </dialog>
    </section>
  );
}
