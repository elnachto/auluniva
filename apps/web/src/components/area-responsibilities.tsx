'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import type { AcademicUnit } from '../lib/organization-client';
import {
  inviteResponsible,
  readResponsibilities,
  reissueInvitation,
  updateResponsibility,
  ResponsibilityAccessError,
  type Responsibility,
  type ResponsibilityPage,
  type InvitationResult,
} from '../lib/responsibilities-client';
import { errorKey } from '../lib/ui-error';

type Editor = { mode: 'invite' } | { mode: 'edit' | 'reissue'; row: Responsibility };
export function AreaResponsibilities({
  unit,
  onAccessLost,
}: {
  unit: AcademicUnit;
  onAccessLost: () => void;
}) {
  const { t, locale } = useLocale();
  const [page, setPage] = useState<ResponsibilityPage | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const [saved, setSaved] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [result, setResult] = useState<InvitationResult | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [caps, setCaps] = useState<string[]>(['organization:read']);
  const [descendants, setDescendants] = useState(false);
  const [active, setActive] = useState(true);
  const modal = useRef<HTMLDialogElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const opener = useRef('invite-responsible');
  const returnFocus = useRef(false);
  const formatExpiry = (value: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(value),
    );
  const reload = useCallback(() => {
    setPage(null);
    setLoading(true);
    setAttempt((v) => v + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setPage(null);
    void readResponsibilities(unit.id, after, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPage(data);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(errorKey(cause));
          if (cause instanceof ResponsibilityAccessError) {
            setResult(null);
            setEditor(null);
            onAccessLost();
          }
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [unit.id, after, attempt, onAccessLost]);
  useEffect(() => {
    const refresh = () => {
      if (!busy && !editor && document.visibilityState === 'visible') reload();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [busy, editor, reload]);
  useEffect(() => {
    const dialog = modal.current;
    if (!dialog) return;
    if (editor) {
      if (!dialog.open) dialog.showModal();
      if (result) linkField.current?.focus();
      else firstField.current?.focus();
    } else if (dialog.open) dialog.close();
  }, [editor, result]);
  useEffect(() => {
    if (editor || loading || !page || !returnFocus.current) return;
    const target = document.getElementById(opener.current);
    if (target) {
      target.focus();
      returnFocus.current = false;
    }
  }, [editor, loading, page]);
  function open(event: HTMLElement, value: Editor) {
    opener.current = event.id;
    returnFocus.current = false;
    setEditor(value);
    setResult(null);
    setSaved(false);
    setError(null);
    setBlocked(false);
    setName('');
    setEmail('');
    setTitle(value.mode === 'invite' ? '' : value.row.title);
    setCaps(value.mode === 'invite' ? ['organization:read'] : [...value.row.capabilities]);
    setDescendants(value.mode === 'invite' ? false : value.row.includeDescendants);
    setActive(value.mode === 'invite' || value.row.active);
  }
  function close() {
    if (!busy) {
      returnFocus.current = true;
      setEditor(null);
      setResult(null);
      setName('');
      setEmail('');
      setTitle('');
      setCaps(['organization:read']);
      setError(null);
      setBlocked(false);
    }
  }
  function permission(value: string, enabled: boolean) {
    setCaps((previous) => {
      const next = new Set(previous);
      if (enabled) next.add(value);
      else next.delete(value);
      if (value === 'teacher:manage' && enabled) next.add('teacher:read');
      if (value === 'teacher:read' && !enabled) next.delete('teacher:manage');
      return [...next];
    });
    if (value === 'organization:create' && enabled) setDescendants(true);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy || blocked || result) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const assignment = {
        unitId: unit.id,
        title,
        capabilities: caps,
        includeDescendants: descendants,
      };
      if (editor.mode === 'invite')
        setResult(await inviteResponsible({ ...assignment, name, email }));
      else if (editor.mode === 'reissue') setResult(await reissueInvitation(editor.row));
      else {
        await updateResponsibility(editor.row, { ...assignment, active });
        returnFocus.current = true;
        setEditor(null);
        setSaved(true);
      }
      setAfter(null);
      reload();
    } catch (cause) {
      const key = errorKey(cause);
      setError(key);
      if (key === 'responsibility.conflict' || key === 'error.unconfirmed') setBlocked(true);
      if (cause instanceof ResponsibilityAccessError) {
        setEditor(null);
        setResult(null);
        setPage(null);
        onAccessLost();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="responsibility-panel"
      aria-labelledby="responsibility-title"
      aria-busy={busy || loading}
    >
      <div className="responsibility-heading">
        <div>
          <h2 id="responsibility-title">{t('responsibility.title')}</h2>
          <p>{t('responsibility.intro')}</p>
        </div>
        <button
          id="invite-responsible"
          className="check-button"
          type="button"
          disabled={busy || loading}
          onClick={(event) => open(event.currentTarget, { mode: 'invite' })}
        >
          {t('responsibility.add')}
        </button>
      </div>
      {loading && <p role="status">{t('responsibility.loading')}</p>}
      {page && !page.responsibilities.length && (
        <p className="responsibility-empty">{t('responsibility.empty')}</p>
      )}
      {page && !!page.responsibilities.length && (
        <ul className="responsibility-list">
          {page.responsibilities.map((r) => (
            <li key={r.id}>
              <div className="responsibility-person">
                <h3>{r.user.name}</h3>
                <p>{r.title}</p>
                <p>{r.user.email}</p>
                <span className="responsibility-state">
                  {t(
                    !r.active
                      ? 'responsibility.revoked'
                      : r.activated
                        ? 'responsibility.enabled'
                        : 'responsibility.pending',
                  )}
                </span>
              </div>
              <div className="responsibility-scope">
                <p>
                  {t(r.includeDescendants ? 'responsibility.inherited' : 'responsibility.direct')}
                </p>
                <ul>
                  {r.capabilities.map((cap) => (
                    <li key={cap}>
                      {t(
                        cap === 'teacher:manage'
                          ? 'teacher.managePermission'
                          : cap === 'teacher:read'
                            ? 'teacher.readPermission'
                            : cap === 'organization:create'
                              ? 'organization.new'
                              : cap === 'organization:update'
                                ? 'organization.editButton'
                                : 'responsibility.read',
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="responsibility-actions">
                <button
                  id={'responsible-edit-' + r.id}
                  className="institution-refresh"
                  type="button"
                  disabled={busy || loading}
                  aria-label={t('responsibility.editLabel', { name: r.user.name })}
                  onClick={(event) => open(event.currentTarget, { mode: 'edit', row: r })}
                >
                  {t('responsibility.permissions')}
                </button>
                {r.active && !r.activated && (
                  <button
                    id={'responsible-reissue-' + r.id}
                    className="organization-text-button"
                    type="button"
                    disabled={busy || loading}
                    onClick={(event) => open(event.currentTarget, { mode: 'reissue', row: r })}
                  >
                    {t('responsibility.reissue')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {page && (after || page.nextCursor) && (
        <nav className="unit-pagination" aria-label={t('responsibility.pages')}>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || loading || !after}
            onClick={() => setAfter(null)}
          >
            {t('organization.firstPage')}
          </button>
          <button
            className="institution-refresh"
            type="button"
            disabled={busy || loading || !page.nextCursor}
            onClick={() => setAfter(page.nextCursor)}
          >
            {t('organization.nextPage')}
          </button>
        </nav>
      )}
      {error && (
        <button
          className="organization-text-button"
          type="button"
          disabled={busy || loading}
          onClick={() => {
            setError(null);
            reload();
          }}
        >
          {t('account.refresh')}
        </button>
      )}
      {saved && (
        <p className="institution-feedback" role="status">
          {t('responsibility.saved')}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)}
        </p>
      )}
      <dialog
        ref={modal}
        className="workspace-dialog responsibility-dialog"
        aria-labelledby="responsibility-editor-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        {editor && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="responsibility-editor-title">
                {t(
                  result
                    ? 'responsibility.invitation'
                    : editor.mode === 'invite'
                      ? 'responsibility.add'
                      : editor.mode === 'reissue'
                        ? 'responsibility.reissue'
                        : 'responsibility.editTitle',
                  { name: editor.mode === 'invite' ? '' : editor.row.user.name },
                )}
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
            <p className="responsibility-context">
              {t('responsibility.scope', { name: unit.name })}
            </p>
            {result ? (
              <div className="responsibility-invitation">
                <p>{t('responsibility.linkHelp')}</p>
                <label htmlFor="invitation-link">{t('responsibility.link')}</label>
                <input
                  ref={linkField}
                  id="invitation-link"
                  readOnly
                  autoComplete="off"
                  value={
                    typeof window !== 'undefined'
                      ? window.location.origin + '/activar#' + result.invitation.token
                      : ''
                  }
                  onFocus={(event) => event.currentTarget.select()}
                />
                <p>
                  {t('responsibility.expires', { date: formatExpiry(result.invitation.expiresAt) })}
                </p>
                <button className="check-button" type="button" onClick={close}>
                  {t('organization.close')}
                </button>
              </div>
            ) : (
              <form className="institution-form" onSubmit={submit}>
                {editor.mode === 'reissue' ? (
                  <p>{t('responsibility.reissueHelp')}</p>
                ) : (
                  <>
                    {editor.mode === 'invite' && (
                      <>
                        <div className="institution-field">
                          <label htmlFor="responsible-name">{t('responsibility.name')}</label>
                          <input
                            ref={firstField}
                            id="responsible-name"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            minLength={2}
                            maxLength={160}
                            required
                            disabled={busy}
                            autoComplete="off"
                          />
                        </div>
                        <div className="institution-field">
                          <label htmlFor="responsible-email">{t('account.email')}</label>
                          <input
                            id="responsible-email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            maxLength={254}
                            required
                            disabled={busy}
                            autoComplete="off"
                          />
                        </div>
                      </>
                    )}
                    <div className="institution-field">
                      <label htmlFor="responsible-job">{t('responsibility.job')}</label>
                      <input
                        ref={editor.mode === 'edit' ? firstField : undefined}
                        id="responsible-job"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        disabled={busy}
                        autoComplete="off"
                        aria-describedby="responsible-job-help"
                      />
                      <p id="responsible-job-help">{t('responsibility.jobHelp')}</p>
                    </div>
                    <fieldset className="workspace-checks" disabled={busy}>
                      <legend>{t('responsibility.permissions')}</legend>
                      <label>
                        <input type="checkbox" checked disabled />
                        <span>{t('responsibility.read')}</span>
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={caps.includes('organization:update')}
                          onChange={(event) =>
                            permission('organization:update', event.target.checked)
                          }
                        />
                        <span>{t('organization.editButton')}</span>
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={caps.includes('organization:create')}
                          onChange={(event) =>
                            permission('organization:create', event.target.checked)
                          }
                        />
                        <span>{t('organization.new')}</span>
                      </label>
                    </fieldset>
                    <fieldset className="workspace-checks" disabled={busy}>
                      <legend>{t('teacher.title')}</legend>
                      <label>
                        <input
                          type="checkbox"
                          checked={caps.includes('teacher:read')}
                          onChange={(event) => permission('teacher:read', event.target.checked)}
                        />
                        <span>{t('teacher.readPermission')}</span>
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={caps.includes('teacher:manage')}
                          onChange={(event) => permission('teacher:manage', event.target.checked)}
                        />
                        <span>{t('teacher.managePermission')}</span>
                      </label>
                      <p>{t('teacher.permissionHelp')}</p>
                    </fieldset>
                    <div className="institution-field">
                      <label className="workspace-check">
                        <input
                          type="checkbox"
                          checked={descendants}
                          disabled={busy || caps.includes('organization:create')}
                          onChange={(event) => setDescendants(event.target.checked)}
                        />
                        <span>{t('responsibility.descendants')}</span>
                      </label>
                      {caps.includes('organization:create') && (
                        <p>{t('responsibility.createHelp')}</p>
                      )}
                    </div>
                    {editor.mode === 'edit' && (
                      <div className="institution-field">
                        <label className="workspace-check">
                          <input
                            type="checkbox"
                            checked={active}
                            disabled={busy}
                            onChange={(event) => setActive(event.target.checked)}
                          />
                          <span>{t('responsibility.active')}</span>
                        </label>
                        <p>{t('responsibility.revokeHelp')}</p>
                      </div>
                    )}
                  </>
                )}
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
                        : editor.mode === 'invite'
                          ? 'responsibility.invite'
                          : editor.mode === 'reissue'
                            ? 'responsibility.reissue'
                            : 'responsibility.save',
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
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
