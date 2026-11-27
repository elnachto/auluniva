'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import {
  readGroupMembers,
  saveGroupMember,
  confirmGroupEnrollment,
  type CourseAccess,
  type GroupMember,
  type GroupMembersPage,
  type GroupEnrollmentReview,
} from '../lib/group-members-client';
import { errorKey } from '../lib/ui-error';
import { StudentAccountPicker } from './student-account-picker';
const accessCopy: Record<CourseAccess, MessageKey> = {
  available: 'groupMembers.short.available',
  'no-course': 'groupMembers.short.noCourse',
  'not-enrolled': 'groupMembers.short.notEnrolled',
  'account-inactive': 'groupMembers.short.accountInactive',
  'activation-pending': 'groupMembers.short.activationPending',
  'enrollment-inactive': 'groupMembers.short.enrollmentInactive',
};
function MemberIdentity({ name, email }: { name: string; email: string }) {
  return (
    <div>
      <h3>
        <bdi>{name}</bdi>
      </h3>
      <p>
        <bdi>{email}</bdi>
      </p>
    </div>
  );
}
export function GroupMembers({
  groupId,
  manage,
  allowEnrollment,
  onBack,
}: {
  groupId: string;
  manage: boolean;
  allowEnrollment: boolean;
  onBack: () => void;
}) {
  const { t, locale } = useLocale();
  const [page, setPage] = useState<GroupMembersPage | null>(null),
    [after, setAfter] = useState<string | null>(null),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<MessageKey | null>(null),
    [saved, setSaved] = useState<MessageKey | null>(null);
  const [enrollmentReview, setEnrollmentReview] = useState<GroupEnrollmentReview | null>(null);
  const [editor, setEditor] = useState<{ row: GroupMember | null } | null>(null),
    [accountId, setAccountId] = useState(''),
    [active, setActive] = useState(true),
    [blocked, setBlocked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    opener = useRef('group-member-add'),
    fallback = useRef('group-member-add'),
    restore = useRef(false);
  const reload = useCallback(() => setAttempt((v) => v + 1), []);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    setPage(null);
    setLoading(true);
    setError(null);
    void readGroupMembers(groupId, after, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setPage(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) {
          setError(errorKey(e));
          setEditor(null);
          setEnrollmentReview(null);
          setAccountId('');
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [groupId, after, attempt]);
  useEffect(() => {
    const refresh = () => {
      if (!busy && !editor && !enrollmentReview && document.visibilityState === 'visible') reload();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [busy, editor, enrollmentReview, reload]);
  useEffect(() => {
    if (editor || enrollmentReview) {
      if (!dialog.current?.open) dialog.current?.showModal();
      dialog.current?.focus();
    } else dialog.current?.close();
  }, [editor, enrollmentReview]);
  useEffect(() => {
    if (!editor && !enrollmentReview && !loading && page && restore.current) {
      (
        document.getElementById(opener.current) ??
        document.getElementById(fallback.current) ??
        document.getElementById('group-member-add')
      )?.focus();
      restore.current = false;
    }
  }, [editor, enrollmentReview, loading, page]);
  function open(button: HTMLElement, row: GroupMember | null) {
    opener.current = button.id;
    fallback.current = 'group-member-add';
    restore.current = false;
    setEnrollmentReview(null);
    setEditor({ row });
    setAccountId(row?.accountId ?? '');
    setActive(row?.active ?? true);
    setError(null);
    setBlocked(false);
    setSaved(null);
  }
  function openEnrollment(button: HTMLElement, row: GroupMember) {
    if (!page?.group.course || !allowEnrollment) return;
    opener.current = button.id;
    fallback.current = 'group-member-edit-' + row.id;
    restore.current = false;
    setEditor(null);
    setEnrollmentReview({
      row,
      groupVersion: page.group.version,
      course: { ...page.group.course },
    });
    setError(null);
    setBlocked(false);
    setSaved(null);
  }
  function close() {
    if (busy) return;
    setEditor(null);
    setEnrollmentReview(null);
    setAccountId('');
    setError(null);
    setBlocked(false);
    restore.current = true;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!editor || !manage || busy || blocked || !accountId) return;
    setBusy(true);
    setError(null);
    try {
      await saveGroupMember(groupId, accountId, editor.row, active);
      setEditor(null);
      setAccountId('');
      setSaved('groupMembers.saved');
      restore.current = true;
      setPage(null);
      setLoading(true);
      setAfter(null);
      reload();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['groupMembers.conflict', 'groupMembers.duplicate', 'error.unconfirmed'].includes(key))
        setBlocked(true);
      if (['error.access', 'academic.unavailable'].includes(key)) {
        setEditor(null);
        setAccountId('');
        setPage(null);
      }
    } finally {
      setBusy(false);
    }
  }
  async function submitEnrollment(e: FormEvent) {
    e.preventDefault();
    if (!enrollmentReview || !allowEnrollment || busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      await confirmGroupEnrollment(groupId, enrollmentReview);
      setEnrollmentReview(null);
      setSaved('groupEnrollment.saved');
      restore.current = true;
      setPage(null);
      setLoading(true);
      reload();
    } catch (e) {
      const key = errorKey(e);
      setError(key);
      if (['groupEnrollment.conflict', 'groupMembers.duplicate', 'error.unconfirmed'].includes(key))
        setBlocked(true);
      if (['error.access', 'academic.unavailable'].includes(key)) {
        setEnrollmentReview(null);
        setPage(null);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="responsibility-panel academic-catalog workspace-records group-members"
      aria-labelledby="group-members-title"
      aria-busy={busy || loading}
    >
      <div className="member-topline">
        <button className="organization-text-button" type="button" disabled={busy} onClick={onBack}>
          {t('groupMembers.back')}
        </button>
        {page && (
          <span className="member-group-name">
            {t('groupMembers.context', { name: page.group.name, code: page.group.code })}
          </span>
        )}
      </div>
      <div className="member-heading">
        <div>
          <h1 ref={heading} tabIndex={-1} id="group-members-title">
            {t('groupMembers.title')}
          </h1>
          <p>{t('groupMembers.intro')}</p>
        </div>
        {manage && (
          <button
            id="group-member-add"
            type="button"
            className="check-button member-add"
            disabled={loading || busy || !page?.group.active}
            onClick={(e) => open(e.currentTarget, null)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {t('groupMembers.add')}
          </button>
        )}
      </div>
      {page && (
        <>
          <div className="member-course-context" data-linked={!!page.group.course}>
            <div>
              {page.group.course ? (
                <>
                  <h2>{page.group.course.name}</h2>
                  <p>{t('groupMembers.courseHelp')}</p>
                </>
              ) : (
                <p>{t('groupMembers.noCourse')}</p>
              )}
            </div>
            {page.group.course && (
              <Link
                className="institution-refresh"
                href={'/administracion/cursos/' + page.group.course.id}
              >
                {t('groupMembers.courseAction')}
              </Link>
            )}
          </div>
          {!page.group.active && (
            <p className="member-group-notice">{t('groupMembers.inactiveGroup')}</p>
          )}
        </>
      )}
      <div className="member-list-tools">
        <div>
          <h2>{t('groupMembers.peopleTitle')}</h2>
          {page && (
            <p>
              {t('groupMembers.pageCount', {
                count: new Intl.NumberFormat(locale).format(page.members.length),
              })}
            </p>
          )}
        </div>
        {error && (
          <button
            type="button"
            className="organization-text-button"
            disabled={loading || busy}
            onClick={reload}
          >
            {t('account.refresh')}
          </button>
        )}
      </div>
      {loading && <p role="status">{t('academic.loading')}</p>}
      {page && !page.members.length && (
        <div className="member-empty">
          <h3>{t('groupMembers.emptyTitle')}</h3>
          <p>{t('groupMembers.empty')}</p>
        </div>
      )}
      {page && !!page.members.length && (
        <ul className="responsibility-list workspace-record-list member-roster">
          {page.members.map((m) => (
            <li className="workspace-record-row member-row" key={m.id} data-withdrawn={!m.active}>
              <div className="member-person">
                <MemberIdentity name={m.name} email={m.email} />
              </div>
              <dl className="member-statuses">
                <div>
                  <dt>{t('groupMembers.membershipLabel')}</dt>
                  <dd>
                    <span className="member-membership" data-active={m.active}>
                      {t(m.active ? 'groupMembers.short.active' : 'groupMembers.short.inactive')}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>{t('groupMembers.accessLabel')}</dt>
                  <dd className="member-access" data-available={m.courseAccess === 'available'}>
                    <span>
                      {t(
                        m.courseAccess === 'activation-pending' && m.enrollment?.active
                          ? 'groupEnrollment.pendingAccess'
                          : accessCopy[m.courseAccess],
                      )}
                    </span>
                  </dd>
                </div>
              </dl>
              {manage && (
                <div className="workspace-record-actions member-actions">
                  {allowEnrollment &&
                    page.group.active &&
                    page.group.course &&
                    m.active &&
                    m.accountActive &&
                    !m.enrollment?.active && (
                      <button
                        id={'group-member-enroll-' + m.id}
                        type="button"
                        className="institution-refresh member-enrollment-action"
                        disabled={busy || loading}
                        aria-label={t(
                          m.enrollment
                            ? 'groupEnrollment.restoreLabel'
                            : 'groupEnrollment.createLabel',
                          { name: m.name },
                        )}
                        onClick={(e) => openEnrollment(e.currentTarget, m)}
                      >
                        {t(m.enrollment ? 'groupEnrollment.restore' : 'groupEnrollment.create')}
                      </button>
                    )}
                  <button
                    id={'group-member-edit-' + m.id}
                    type="button"
                    className="institution-refresh"
                    disabled={busy || loading}
                    aria-label={t('groupMembers.editLabel', { name: m.name })}
                    onClick={(e) => open(e.currentTarget, m)}
                  >
                    {t('subject.edit')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('groupMembers.pages')}>
          <button
            type="button"
            className="institution-refresh"
            disabled={loading || busy || !after}
            onClick={() => setAfter(null)}
          >
            {t('organization.firstPage')}
          </button>
          <button
            type="button"
            className="institution-refresh"
            disabled={loading || busy || !page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
      {saved && (
        <p role="status" className="institution-feedback">
          {t(saved)}
        </p>
      )}
      {error && !editor && !enrollmentReview && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog responsibility-dialog"
        tabIndex={-1}
        aria-labelledby="group-member-editor-title"
        aria-describedby="group-member-editor-help"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {(editor || enrollmentReview) && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="group-member-editor-title">
                {t(
                  enrollmentReview
                    ? enrollmentReview.row.enrollment
                      ? 'groupEnrollment.restoreTitle'
                      : 'groupEnrollment.createTitle'
                    : editor?.row
                      ? 'groupMembers.edit'
                      : 'groupMembers.add',
                )}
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
            <p id="group-member-editor-help" className="responsibility-context">
              {t(enrollmentReview ? 'groupEnrollment.reviewHelp' : 'groupMembers.help')}
            </p>
            {enrollmentReview ? (
              <form className="institution-form" onSubmit={submitEnrollment}>
                <div className="member-editor-person">
                  <MemberIdentity
                    name={enrollmentReview.row.name}
                    email={enrollmentReview.row.email}
                  />
                </div>
                <div className="member-enrollment-course">
                  <p>{enrollmentReview.course.name}</p>
                </div>
                <p>{t('groupEnrollment.effect')}</p>
                {enrollmentReview.row.courseAccess === 'activation-pending' && (
                  <p className="teacher-note">{t('groupEnrollment.pending')}</p>
                )}
                {error && (
                  <p className="status-message" data-state="unavailable" role="alert">
                    {t(error)}
                  </p>
                )}
                <div className="unit-form-actions">
                  <button type="submit" className="check-button" disabled={busy || blocked}>
                    {t(
                      busy
                        ? 'account.wait'
                        : enrollmentReview.row.enrollment
                          ? 'groupEnrollment.restore'
                          : 'groupEnrollment.confirm',
                    )}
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
            ) : (
              editor && (
                <form className="institution-form" onSubmit={submit}>
                  {editor.row ? (
                    <>
                      <div className="member-editor-person">
                        <MemberIdentity name={editor.row.name} email={editor.row.email} />
                      </div>
                      <label className="workspace-check">
                        <input
                          type="checkbox"
                          checked={active}
                          disabled={busy}
                          onChange={(e) => setActive(e.target.checked)}
                        />
                        <span>{t('groupMembers.enabled')}</span>
                      </label>
                      <p>{t('groupMembers.removeHelp')}</p>
                    </>
                  ) : (
                    <StudentAccountPicker
                      value={accountId}
                      onChange={setAccountId}
                      disabled={busy}
                      help="groupMembers.pickerHelp"
                    />
                  )}
                  {error && (
                    <p className="status-message" data-state="unavailable" role="alert">
                      {t(error)}
                    </p>
                  )}
                  <div className="unit-form-actions">
                    <button
                      type="submit"
                      className="check-button"
                      disabled={busy || blocked || !accountId}
                    >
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
              )
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
