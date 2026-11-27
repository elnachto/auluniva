'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { defaults, settingsOf, validSettings, type AppearanceSettings } from '@auluniva/appearance';
import {
  studioSettingsOf,
  validStudioSettings,
  type StudioSettings,
} from '@auluniva/appearance/studio-document';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { useAppearance } from './appearance-provider';
import {
  discardStudioDraft,
  publishStudioDraft,
  readStudio,
  readStudioHistory,
  saveStudioDraft,
  type StudioHistory,
  type StudioState,
} from '../lib/studio-client';
import { errorKey } from '../lib/ui-error';
import { AppearanceFields } from './appearance-fields';
import { ChoiceField } from './ui/choice-field';
import { StudioPreview, type StudioFamily } from './studio-preview';
import { useWorkspaceMotion } from './workspace-motion';
import { AccessElementEditor } from './access-element-editor';
import { AccessCompositionEditor } from './access-composition-editor';
import { AccessSurfaceEditor } from './access-surface-editor';
import { StudioTransfer } from './studio-transfer';
import {
  acceptStudioSave,
  createStudioEditHistory,
  readStudioEdit,
  recordStudioEdit,
  redoStudioEdit,
  studioHistoryShortcut,
  undoStudioEdit,
} from '../lib/studio-edit-history';

export function AppearanceEditor() {
  const { t, date, locale } = useLocale();
  const { confirm } = useAppearance();
  const motion = useWorkspaceMotion();
  const [state, setState] = useState<StudioState | null>(null);
  const [history, setHistory] = useState<StudioHistory>({ revisions: [], nextBefore: null });
  const [edits, setEdits] = useState(() => createStudioEditHistory(studioSettingsOf(defaults)));
  const settings = useMemo(() => readStudioEdit(edits), [edits.present]);
  const [lastValidSettings, setLastValidSettings] = useState<StudioSettings>(() =>
    studioSettingsOf(defaults),
  );
  const [contentLanguage, setContentLanguage] = useState(locale);
  const [family, setFamily] = useState<StudioFamily>('color');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<MessageKey | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [confirmation, setConfirmation] = useState<'publish' | 'discard' | null>(null);
  const active = useRef(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const colorInput = useRef<HTMLInputElement>(null);
  const propertiesTitle = useRef<HTMLHeadingElement>(null);
  const comparison = state?.draft.settings ?? state?.appearance ?? defaults;
  const dirty =
    JSON.stringify(studioSettingsOf(settings)) !== JSON.stringify(studioSettingsOf(comparison));
  const stale = !!state?.draft.settings && state.draft.baseVersion !== state.appearance.version;
  const valid = validStudioSettings(settings);
  const canPublish = !!state?.draft.settings && !dirty && !stale && valid && !blocked;
  const canTravel = !!state && !loading && !busy && !blocked && !confirmation;
  const travel = useCallback(
    (direction: 'undo' | 'redo') => {
      if (!canTravel || !(direction === 'undo' ? edits.past.length : edits.future.length)) return;
      setEdits((previous) =>
        direction === 'undo' ? undoStudioEdit(previous) : redoStudioEdit(previous),
      );
      setNotice(direction === 'undo' ? 'studio.stepUndone' : 'studio.stepRedone');
    },
    [canTravel, edits.past.length, edits.future.length],
  );

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setNotice(null);
    void readStudio(controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        const loaded = studioSettingsOf(value.draft.settings ?? value.appearance);
        setState(value);
        setEdits(createStudioEditHistory(loaded));
        setLastValidSettings(loaded);
        confirm(value.appearance);
        setBlocked(false);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setState(null);
          setError(errorKey(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    setHistoryError(false);
    void readStudioHistory(undefined, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setHistory(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHistoryError(true);
      });
    return () => controller.abort();
  }, [attempt, confirm]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    if (confirmation) dialog.current?.showModal();
  }, [confirmation]);
  useEffect(() => {
    setContentLanguage(locale);
  }, [locale]);
  useEffect(() => {
    if (validStudioSettings(settings)) setLastValidSettings(settings);
  }, [settings]);
  useEffect(() => {
    if (!canTravel) return;
    const handleKey = (event: KeyboardEvent) => {
      const nativeEditing =
        event.target instanceof HTMLElement &&
        !!event.target.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
        );
      const direction = studioHistoryShortcut(event, nativeEditing);
      if (!direction || !(direction === 'undo' ? edits.past.length : edits.future.length)) return;
      event.preventDefault();
      travel(direction);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canTravel, edits.past.length, edits.future.length, travel]);

  const select = useCallback((value: StudioFamily) => {
    setFamily(value);
    propertiesTitle.current?.focus();
  }, []);
  function change(value: StudioSettings, typing = false) {
    const at = Date.now();
    setEdits((previous) => recordStudioEdit(previous, value, { typing, at }));
    setNotice(null);
  }
  function changeTheme(value: AppearanceSettings) {
    change({ ...settings, ...settingsOf(value) }, true);
  }
  async function mutate(operation: 'save' | 'publish' | 'discard') {
    if (
      !state ||
      busy ||
      blocked ||
      (operation !== 'discard' && !valid) ||
      (operation === 'publish' && !canPublish)
    )
      return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result =
        operation === 'save'
          ? await saveStudioDraft(
              studioSettingsOf(settings),
              state.appearance.version,
              state.draft.version,
            )
          : operation === 'publish'
            ? await publishStudioDraft(state.appearance.version, state.draft.version)
            : await discardStudioDraft(state.appearance.version, state.draft.version);
      if (!active.current) return;
      const saved = studioSettingsOf(result.draft.settings ?? result.appearance);
      setState(result);
      setEdits((previous) =>
        operation === 'save' ? acceptStudioSave(previous, saved) : createStudioEditHistory(saved),
      );
      setLastValidSettings(saved);
      confirm(result.appearance);
      setNotice(
        operation === 'save'
          ? 'studio.saved'
          : operation === 'publish'
            ? 'studio.published'
            : 'studio.discarded',
      );
      if (operation === 'publish')
        setHistory((previous) => ({
          ...previous,
          revisions: [
            result.appearance,
            ...previous.revisions.filter(
              (revision) => revision.version !== result.appearance.version,
            ),
          ],
        }));
    } catch (cause) {
      if (!active.current) return;
      const key = errorKey(cause);
      setError(key);
      if (key === 'studio.conflict' || key === 'error.unconfirmed') setBlocked(true);
    } finally {
      if (active.current) setBusy(false);
    }
  }
  async function moreHistory() {
    if (historyBusy || busy) return;
    setHistoryBusy(true);
    setHistoryError(false);
    try {
      const result = await readStudioHistory(
        historyError ? undefined : (history.nextBefore ?? undefined),
      );
      if (active.current)
        setHistory((previous) => ({
          revisions: [
            ...new Map(
              [...previous.revisions, ...result.revisions].map((revision) => [
                revision.version,
                revision,
              ]),
            ).values(),
          ].sort((a, b) => b.version - a.version),
          nextBefore: result.nextBefore,
        }));
    } catch {
      if (active.current) setHistoryError(true);
    } finally {
      if (active.current) setHistoryBusy(false);
    }
  }
  function closeConfirmation() {
    dialog.current?.close();
    setConfirmation(null);
  }
  function acceptConfirmation() {
    const operation = confirmation;
    closeConfirmation();
    if (operation) void mutate(operation);
  }

  if (loading) return <p role="status">{t('appearance.loading')}</p>;
  if (!state)
    return (
      <div className="auth-panel">
        <p role="alert">{t(error ?? 'error.unconfirmed')}</p>
        <button className="institution-refresh" onClick={() => setAttempt((value) => value + 1)}>
          {t('account.refresh')}
        </button>
      </div>
    );

  return (
    <div className="studio" aria-busy={busy}>
      <div className="studio-toolbar">
        <div>
          <strong>{t('studio.statusTitle')}</strong>
          <p>
            {t(
              dirty
                ? 'studio.unsaved'
                : state.draft.settings
                  ? 'studio.savedStatus'
                  : 'studio.liveStatus',
              { version: state.appearance.version },
            )}
          </p>
        </div>
        <div className="appearance-actions">
          <button
            type="button"
            className="institution-refresh"
            disabled={busy || blocked || !valid || (!dirty && !stale)}
            onClick={() => void mutate('save')}
          >
            {t(busy ? 'organization.saving' : 'studio.save')}
          </button>
          <button
            type="button"
            className="check-button"
            disabled={busy || !canPublish}
            onClick={() => setConfirmation('publish')}
          >
            {t('studio.publish')}
          </button>
        </div>
      </div>
      {(error || blocked) && (
        <p role="alert" className="status-message" data-state="unavailable">
          {t(error ?? 'studio.conflict')}
        </p>
      )}
      {notice && (
        <p role="status" className="institution-feedback">
          {t(notice)}
        </p>
      )}
      {!valid && (
        <p role="alert" className="status-message" data-state="unavailable">
          {t(validSettings(settings) ? 'studio.invalidPage' : 'appearance.lowContrast')}
        </p>
      )}
      {stale && (
        <p role="status" className="studio-notice">
          {t('studio.stale')}
        </p>
      )}
      <div className="studio-layout">
        <aside className="studio-properties">
          <h2 ref={propertiesTitle} tabIndex={-1}>
            {t('studio.properties')}
          </h2>
          <p className="field-help">
            {t(
              family === 'access-style'
                ? 'studio.surfaceHelp'
                : family === 'composition'
                  ? 'studio.compositionHelp'
                  : family === 'welcome' || family === 'login'
                    ? 'studio.elementHelp'
                    : 'studio.globalHelp',
            )}
          </p>
          <fieldset disabled={busy || blocked} className="studio-settings">
            <ChoiceField
              label={t('studio.selectFamily')}
              value={family}
              onChange={setFamily}
              options={[
                { value: 'composition', label: t('studio.composition') },
                { value: 'access-style', label: t('studio.surfaceTitle') },
                { value: 'color', label: t('studio.color') },
                { value: 'type', label: t('studio.type') },
                { value: 'surfaces', label: t('studio.surfaces') },
                { value: 'welcome', label: t('studio.welcomeElement') },
                { value: 'login', label: t('studio.loginElement') },
              ]}
            />
            {family === 'access-style' ? (
              <AccessSurfaceEditor
                page={settings.accessPage}
                onChange={(accessPage) => change({ ...settings, accessPage }, true)}
              />
            ) : family === 'composition' ? (
              <AccessCompositionEditor
                page={settings.accessPage}
                language={contentLanguage}
                onLanguage={setContentLanguage}
                disabled={busy || blocked}
                onChange={(accessPage) => change({ ...settings, accessPage }, true)}
              />
            ) : family === 'welcome' || family === 'login' ? (
              <AccessElementEditor
                page={settings.accessPage}
                element={family}
                language={contentLanguage}
                onLanguage={setContentLanguage}
                onChange={(accessPage) => change({ ...settings, accessPage }, true)}
              />
            ) : (
              <AppearanceFields
                value={settings}
                family={family}
                onChange={changeTheme}
                colorRef={colorInput}
              />
            )}
          </fieldset>
          <div className="studio-step-actions" role="group" aria-label={t('studio.stepHistory')}>
            <button
              className="institution-refresh"
              type="button"
              disabled={!canTravel || !edits.past.length}
              aria-keyshortcuts="Control+Z Meta+Z"
              title={t('studio.stepUndoHint')}
              onClick={() => travel('undo')}
            >
              {t('studio.stepUndo')}
            </button>
            <button
              className="institution-refresh"
              type="button"
              disabled={!canTravel || !edits.future.length}
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
              title={t('studio.stepRedoHint')}
              onClick={() => travel('redo')}
            >
              {t('studio.stepRedo')}
            </button>
          </div>
          <p className="field-help studio-step-help">{t('studio.stepHelp')}</p>
          <div className="studio-secondary-actions">
            <button
              className="institution-refresh"
              type="button"
              disabled={busy || blocked || !dirty}
              onClick={() => {
                change(studioSettingsOf(comparison));
                setNotice('studio.localReverted');
              }}
            >
              {t(state.draft.settings ? 'studio.returnToDraft' : 'studio.returnToPublished')}
            </button>
            <button
              className="appearance-defaults"
              type="button"
              disabled={busy || blocked}
              onClick={() => change(studioSettingsOf(defaults))}
            >
              {t('studio.defaults')}
            </button>
          </div>
          <StudioTransfer
            settings={settings}
            disabled={busy || blocked}
            valid={valid}
            dirty={dirty}
            onImport={(value) => {
              change(value);
              setNotice('studio.fileImported');
            }}
          />
          <details className="studio-history">
            <summary>{t('studio.history')}</summary>
            <p className="field-help">{t('studio.restoreHelp')}</p>
            {!history.revisions.length && !historyError && (
              <p className="field-help">{t('studio.noHistory')}</p>
            )}
            <ol>
              {history.revisions.map((revision) => (
                <li key={revision.version}>
                  <span>
                    <strong>{t('studio.revision', { version: revision.version })}</strong>
                    <span>{revision.updatedAt && date(revision.updatedAt)}</span>
                  </span>
                  <button
                    className="institution-refresh"
                    type="button"
                    disabled={busy || blocked || revision.version === state.appearance.version}
                    onClick={() => {
                      change(studioSettingsOf(revision));
                      setNotice('studio.restorePrepared');
                    }}
                  >
                    {t(
                      revision.version === state.appearance.version
                        ? 'studio.current'
                        : 'studio.restore',
                    )}
                  </button>
                </li>
              ))}
            </ol>
            {historyError && <p role="alert">{t('studio.historyError')}</p>}
            {(history.nextBefore || historyError) && (
              <button
                className="institution-refresh"
                type="button"
                disabled={historyBusy || busy}
                onClick={() => void moreHistory()}
              >
                {t(
                  historyBusy
                    ? 'account.loading'
                    : historyError
                      ? 'account.refresh'
                      : 'studio.moreHistory',
                )}
              </button>
            )}
          </details>
          <div className="studio-secondary-actions">
            <button
              className="institution-refresh"
              type="button"
              disabled={busy || blocked || !state.draft.settings}
              onClick={() => setConfirmation('discard')}
            >
              {t('studio.discard')}
            </button>
            <button
              className="institution-refresh"
              type="button"
              disabled={busy}
              onClick={() => setAttempt((value) => value + 1)}
            >
              {t('studio.reload')}
            </button>
          </div>
          <p className="field-help">{t('studio.leaveHelp')}</p>
        </aside>
        <StudioPreview
          settings={valid ? settings : lastValidSettings}
          selected={family}
          onSelect={select}
          moving={motion.moving && motion.visible}
          language={
            family === 'composition' || family === 'welcome' || family === 'login'
              ? contentLanguage
              : locale
          }
        />
      </div>
      <dialog
        ref={dialog}
        className="workspace-dialog"
        aria-labelledby="studio-confirm-title"
        onCancel={() => setConfirmation(null)}
        onClose={() => setConfirmation(null)}
      >
        <div className="responsibility-dialog-body">
          <h2 id="studio-confirm-title">
            {t(confirmation === 'discard' ? 'studio.discardTitle' : 'studio.publishTitle')}
          </h2>
          <p>{t(confirmation === 'discard' ? 'studio.discardHelp' : 'studio.publishHelp')}</p>
          <div className="appearance-actions">
            <button
              className="institution-refresh"
              type="button"
              autoFocus
              onClick={closeConfirmation}
            >
              {t('organization.cancel')}
            </button>
            <button className="check-button" type="button" onClick={acceptConfirmation}>
              {t(confirmation === 'discard' ? 'studio.discard' : 'studio.publish')}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
