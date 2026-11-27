'use client';

import { useRef, useState, type DragEvent } from 'react';
import { useLocale } from '../../i18n/locale-provider';
import {
  fileDownloadUrl,
  formatFileSize,
  uploadCourseFile,
  type UploadedFileRecord,
} from '../../lib/files-client';
import { PillButton } from '../apertura';

const MAX_BYTES = 25 * 1024 * 1024;

export interface FileUploadDropzoneProps {
  courseId: string;
  purpose: 'material' | 'submission' | 'general';
  value: readonly UploadedFileRecord[];
  onChange: (next: UploadedFileRecord[]) => void;
  maxFiles?: number;
  disabled?: boolean;
}

export function FileUploadDropzone({
  courseId,
  purpose,
  value,
  onChange,
  maxFiles = 5,
  disabled = false,
}: FileUploadDropzoneProps) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<{ name: string; percent: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function processFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || disabled) return;
    setError(null);
    const current = [...value];
    for (const file of Array.from(fileList)) {
      if (current.length >= maxFiles) {
        setError(t('files.limitReached', { maxFiles: String(maxFiles) }));
        break;
      }
      if (file.size > MAX_BYTES) {
        setError(t('files.tooLarge'));
        continue;
      }
      try {
        setUploading({ name: file.name, percent: 0 });
        const uploaded = await uploadCourseFile(courseId, file, purpose, (percent) => {
          setUploading({ name: file.name, percent });
        });
        current.push(uploaded);
        onChange([...current]);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : t('error.operation'));
      } finally {
        setUploading(null);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void processFiles(event.dataTransfer.files);
  }

  return (
    <div className="ap3-dropzone-wrap">
      {!disabled && value.length < maxFiles ? (
        <div
          className="ap3-dropzone"
          data-dragging={dragging ? 'true' : 'false'}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            type="file"
            multiple={maxFiles > 1}
            className="sr-only"
            disabled={disabled || uploading !== null}
            onChange={(e) => void processFiles(e.target.files)}
          />
          <p className="ap3-dropzone-prompt">{t('files.dropPrompt')}</p>
          <p className="ap3-dropzone-help">
            {t('files.dropHelp', { maxFiles: String(maxFiles) })}
          </p>
          <PillButton
            size="sm"
            tone="quiet"
            disabled={disabled || uploading !== null}
            onClick={() => inputRef.current?.click()}
          >
            {t('files.chooseFiles')}
          </PillButton>
        </div>
      ) : null}

      {uploading ? (
        <div className="ap3-upload-progress" role="status" aria-live="polite">
          <span>
            {t('files.uploading', {
              name: uploading.name,
              percent: String(uploading.percent),
            })}
          </span>
          <div className="ap3-histogram-track">
            <div className="ap3-histogram-fill" style={{ width: `${uploading.percent}%` }} />
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      ) : null}

      {value.length > 0 ? (
        <ul className="ap3-file-list">
          {value.map((item) => (
            <li key={item.id} className="ap3-file-row">
              <div>
                <strong>{item.name}</strong>
                <span className="ap3-journey-meta">{formatFileSize(item.byteSize)}</span>
              </div>
              <div className="ap3-file-actions">
                <a
                  className="ap3-arrow-link ap3-arrow-link--brand"
                  href={fileDownloadUrl(courseId, item.id)}
                >
                  <span>{t('files.download')}</span>
                  <span aria-hidden="true">↓</span>
                </a>
                {!disabled ? (
                  <PillButton
                    size="sm"
                    tone="quiet"
                    onClick={() => onChange(value.filter((f) => f.id !== item.id))}
                  >
                    {t('files.remove')}
                  </PillButton>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
