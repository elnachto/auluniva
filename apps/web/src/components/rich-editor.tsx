'use client';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Image from '@tiptap/extension-image';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import { useEffect } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { editorHtml, type ContentFormat } from '../lib/rich-text';
import { RichEditorLinks } from './rich-editor-links';

const lowlight = createLowlight(common);
export function RichEditor({
  id,
  label,
  value,
  format,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  format?: ContentFormat;
  onChange: (value: string, format: ContentFormat) => void;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [2, 3] },
        link: { openOnClick: false },
      }),
      Image.configure({ allowBase64: false }),
      CodeBlockLowlight.configure({ lowlight }),
    ],
    content: editorHtml(value, format),
    editable: !disabled,
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-label': label,
        'aria-multiline': 'true',
        'aria-describedby': id + '-help',
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML(), 'html'),
  });
  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);
  useEffect(() => {
    if (!editor) return;
    const html = editorHtml(value, format);
    if (!editor.isFocused && editor.getHTML() !== html)
      editor.commands.setContent(html, { emitUpdate: false });
  }, [editor, value, format]);
  return (
    <div className="rich-editor">
      <p id={id + '-label'}>{label}</p>
      {editor && (
        <div className="rich-editor-toolbar" role="group" aria-label={t('aula.editor.tools')}>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive('bold')}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            {t('aula.editor.bold')}
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive('italic')}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            {t('admin.editor.italic')}
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive('bulletList')}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            {t('aula.editor.bullets')}
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive('orderedList')}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            {t('aula.editor.numbered')}
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive('codeBlock')}
            onClick={() => editor.chain().focus().toggleCodeBlock({ language: 'javascript' }).run()}
          >
            {t('aula.editor.code')}
          </button>
          <label>
            {t('aula.editor.language')}
            <select
              disabled={disabled || !editor.isActive('codeBlock')}
              value={editor.getAttributes('codeBlock').language ?? 'javascript'}
              onChange={(event) =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes('codeBlock', { language: event.target.value })
                  .run()
              }
            >
              {['javascript', 'typescript', 'python', 'json', 'sql', 'css', 'xml', 'bash'].map(
                (language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ),
              )}
            </select>
          </label>
          <RichEditorLinks editor={editor} disabled={disabled} />
        </div>
      )}
      <EditorContent editor={editor} />
      <p id={id + '-help'} className="teacher-note">
        {t('aula.editor.help')}
      </p>
      {value.length > 8000 && <p role="alert">{t('aula.editor.tooLong')}</p>}
    </div>
  );
}
