'use client';
import { useSession } from './session-provider';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { can, canAt, type AccountSession } from '../lib/identity-client';
import {
  createUnit,
  updateUnit,
  readUnitPath,
  readUnits,
  OrganizationAccessError,
  type AcademicUnit,
  type UnitPage,
  type UnitDraft,
} from '../lib/organization-client';
import { AreaResponsibilities } from './area-responsibilities';
import { AreaTeachers } from './area-teachers';
import { UnitParentPicker } from './unit-parent-picker';
import { LocationPath } from './ui/location-path';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { errorKey } from '../lib/ui-error';

type Editor = { mode: 'create' } | { mode: 'edit' | 'move'; unit: AcademicUnit };
const blankDraft = (parentId: string | null): UnitDraft => ({
  name: '',
  code: '',
  kind: '',
  parentId,
});

function AreaIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M4 10a4 4 0 0 1 4-4h5l3 4h8a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" />
    </svg>
  );
}

export function AcademicOrganization() {
  const { session: currentSession, loading: sessionLoading } = useSession();
  const { t, date } = useLocale();
  const [branchId, setBranchId] = useState<string | null>(null);
  const [path, setPath] = useState<AcademicUnit[]>([]);
  const branch = path.at(-1) ?? null;
  const [draft, setDraft] = useState<UnitDraft>(blankDraft(null));
  const [editor, setEditor] = useState<Editor | null>(null);
  const [conflicted, setConflicted] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const openedBy = useRef('organization-add');
  const returnFocus = useRef<{ id: string; unitId?: string; version?: number } | null>(null);
  const branchFocus = useRef(false);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const [session, setSession] = useState<AccountSession | null>(null);
  const [page, setPage] = useState<UnitPage | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [message, setMessage] = useState<{
    key: 'organization.saved' | 'organization.updated' | 'organization.moved';
    name: string;
  } | null>(null);

  const clearPrivate = useCallback(() => {
    setSession(null);
    setPage(null);
    setPath([]);
    setEditor(null);
    setDraft(blankDraft(null));
    setConflicted(false);
    setMessage(null);
    returnFocus.current = null;
    branchFocus.current = false;
  }, []);
  const accessLost = useCallback(() => {
    clearPrivate();
    setError('error.access');
  }, [clearPrivate]);

  function reload() {
    setLoading(true);
    setPage(null);
    setAttempt((value) => value + 1);
  }
  function openBranch(id: string | null) {
    branchFocus.current = true;
    returnFocus.current = null;
    setBranchId(id);
    setPath([]);
    setCursor(null);
    setMessage(null);
    setError(null);
    reload();
  }

  useEffect(() => {
    if (sessionLoading) return;
    setSession(currentSession);
    const controller = new AbortController();
    setLoading(true);
    setPage(null);
    setError(null);
    void (async () => {
      try {
        const current = currentSession;
        if (controller.signal.aborted) return;
        if (!current) {
          clearPrivate();
          return;
        }
        const location = await readUnitPath(branchId, controller.signal);
        const result = await readUnits(cursor, controller.signal, branchId);
        if (!controller.signal.aborted) {
          setSession(current);
          setPath(location);
          setPage(result);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          clearPrivate();
          setError(errorKey(cause));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [attempt, cursor, branchId, clearPrivate, currentSession, sessionLoading]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (editor && session) {
      if (!element.open) element.showModal();
      if (editor.mode !== 'move') nameInput.current?.focus();
    } else if (element.open) element.close();
  }, [editor, !!session]);

  useEffect(() => {
    if (loading || busy || editor || !page || !session) return;
    const target = returnFocus.current;
    if (
      target &&
      (!target.unitId ||
        page.units.some(
          (unit) => unit.id === target.unitId && unit.version >= (target.version ?? 1),
        ))
    ) {
      const button = document.getElementById(target.id);
      if (button) {
        button.focus();
        returnFocus.current = null;
      }
    }
    if (branchFocus.current) {
      listHeading.current?.focus();
      branchFocus.current = false;
    }
  }, [loading, busy, session, page, editor]);

  function beginCreate(opener: string) {
    openedBy.current = opener;
    setDraft(blankDraft(branchId));
    setEditor({ mode: 'create' });
    setConflicted(false);
    setError(null);
    setMessage(null);
  }
  function beginEditing(unit: AcademicUnit, mode: 'edit' | 'move') {
    openedBy.current = mode + '-' + unit.id;
    setDraft({ name: unit.name, code: unit.code, kind: unit.kind, parentId: unit.parentId });
    setEditor({ mode, unit });
    setConflicted(false);
    setError(null);
    setMessage(null);
  }
  function closeEditor() {
    if (busy) return;
    returnFocus.current = { id: openedBy.current };
    setEditor(null);
    setConflicted(false);
    setDraft(blankDraft(branchId));
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy || loading || conflicted) return;
    const mode = editor.mode;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const unit =
        mode === 'create'
          ? await createUnit(draft)
          : await updateUnit(editor.unit, draft, mode === 'move');
      if (mode === 'create') {
        branchFocus.current = true;
        returnFocus.current = null;
      } else
        returnFocus.current = { id: mode + '-' + unit.id, unitId: unit.id, version: unit.version };
      setBranchId(unit.parentId);
      setCursor(null);
      setLoading(true);
      setPage(null);
      setDraft(blankDraft(unit.parentId));
      setEditor(null);
      setMessage({
        key:
          mode === 'create'
            ? 'organization.saved'
            : mode === 'move'
              ? 'organization.moved'
              : 'organization.updated',
        name: unit.name,
      });
      setAttempt((value) => value + 1);
    } catch (cause) {
      if (cause instanceof OrganizationAccessError) clearPrivate();
      const key = errorKey(cause);
      if (key === 'organization.conflict') setConflicted(true);
      setError(key);
    } finally {
      setBusy(false);
    }
  }

  const delegated = session?.role === 'staff';
  const rootName = delegated ? t('responsibility.myAreas') : (session?.institution.name ?? '');
  const locationName = branch?.name ?? rootName;
  const branchPath = path.map((unit) => unit.id);
  const mayCreate = canAt(session, branchPath, 'organization:create');
  const moving = editor?.mode === 'move';
  const selectedUnit = editor && editor.mode !== 'create' ? editor.unit : null;

  return (
    <div className="organization-space organization-explorer" aria-busy={loading || busy}>
      {loading && <p role="status">{t('organization.loading')}</p>}
      {!loading && !session && !error && (
        <p>
          {t('organization.login')} <Link href="/acceso">{t('account.enter')}</Link>.
        </p>
      )}
      {session && (
        <>
          <LocationPath
            label={t('organization.location')}
            disabled={loading || busy}
            items={[
              { id: 'institution', name: rootName, action: () => openBranch(null) },
              ...path.map((unit) => ({
                id: unit.id,
                name: unit.name,
                action: () => openBranch(unit.id),
              })),
            ]}
          />
          <section
            key={branchId ?? 'institution'}
            className="organization-browser"
            aria-labelledby="saved-units"
          >
            <div className="organization-browser-heading">
              <div>
                <h2 ref={listHeading} tabIndex={-1} id="saved-units">
                  {locationName}
                </h2>
                <p>
                  {t(
                    branchId
                      ? 'organization.branchIntro'
                      : delegated
                        ? 'responsibility.areasHelp'
                        : 'organization.institutionIntro',
                  )}
                </p>
              </div>
              {mayCreate && (
                <button
                  id="organization-add"
                  className="check-button"
                  type="button"
                  disabled={busy || loading}
                  aria-label={t('organization.addAt', { name: locationName })}
                  onClick={(event) => beginCreate(event.currentTarget.id)}
                >
                  <span aria-hidden="true">+</span>{' '}
                  {t(branchId ? 'organization.addInside' : 'organization.new')}
                </button>
              )}
            </div>
            {branch && canAt(session, branchPath, 'organization:update') && (
              <button
                className="institution-refresh"
                type="button"
                disabled={busy || loading}
                onClick={() => beginEditing(branch, 'edit')}
              >
                {t('organization.editLabel', { name: branch.name })}
              </button>
            )}
            {branch && (
              <button
                className="institution-refresh organization-back"
                type="button"
                disabled={busy || loading}
                onClick={() => openBranch(branch.parentId)}
              >
                {t('organization.backTo', { name: path.at(-2)?.name ?? rootName })}
              </button>
            )}
            {page && page.units.length === 0 && (
              <div className="organization-empty">
                <span className="organization-empty-icon">
                  <AreaIcon />
                </span>
                <h3>{t(branchId ? 'organization.branchEmptyTitle' : 'organization.emptyTitle')}</h3>
                <p>
                  {t(
                    !mayCreate
                      ? 'responsibility.noChildren'
                      : branchId
                        ? 'organization.branchEmptyHelp'
                        : 'organization.emptyHelp',
                  )}
                </p>
                {mayCreate && (
                  <button
                    id="organization-empty-add"
                    type="button"
                    className="institution-refresh"
                    disabled={busy || loading}
                    onClick={(event) => beginCreate(event.currentTarget.id)}
                  >
                    {t('organization.addFirst')}
                  </button>
                )}
              </div>
            )}
            {page && page.units.length > 0 && (
              <ul className="organization-rows">
                {page.units.map((unit) => (
                  <li key={unit.id}>
                    <span className="organization-area-icon">
                      <AreaIcon />
                    </span>
                    <div className="organization-area-copy">
                      <h3>{unit.name}</h3>
                      <p>
                        {unit.kind}
                        <span>{t('organization.codeLabel', { code: unit.code })}</span>
                      </p>
                    </div>
                    <div className="organization-area-actions">
                      <button
                        className="institution-refresh organization-enter"
                        type="button"
                        aria-label={t('organization.openLabel', { name: unit.name })}
                        disabled={busy || loading}
                        onClick={() => openBranch(unit.id)}
                      >
                        {t('organization.open')}
                      </button>
                      {canAt(session, [...branchPath, unit.id], 'organization:update') && (
                        <button
                          id={'edit-' + unit.id}
                          className="organization-text-button"
                          aria-label={t('organization.editLabel', { name: unit.name })}
                          type="button"
                          disabled={busy || loading}
                          onClick={() => beginEditing(unit, 'edit')}
                        >
                          {t('organization.editButton')}
                        </button>
                      )}
                      {can(session, 'organization:reparent') && (
                        <button
                          id={'move-' + unit.id}
                          className="organization-text-button"
                          aria-label={t('organization.moveLabel', { name: unit.name })}
                          type="button"
                          disabled={busy || loading}
                          onClick={() => beginEditing(unit, 'move')}
                        >
                          {t('organization.move')}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {page && (cursor || page.nextCursor) && (
              <nav className="unit-pagination" aria-label={t('organization.pages')}>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy || loading || !cursor}
                  onClick={() => {
                    setLoading(true);
                    setCursor(null);
                  }}
                >
                  {t('organization.firstPage')}
                </button>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy || loading || !page.nextCursor}
                  onClick={() => {
                    setLoading(true);
                    setCursor(page.nextCursor);
                  }}
                >
                  {t('organization.nextPage')}
                </button>
              </nav>
            )}
            <div className="organization-browser-footer">
              <p>{t('organization.openHelp')}</p>
              {error && (
                <button
                  className="organization-text-button"
                  type="button"
                  disabled={busy || loading}
                  onClick={reload}
                >
                  {t('account.refresh')}
                </button>
              )}
            </div>
          </section>
          {branch && session.role === 'administrator' && !loading && (
            <AreaResponsibilities
              key={'responsibilities-' + branch.id}
              unit={branch}
              onAccessLost={accessLost}
            />
          )}
          {branch && canAt(session, branchPath, 'teacher:read') && !loading && (
            <AreaTeachers
              key={'teachers-' + branch.id}
              unit={branch}
              mayManage={canAt(session, branchPath, 'teacher:manage')}
              mayAccounts={can(session, 'teaching:manage')}
              onAccessLost={accessLost}
            />
          )}
        </>
      )}
      {message && session && (
        <p className="institution-feedback" role="status">
          {t(message.key, { name: message.name })}
        </p>
      )}
      {error && !editor && (
        <p className="status-message" data-state="unavailable" role="alert">
          {t(error)} {!session && <Link href="/acceso">{t('account.enter')}</Link>}
        </p>
      )}
      {!loading && error && branchId && !session && (
        <button className="institution-refresh" type="button" onClick={() => openBranch(null)}>
          {t('organization.allSites')}
        </button>
      )}
      <dialog
        ref={dialog}
        className="workspace-dialog organization-editor"
        aria-labelledby="organization-editor-title"
        aria-describedby="organization-editor-context"
        onCancel={(event) => {
          event.preventDefault();
          closeEditor();
        }}
      >
        {editor && session && (
          <>
            <div className="workspace-dialog-heading">
              <h2 id="organization-editor-title">
                {moving && selectedUnit
                  ? t('organization.moveTitle', { name: selectedUnit.name })
                  : t(editor.mode === 'create' ? 'organization.new' : 'organization.edit')}
              </h2>
              <button
                className="workspace-dialog-close"
                type="button"
                disabled={busy}
                aria-label={t('organization.close')}
                onClick={closeEditor}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p id="organization-editor-context">
              {t(
                moving
                  ? 'organization.moveHelp'
                  : editor.mode === 'create'
                    ? 'organization.createAt'
                    : 'organization.editAt',
                { name: locationName },
              )}
            </p>
            <form className="institution-form" onSubmit={submit}>
              {moving ? (
                <UnitParentPicker
                  institutionName={session.institution.name}
                  value={draft.parentId}
                  excludeId={selectedUnit?.id}
                  disabled={busy || loading || conflicted}
                  onAccessLost={accessLost}
                  onChange={(parentId) => setDraft({ ...draft, parentId })}
                />
              ) : (
                <>
                  <div className="institution-field">
                    <label htmlFor="unit-name">{t('organization.name')}</label>
                    <input
                      ref={nameInput}
                      id="unit-name"
                      name="name"
                      value={draft.name}
                      onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                      required
                      minLength={2}
                      maxLength={160}
                      disabled={busy || loading}
                      autoComplete="off"
                      placeholder={t('organization.nameExample')}
                    />
                  </div>
                  <div className="institution-field">
                    <label htmlFor="unit-kind">{t('organization.kind')}</label>
                    <input
                      id="unit-kind"
                      name="kind"
                      type="text"
                      value={draft.kind}
                      onChange={(event) => setDraft({ ...draft, kind: event.target.value })}
                      required
                      minLength={2}
                      maxLength={60}
                      disabled={busy || loading}
                      aria-describedby="unit-kind-help"
                      autoComplete="off"
                      placeholder={t('organization.kindExample')}
                    />
                    <p id="unit-kind-help">{t('organization.kindHelp')}</p>
                  </div>
                  <div className="institution-field">
                    <label htmlFor="unit-code">{t('organization.code')}</label>
                    <input
                      id="unit-code"
                      name="code"
                      value={draft.code}
                      onChange={(event) => setDraft({ ...draft, code: event.target.value })}
                      required
                      minLength={2}
                      maxLength={40}
                      pattern="[A-Za-z0-9][A-Za-z0-9_\-]{1,39}"
                      disabled={busy || loading}
                      autoComplete="off"
                      aria-describedby="unit-code-help"
                      placeholder={t('organization.codeExample')}
                    />
                    <p id="unit-code-help">{t('organization.codeHelp')}</p>
                    <details className="unit-code-guide">
                      <summary>{t('organization.codeFormat')}</summary>
                      <p>{t('organization.codeRules')}</p>
                    </details>
                  </div>
                </>
              )}
              {selectedUnit && !moving && (
                <p className="organization-editor-date">
                  <time dateTime={selectedUnit.updatedAt}>
                    {t('organization.updatedAt', { date: date(selectedUnit.updatedAt) })}
                  </time>
                </p>
              )}
              {loading && <p role="status">{t('organization.loading')}</p>}
              {error && (
                <p className="status-message" data-state="unavailable" role="alert">
                  {t(error)}
                </p>
              )}
              <div className="unit-form-actions">
                <button
                  className="check-button"
                  disabled={
                    busy ||
                    loading ||
                    conflicted ||
                    (moving && draft.parentId === selectedUnit?.parentId)
                  }
                  type="submit"
                >
                  {t(
                    busy
                      ? 'organization.saving'
                      : moving
                        ? 'organization.saveMove'
                        : editor.mode === 'create'
                          ? 'organization.saveNew'
                          : 'organization.saveEdit',
                  )}
                </button>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy}
                  onClick={closeEditor}
                >
                  {t('organization.cancel')}
                </button>
              </div>
            </form>
          </>
        )}
      </dialog>
    </div>
  );
}
