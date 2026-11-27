'use client';
import { validCourseLayout, type CourseBlock } from '@auluniva/appearance/course-layout';
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import { sectionMessageKeys, type CourseLayoutDocument } from '../lib/course-structure-client';
import { ChoiceField } from './ui/choice-field';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';

export function CourseLayoutEditor({
  editor,
  draft,
  busy,
  blocked,
  error,
  change,
  reorder,
  setDraft,
  submit,
  cancel,
  restore,
  setAttempt,
}: {
  editor: RefObject<HTMLDivElement | null>;
  draft: CourseLayoutDocument;
  busy: boolean;
  blocked: boolean;
  error: MessageKey | null;
  change: (index: number, patch: Partial<CourseBlock>) => void;
  reorder: (index: number, delta: number) => void;
  setDraft: Dispatch<SetStateAction<CourseLayoutDocument | null>>;
  submit: (event: FormEvent) => void;
  cancel: () => void;
  restore: RefObject<boolean>;
  setAttempt: Dispatch<SetStateAction<number>>;
}) {
  const { t } = useLocale();
  return (
    <div
      ref={editor}
      className="responsibility-panel course-layout-editor"
      tabIndex={-1}
      aria-labelledby="layout-title"
    >
      <h2 id="layout-title">{t('structure.editor')}</h2>
      <p className="teacher-note">{t('structure.help')}</p>
      <form className="institution-form" onSubmit={submit}>
        <ol className="course-layout-blocks">
          {draft.blocks.map((b, n) => (
            <li key={b.key}>
              <label className="workspace-check">
                <WorkspaceCheckbox
                  label={t(sectionMessageKeys[b.key])}
                  checked={b.enabled}
                  disabled={busy}
                  onChange={(e) => change(n, { enabled: e.target.checked })}
                />
                <span>{t(sectionMessageKeys[b.key])}</span>
              </label>
              <div className="institution-field">
                <label htmlFor={'layout-name-' + b.key}>
                  {t('structure.name', { section: t(sectionMessageKeys[b.key]) })}
                </label>
                <input
                  id={'layout-name-' + b.key}
                  maxLength={60}
                  disabled={busy}
                  value={b.label}
                  placeholder={t(sectionMessageKeys[b.key])}
                  onChange={(e) => change(n, { label: e.target.value })}
                  onBlur={() => change(n, { label: b.label.trim() })}
                />
              </div>
              <div className="responsibility-actions">
                <button
                  id={'layout-up-' + b.key}
                  className="institution-refresh"
                  type="button"
                  disabled={busy || n === 0}
                  aria-label={t('structure.upLabel', {
                    name: b.label || t(sectionMessageKeys[b.key]),
                  })}
                  onClick={() => reorder(n, -1)}
                >
                  {t('structure.up')}
                </button>
                <button
                  className="institution-refresh"
                  type="button"
                  disabled={busy || n === draft.blocks.length - 1}
                  aria-label={t('structure.downLabel', {
                    name: b.label || t(sectionMessageKeys[b.key]),
                  })}
                  onClick={() => reorder(n, 1)}
                >
                  {t('structure.down')}
                </button>
              </div>
            </li>
          ))}
        </ol>
        <ChoiceField
          label={t('structure.unitView')}
          value={draft.unitView}
          disabled={busy}
          options={[
            { value: 'cards', label: t('structure.cards') },
            { value: 'list', label: t('structure.list') },
          ]}
          onChange={(unitView) => setDraft((v) => (v ? { ...v, unitView } : v))}
        />
        <p className="teacher-note">{t('structure.visibilityHelp')}</p>
        {!validCourseLayout(draft) && (
          <p className="status-message" data-state="unavailable">
            {t('structure.invalid')}
          </p>
        )}
        {error && (
          <p className="status-message" data-state="unavailable" role="alert">
            {t(error)}
          </p>
        )}
        <div className="unit-form-actions">
          <button className="check-button" disabled={busy || blocked || !validCourseLayout(draft)}>
            {t(busy ? 'account.wait' : 'structure.save')}
          </button>
          <button className="institution-refresh" type="button" disabled={busy} onClick={cancel}>
            {t('organization.cancel')}
          </button>
          {blocked && (
            <button
              className="institution-refresh"
              type="button"
              disabled={busy}
              onClick={() => {
                restore.current = true;
                setAttempt((v) => v + 1);
              }}
            >
              {t('account.refresh')}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
