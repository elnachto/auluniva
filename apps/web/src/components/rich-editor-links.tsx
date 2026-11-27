'use client';
import type { Editor } from '@tiptap/react';
import { useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { safeEditorUrl } from '../lib/rich-text';

export function RichEditorLinks({ editor, disabled }: { editor: Editor; disabled: boolean }) {
  const { t } = useLocale();
  const [mode, setMode] = useState<'link' | 'image' | null>(null);
  const [draft, setDraft] = useState({ url: '', alt: '', error: false });
  function insert() {
    if (disabled || !mode) return;
    if (!safeEditorUrl(draft.url, mode === 'image') || (mode === 'image' && !draft.alt.trim())) {
      setDraft((value) => ({ ...value, error: true }));
      return;
    }
    if (mode === 'image')
      editor
        .chain()
        .focus()
        .setTextSelection(editor.state.selection.to)
        .setImage({ src: draft.url, alt: draft.alt.trim() })
        .run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: draft.url }).run();
    setMode(null);
  }
  return (
    <>
      {(['link', 'image'] as const).map((kind) => (
        <button
          key={kind}
          type="button"
          disabled={disabled}
          aria-expanded={mode === kind}
          onClick={() => {
            setMode(mode === kind ? null : kind);
            setDraft({ url: '', alt: '', error: false });
          }}
        >
          {t(kind === 'link' ? 'aula.editor.link' : 'aula.editor.image')}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled || !editor.isActive('link')}
        onClick={() => editor.chain().focus().unsetLink().run()}
      >
        {t('aula.editor.unlink')}
      </button>
      {mode && (
        <div
          className="rich-editor-url"
          role="group"
          aria-label={t(mode === 'image' ? 'aula.editor.image' : 'aula.editor.link')}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              insert();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              setMode(null);
              editor.commands.focus();
            }
          }}
        >
          <label>
            {t('aula.editor.url')}
            <input
              type="url"
              disabled={disabled}
              value={draft.url}
              onChange={(event) =>
                setDraft((value) => ({ ...value, url: event.target.value, error: false }))
              }
            />
          </label>
          {mode === 'image' && (
            <label>
              {t('aula.editor.alt')}
              <input
                disabled={disabled}
                value={draft.alt}
                maxLength={500}
                onChange={(event) =>
                  setDraft((value) => ({ ...value, alt: event.target.value, error: false }))
                }
              />
            </label>
          )}
          <button type="button" disabled={disabled} onClick={insert}>
            {t('aula.editor.insert')}
          </button>
          {draft.error && <p role="alert">{t('aula.editor.invalidUrl')}</p>}
        </div>
      )}
    </>
  );
}
